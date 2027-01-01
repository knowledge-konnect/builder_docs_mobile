import { get } from '@/api/client';
import { getPayingCustomers } from '@/api/people';
import { today } from '@/dates';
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
  const [customers, { projects }] = await Promise.all([getPayingCustomers(), get<{ projects: { id: string; name: string }[] }>('/projects')]);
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
};

// GET /api/invoices/{id}
export async function getInvoice(id: string): Promise<FullInvoice> {
  const [{ invoice: one }, named] = await Promise.all([get<{ invoice: Row }>(`/invoices/${id}`), getNames()]);
  const split: [string, number][] = [['CGST', Number(one.cgst_amount)], ['SGST', Number(one.sgst_amount)], ['IGST', Number(one.igst_amount)]];
  const taxes = split.filter(([, amount]) => amount > 0);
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
  };
}
