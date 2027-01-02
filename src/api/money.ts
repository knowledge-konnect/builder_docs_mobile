import { get, put, remove, saveMoney } from '@/api/client';
import { getBuyers } from '@/api/flats';
import { getBillingCustomers, getBillingId, getNewCustomers, getSuppliers, phoneOf } from '@/api/people';
import { getProjects } from '@/api/projects';
import { changes } from '@/changes';
import { text } from '@/en';

// Same names as the API
export type PaidBy = 'cash' | 'upi' | 'bank_transfer' | 'cheque';

// One customer's money for a project, or one supplier's bill. No due day goes last. advance is what the customer paid and this project cannot use.
export type Due = { id: string; name: string; phone: string; project: string; amount: number; dueOn?: string; contactId?: string; advance?: number };
const byDay = (a: Due, b: Due) => (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999');

// Who can pay: each project's customer, each buyer of a flat, customers with an invoice that is not for a project, and customers without a project.
// amount is what is pending, and advance what was paid above it. customerId is empty until the first bill or payment of this customer.
export type Payer = Due & { customerId: string; projectId?: string; advance: number; buyer?: boolean };

// A project has one customer, so its name comes first. A project with flats has many buyers, so there the buyer does.
export const payerOption = ({ id, name, project, projectId, buyer }: Payer) => (projectId && !buyer ? { value: id, title: project, note: name } : { value: id, title: name, note: project });

// The payer of a payment or an invoice
export const findPayer = (payers: Payer[], projectId: string | null, customerId: string | null) =>
  payers.find((one) => (one.projectId ?? null) === projectId && one.customerId === customerId) ?? payers.find((one) => !!projectId && one.id === projectId);

type Invoice = { status: string; project_id: string | null; customer_id: string; due_date: string | null; outstanding_amount: number };
type ReceiptRow = {
  id: string;
  projectId: string | null;
  customerId: string | null;
  receiptNumber: string;
  referenceNumber: string | null;
  notes: string | null;
  amount: number;
  allocatedAmount: number;
  unallocatedAmount: number;
  voidedAt: string | null;
  receivedDate: string;
  paymentMethod: PaidBy | 'other';
  project: { name: string } | null;
  customer: { name: string; mobile: string | null } | null;
};

// GET /api/invoices and /api/receipts. A payment that is not matched to an invoice yet pays the oldest one first.
export async function getPayers(): Promise<Payer[]> {
  const [projects, customers, fresh, { invoices }, { receipts }] = await Promise.all([getProjects(), getBillingCustomers(), getNewCustomers(), get<{ invoices: Invoice[] }>('/invoices'), get<{ receipts: ReceiptRow[] }>('/receipts')]);
  const flats = projects.filter((one) => one.model === 'property_development');
  const buyers = flats.length ? await getBuyers() : [];
  const withFlats = new Set(flats.map((one) => one.id));
  const payerId = (projectId: string | null, customerId: string | null) => (projectId && withFlats.has(projectId) ? `${projectId}_${customerId}` : (projectId ?? customerId));
  const unpaid = invoices.filter((one) => one.status === 'Issued' && one.outstanding_amount > 0).sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
  const people = new Map(customers.map((one) => [one.id, one]));

  const payer = (customerId: string, project: string, projectId?: string): Payer => {
    const id = payerId(projectId ?? null, customerId) ?? customerId;
    let advance = receipts.filter((one) => !one.voidedAt && payerId(one.projectId, one.customerId) === id).reduce((sum, one) => sum + one.unallocatedAmount, 0);
    let amount = 0;
    let dueOn: string | undefined;
    for (const invoice of unpaid.filter((one) => payerId(one.project_id, one.customer_id) === id)) {
      const left = Math.max(0, invoice.outstanding_amount - advance);
      advance = Math.max(0, advance - invoice.outstanding_amount);
      if (left > 0) dueOn ??= invoice.due_date?.slice(0, 10);
      amount += left;
    }
    const person = people.get(customerId);
    return { id, customerId, projectId, buyer: withFlats.has(projectId ?? ''), name: person?.name ?? '', phone: person?.phone ?? '', contactId: person?.contactId, project, amount, advance, dueOn };
  };

  const withProject = projects.filter((one) => one.customerId && !withFlats.has(one.id));
  // Each buyer once for a project, with all of their flats. Someone with an invoice but no booking any more still has to pay it.
  const sold = new Map<string, { customerId: string; projectId: string; numbers: string[] }>();
  for (const one of [...buyers, ...unpaid.map((row) => ({ customerId: row.customer_id, projectId: row.project_id ?? '', flat: '' }))]) {
    const project = flats.find((flat) => flat.id === one.projectId);
    if (!project || !one.customerId) continue;
    const key = `${one.projectId}_${one.customerId}`;
    const numbers = sold.get(key)?.numbers ?? [];
    sold.set(key, { customerId: one.customerId, projectId: one.projectId, numbers: one.flat && !numbers.includes(one.flat) ? [...numbers, one.flat] : numbers });
  }
  const sales = [...sold.values()].map((one) => payer(one.customerId, [flats.find((flat) => flat.id === one.projectId)?.name, one.numbers.length > 0 && text.flats.flat(one.numbers.join(', '))].filter(Boolean).join(', '), one.projectId));
  const busy = new Set([...withProject, ...sales].map((one) => one.customerId));
  const withoutProject = [...new Set([...unpaid.filter((one) => !one.project_id).map((one) => one.customer_id), ...customers.map((one) => one.id).filter((id) => !busy.has(id))])];
  return [
    ...withProject.map((one) => payer(one.customerId, one.name, one.id)),
    ...sales,
    ...withoutProject.map((id) => payer(id, text.noProject)),
    ...fresh.map((one): Payer => ({ id: one.id, customerId: '', contactId: one.id, name: one.name, phone: one.phone, project: text.noProject, amount: 0, advance: 0 })),
  ];
}

// The id for a bill or payment. A new customer gets their billing record now.
export const customerIdOf = async (payer: Payer | undefined) => payer && (payer.customerId || (await getBillingId(payer.contactId ?? payer.id)));

export type Advance = { id: string; amount: number };

// What the customer paid and no invoice uses yet, oldest first. Money for a project pays only that project's invoices.
export async function getAdvances(customerId: string, projectId: string | null): Promise<Advance[]> {
  const { receipts } = await get<{ receipts: ReceiptRow[] }>('/receipts');
  return receipts
    .filter((one) => !one.voidedAt && one.customerId === customerId && one.unallocatedAmount > 0 && (!one.projectId || one.projectId === projectId))
    .sort((a, b) => a.receivedDate.localeCompare(b.receivedDate))
    .map((one) => ({ id: one.id, amount: one.unallocatedAmount }));
}

const paise = (amount: number) => Math.round(amount * 100) / 100;

// What each customer still owes: issued invoices less every advance of the same customer, also one paid for another project, and never below zero.
// The website's rule (Net outstanding in its BUSINESS_RULES.md), so both show the same total.
function owedBy(invoices: Invoice[], receipts: ReceiptRow[]) {
  const owed = new Map<string, number>();
  for (const one of invoices) if (one.status === 'Issued') owed.set(one.customer_id, (owed.get(one.customer_id) ?? 0) + Math.max(0, one.outstanding_amount));
  for (const one of receipts) if (!one.voidedAt && one.customerId && owed.has(one.customerId)) owed.set(one.customerId, owed.get(one.customerId)! - one.unallocatedAmount);
  return new Map([...owed].map(([id, amount]) => [id, paise(Math.max(0, amount))]));
}

// Money to collect, one row for each customer and project. The id is the payer's.
// An advance for one project pays only that project's invoices, so the rows can add up to more than total. advance is the difference.
export async function getToCollect() {
  const [payers, { invoices }, { receipts }] = await Promise.all([getPayers(), get<{ invoices: Invoice[] }>('/invoices'), get<{ receipts: ReceiptRow[] }>('/receipts')]);
  const owed = owedBy(invoices, receipts);
  const rows = payers.filter((one) => one.amount > 0).sort(byDay);
  const sum = (list: { amount: number }[]) => list.reduce((all, one) => all + one.amount, 0);
  const list = rows.map((one): Due => ({ ...one, advance: paise(Math.max(0, sum(rows.filter((row) => row.customerId === one.customerId)) - (owed.get(one.customerId) ?? 0))) }));
  const total = paise([...owed.values()].reduce((all, one) => all + one, 0));
  return { list, total, advance: paise(Math.max(0, sum(rows) - total)), people: [...owed.values()].filter((one) => one > 0).length };
}

type Bill = { id: string; supplier_name: string | null; description: string; due_date: string | null; party_id: string | null; project: { name: string } | null; outstandingAmount: number };

// GET /api/reports/supplier-outstanding. The id is the bill's.
export async function getToPay(): Promise<Due[]> {
  const [{ outstanding }, suppliers] = await Promise.all([get<{ outstanding: Bill[] }>('/reports/supplier-outstanding'), getSuppliers()]);
  const phones = new Map(suppliers.map((one) => [one.id, one.phone]));
  return outstanding
    .map((one): Due => ({ id: one.id, contactId: one.party_id ?? undefined, name: one.supplier_name ?? one.description, phone: phones.get(one.party_id ?? '') ?? '', project: one.project?.name ?? text.noProject, amount: one.outstandingAmount, dueOn: one.due_date?.slice(0, 10) }))
    .sort(byDay);
}

// number is the receipt's own number. Empty, the API gives the next one.
export type PaymentForm = { payerId: string; amount: number | null; paidBy: PaidBy | 'other'; date: string; reference: string; note: string; number: string };

const toBody = async (form: PaymentForm, payer: Payer | undefined) => ({
  customerId: await customerIdOf(payer),
  projectId: payer?.projectId ?? null,
  amount: form.amount ?? 0,
  paymentMethod: form.paidBy,
  receivedDate: form.date,
  referenceNumber: form.reference.trim() || null,
  notes: form.note.trim() || null,
  receiptNumber: form.number.trim(),
});

// POST /api/receipts. Gives the id of the receipt. The API uses it for the oldest invoice, and keeps the rest as an advance.
export async function savePayment(form: PaymentForm, payer: Payer) {
  const { receipt } = await saveMoney<{ receipt: { id: string } }>('/receipts', { receipt: await toBody(form, payer) });
  return receipt.id;
}

// PUT /api/receipts/{id}, with what was changed. The API says no when the payment has paid an invoice.
export const changePayment = async (id: string, before: PaymentForm, now: PaymentForm, payers: Payer[]) => {
  const payerOf = (form: PaymentForm) => payers.find((one) => one.id === form.payerId);
  return put<void>(`/receipts/${id}`, changes(await toBody(before, payerOf(before)), await toBody(now, payerOf(now))));
};

// DELETE /api/receipts/{id}. It stays in the history as cancelled, and its invoices have to be paid again.
export const cancelPayment = (id: string, reason: string) => remove(`/receipts/${id}`, { reason });

export type Receipt = { customer: string; phone: string; project: string; amount: number; paidBy: PaidBy | 'other'; date: string; left: number; extra: number; form: PaymentForm; cancelled: boolean; paidInvoice: boolean };

// GET /api/receipts/{id}, with what is pending after it
export async function getReceipt(id: string): Promise<Receipt> {
  const [{ receipt }, payers] = await Promise.all([get<{ receipt: ReceiptRow }>(`/receipts/${id}`), getPayers()]);
  const payer = findPayer(payers, receipt.projectId, receipt.customerId);
  const date = receipt.receivedDate.slice(0, 10);
  return {
    customer: receipt.customer?.name ?? '',
    phone: phoneOf(receipt.customer?.mobile),
    project: receipt.project?.name ?? '',
    amount: receipt.amount,
    paidBy: receipt.paymentMethod,
    date,
    left: payer?.amount ?? 0,
    extra: payer ? Math.min(payer.advance, receipt.amount) : 0,
    form: { payerId: payer?.id ?? '', amount: receipt.amount, paidBy: receipt.paymentMethod, date, reference: receipt.referenceNumber ?? '', note: receipt.notes ?? '', number: receipt.receiptNumber },
    cancelled: !!receipt.voidedAt,
    paidInvoice: receipt.allocatedAmount > 0,
  };
}

// POST /api/project-expense-payments. The API refuses more than the bill. reference is the cheque number.
export const paySupplier = ({ billId, amount, paidBy, date, reference }: { billId: string; amount: number; paidBy: PaidBy; date: string; reference: string }) =>
  saveMoney<void>('/project-expense-payments', { payment: { projectExpenseId: billId, amount, paymentMethod: paidBy, paymentDate: date, ...(reference && { referenceNumber: reference }) } });
