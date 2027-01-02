import { get, put, remove, saveMoney } from '@/api/client';
import { type Advance, customerIdOf, findPayer, getAdvances, getPayers, type Payer } from '@/api/money';
import { getBillingCustomers } from '@/api/people';
import { changes } from '@/changes';
import { addDays, today } from '@/dates';
import { text } from '@/en';

export type InvoiceState = 'draft' | 'cancelled' | 'paid' | 'part_paid' | 'late' | 'unpaid';
export type Invoice = { id: string; number: string; customer: string; phone: string; project: string; projectId: string; customerId: string; amount: number; paid: number; left: number; date: string; dueOn?: string; state: InvoiceState };

type ItemRow = { description: string; hsn_sac_code: string | null; quantity: number; unit: string | null; rate: number; tax_percentage: number; tax_amount: number; total_amount: number };
type Row = {
  id: string;
  invoice_number: string | null;
  status: 'Draft' | 'Issued' | 'Cancelled';
  customer_id: string;
  project_id: string | null;
  invoice_date: string;
  due_date: string | null;
  grand_total: number;
  paid_amount: number;
  outstanding_amount: number;
  is_gst_invoice: boolean;
  subtotal: number;
  discount_amount: number;
  discount_percentage: number | null;
  tax_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  customer_gstin_snapshot: string | null;
  supplier_gstin_snapshot: string | null;
  place_of_supply_state_code: string | null;
  reverse_charge: boolean;
  notes: string | null;
  items: ItemRow[];
};

function stateOf(one: Row): InvoiceState {
  if (one.status === 'Draft') return 'draft';
  if (one.status === 'Cancelled') return 'cancelled';
  if (one.outstanding_amount <= 0) return 'paid';
  if (one.due_date && one.due_date.slice(0, 10) < today()) return 'late';
  return one.paid_amount > 0 ? 'part_paid' : 'unpaid';
}

// The names are not in the invoice itself
async function getNames() {
  const [customers, { projects }] = await Promise.all([getBillingCustomers(), get<{ projects: { id: string; name: string }[] }>('/projects')]);
  const people = new Map(customers.map((one) => [one.id, one]));
  const works = new Map(projects.map((one) => [one.id, one.name]));
  return (one: Row): Invoice => ({
    id: one.id,
    number: one.invoice_number ?? '',
    customer: people.get(one.customer_id)?.name ?? '',
    phone: people.get(one.customer_id)?.phone ?? '',
    project: works.get(one.project_id ?? '') ?? text.noProject,
    projectId: one.project_id ?? '',
    customerId: one.customer_id,
    amount: Number(one.grand_total),
    paid: one.paid_amount,
    left: one.outstanding_amount,
    date: one.invoice_date.slice(0, 10),
    dueOn: one.due_date?.slice(0, 10),
    state: stateOf(one),
  });
}

// GET /api/invoices, newest first
export async function getInvoices(): Promise<Invoice[]> {
  const [{ invoices }, named] = await Promise.all([get<{ invoices: Row[] }>('/invoices'), getNames()]);
  return invoices.map(named);
}

export type FullInvoice = Invoice & {
  gst: boolean;
  items: { name: string; hsn: string; quantity: number; unit: string; rate: number; before: number; percent: number; amount: number }[];
  before: number; // without tax, and with the discount taken off
  discount: number;
  taxes: [name: string, amount: number][];
  customerGst: string;
  companyGst: string;
  placeCode: string;
  reverse: boolean;
  notes: string;
  advances: Advance[]; // money the customer paid already, that can pay this invoice
};

// GET /api/invoices/{id}
export async function getInvoice(id: string): Promise<FullInvoice> {
  const [{ invoice: one }, named] = await Promise.all([get<{ invoice: Row }>(`/invoices/${id}`), getNames()]);
  const split: [string, number][] = [['CGST', Number(one.cgst_amount)], ['SGST', Number(one.sgst_amount)], ['IGST', Number(one.igst_amount)]];
  const taxes = split.filter(([, amount]) => amount > 0);
  const canUse = one.status === 'Issued' && one.outstanding_amount > 0;
  return {
    ...named(one),
    gst: one.is_gst_invoice,
    items: one.items.map((item) => ({ name: item.description, hsn: item.hsn_sac_code ?? '', quantity: Number(item.quantity), unit: item.unit ?? '', rate: Number(item.rate), before: Math.round((Number(item.total_amount) - Number(item.tax_amount)) * 100) / 100, percent: Number(item.tax_percentage), amount: Number(item.total_amount) })),
    before: Number(one.subtotal),
    discount: Number(one.discount_amount),
    taxes: taxes.length || !Number(one.tax_amount) ? taxes : [['GST', Number(one.tax_amount)]],
    customerGst: one.customer_gstin_snapshot ?? '',
    companyGst: one.supplier_gstin_snapshot ?? '',
    placeCode: one.place_of_supply_state_code ?? '',
    reverse: one.reverse_charge,
    notes: one.notes ?? '',
    advances: canUse ? await getAdvances(one.customer_id, one.project_id) : [],
  };
}

// The website's invoice form. fixed is for one with more lines, tax or a discount: its amount stays as it is.
export type InvoiceForm = { payerId: string; amount: number | null; work: string; date: string; dueOn: string; place: string; notes: string };

const usualWork = 'Professional service / supply item'; // what the website writes

// Everything the form needs. Without an id it is for a new invoice. from is a payer's id.
export async function getInvoiceForm(id?: string, from = '') {
  const [payers, saved] = await Promise.all([getPayers(), id ? get<{ invoice: Row }>(`/invoices/${id}`) : undefined]);
  const row = saved?.invoice;
  const [item] = row?.items ?? [];
  const fixed = !!row && !(row.items.length === 1 && Number(item.quantity) === 1 && !Number(item.tax_percentage) && !Number(row.discount_amount) && !Number(row.discount_percentage) && !row.is_gst_invoice);
  const list: Payer[] = [...payers];
  const payerId = row ? (findPayer(payers, row.project_id, row.customer_id)?.id ?? row.project_id ?? row.customer_id) : from;
  if (row && !list.some((one) => one.id === payerId)) {
    const customer = (await getBillingCustomers()).find((one) => one.id === row.customer_id);
    list.push({ id: payerId, customerId: row.customer_id, projectId: row.project_id ?? undefined, name: customer?.name ?? '', phone: customer?.phone ?? '', project: text.noProject, amount: 0, advance: 0 });
  }
  const form: InvoiceForm = row
    ? { payerId, amount: Number(row.grand_total), work: fixed || item.description === usualWork ? '' : item.description, date: row.invoice_date.slice(0, 10), dueOn: row.due_date?.slice(0, 10) ?? '', place: row.place_of_supply_state_code ?? '', notes: row.notes ?? '' }
    : { payerId: list.some((one) => one.id === payerId) ? payerId : (list[0]?.id ?? ''), amount: null, work: '', date: today(), dueOn: addDays(today(), 7), place: '', notes: '' };
  return { id, form, payers: list, fixed, gst: !!row?.is_gst_invoice, unit: item?.unit || 'nos', number: row?.invoice_number ?? '' };
}
export type InvoiceData = Awaited<ReturnType<typeof getInvoiceForm>>;

// POST /api/invoices, or PUT with what was changed and then /issue. A draft can still be changed, an invoice that is made not.
// The server uses an advance of the customer by itself when the invoice is made. Gives the invoice's id.
export async function saveInvoice(now: InvoiceForm, { id, form: before, payers, fixed, gst, unit }: InvoiceData, draft: boolean) {
  const common = async (form: InvoiceForm) => {
    const payer = payers.find((one) => one.id === form.payerId);
    return { customer_id: await customerIdOf(payer), project_id: payer?.projectId ?? null, invoice_date: form.date, due_date: form.dueOn || null, notes: form.notes.trim() || null, ...(gst && { place_of_supply_state_code: form.place }) };
  };
  const items = [{ description: now.work.trim() || usualWork, quantity: 1, unit, rate: now.amount ?? 0, tax_percentage: 0 }];
  if (!id) {
    const body = { ...(await common(now)), status: draft ? 'Draft' : 'Issued', supply_type: 'intra_state', is_gst_invoice: false, tax_inclusive: false, items };
    return (await saveMoney<{ invoice: { id: string } }>('/invoices', { invoice: body })).invoice.id;
  }
  const changed = { ...changes(await common(before), await common(now)), ...(!fixed && (now.amount !== before.amount || now.work !== before.work) && { items }) };
  if (Object.keys(changed).length) await put<void>(`/invoices/${id}`, changed);
  if (!draft) await issueInvoice(id);
  return id;
}

// POST /api/invoices/{id}/issue
export const issueInvoice = (id: string) => saveMoney<void>(`/invoices/${id}/issue`, {});

// POST /api/invoices/{id}/cancel. The API says no while a payment is used for it.
export const cancelInvoice = (id: string) => saveMoney<void>(`/invoices/${id}/cancel`, {});

// Takes the payments off this invoice. They become an advance of the customer.
export async function freePayments(id: string, reason: string) {
  const { allocations } = await get<{ allocations: { id: string; receiptId: string }[] }>(`/invoices/${id}/payments`);
  for (const one of allocations) await remove(`/receipts/${one.receiptId}/allocations/${one.id}`, { reason });
}

// POST /api/receipts/{id}/allocations, oldest payment first, until the invoice is paid
export async function payWithAdvances({ id, left, advances }: FullInvoice) {
  let open = left;
  for (const one of advances) {
    const amount = Math.round(Math.min(open, one.amount) * 100) / 100;
    if (amount <= 0) break;
    await saveMoney<void>(`/receipts/${one.id}/allocations`, { invoiceId: id, amount });
    open -= amount;
  }
}
