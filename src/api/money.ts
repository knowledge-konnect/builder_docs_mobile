import { get, saveMoney } from '@/api/client';
import { getPayingCustomers, getSuppliers, phoneOf } from '@/api/people';
import { getProjects } from '@/api/projects';
import { text } from '@/en';

// Same names as the API
export type PaidBy = 'cash' | 'upi' | 'bank_transfer' | 'cheque';

// One customer's money for a project, or one supplier's bill. No due day goes last.
export type Due = { id: string; name: string; phone: string; project: string; amount: number; dueOn?: string; contactId?: string };
const byDay = (a: Due, b: Due) => (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999');

// Who can pay: each project's customer, and customers with an invoice that is not for a project.
// amount is what is pending, and advance what was paid above it.
export type Payer = Due & { customerId: string; projectId?: string; advance: number };

type Invoice = { status: string; project_id: string | null; customer_id: string; due_date: string | null; outstanding_amount: number };
type ReceiptRow = {
  id: string;
  projectId: string | null;
  customerId: string | null;
  amount: number;
  unallocatedAmount: number;
  voidedAt: string | null;
  receivedDate: string;
  paymentMethod: PaidBy | 'other';
  project: { name: string } | null;
  customer: { name: string; mobile: string | null } | null;
};

const payerId = (projectId: string | null, customerId: string | null) => projectId ?? customerId;

// GET /api/invoices and /api/receipts. A payment that is not matched to an invoice yet pays the oldest one first.
export async function getPayers(): Promise<Payer[]> {
  const [projects, customers, { invoices }, { receipts }] = await Promise.all([getProjects(), getPayingCustomers(), get<{ invoices: Invoice[] }>('/invoices'), get<{ receipts: ReceiptRow[] }>('/receipts')]);
  const unpaid = invoices.filter((one) => one.status === 'Issued' && one.outstanding_amount > 0).sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
  const people = new Map(customers.map((one) => [one.id, one]));

  const payer = (customerId: string, project: string, projectId?: string): Payer => {
    const id = projectId ?? customerId;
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
    return { id, customerId, projectId, name: person?.name ?? '', phone: person?.phone ?? '', project, amount, advance, dueOn };
  };

  const withoutProject = [...new Set(unpaid.filter((one) => !one.project_id).map((one) => one.customer_id))];
  return [...projects.filter((one) => one.customerId).map((one) => payer(one.customerId, one.name, one.id)), ...withoutProject.map((id) => payer(id, text.noProject))];
}

// The id is the payer's
export const getToCollect = async (): Promise<Due[]> => (await getPayers()).filter((one) => one.amount > 0).sort(byDay);

type Bill = { id: string; supplier_name: string | null; description: string; due_date: string | null; party_id: string | null; project: { name: string } | null; outstandingAmount: number };

// GET /api/reports/supplier-outstanding. The id is the bill's.
export async function getToPay(): Promise<Due[]> {
  const [{ outstanding }, suppliers] = await Promise.all([get<{ outstanding: Bill[] }>('/reports/supplier-outstanding'), getSuppliers()]);
  const phones = new Map(suppliers.map((one) => [one.id, one.phone]));
  return outstanding
    .map((one): Due => ({ id: one.id, contactId: one.party_id ?? undefined, name: one.supplier_name ?? one.description, phone: phones.get(one.party_id ?? '') ?? '', project: one.project?.name ?? text.noProject, amount: one.outstandingAmount, dueOn: one.due_date?.slice(0, 10) }))
    .sort(byDay);
}

// POST /api/receipts. Gives the id of the receipt. The API uses it for the oldest invoice, and keeps the rest as an advance.
export async function savePayment({ payer, amount, paidBy, date }: { payer: Payer; amount: number; paidBy: PaidBy; date: string }) {
  const { receipt } = await saveMoney<{ receipt: { id: string } }>('/receipts', { receipt: { customerId: payer.customerId, projectId: payer.projectId, amount, paymentMethod: paidBy, receivedDate: date } });
  return receipt.id;
}

export type Receipt = { customer: string; phone: string; project: string; amount: number; paidBy: PaidBy | 'other'; date: string; left: number; extra: number };

// GET /api/receipts/{id}, with what is pending after it
export async function getReceipt(id: string): Promise<Receipt> {
  const [{ receipt }, payers] = await Promise.all([get<{ receipt: ReceiptRow }>(`/receipts/${id}`), getPayers()]);
  const payer = payers.find((one) => one.id === payerId(receipt.projectId, receipt.customerId));
  return {
    customer: receipt.customer?.name ?? '',
    phone: phoneOf(receipt.customer?.mobile),
    project: receipt.project?.name ?? '',
    amount: receipt.amount,
    paidBy: receipt.paymentMethod,
    date: receipt.receivedDate.slice(0, 10),
    left: payer?.amount ?? 0,
    extra: payer ? Math.min(payer.advance, receipt.amount) : 0,
  };
}

// POST /api/project-expense-payments. The API refuses more than the bill.
export const paySupplier = ({ billId, amount, paidBy, date }: { billId: string; amount: number; paidBy: PaidBy; date: string }) =>
  saveMoney<void>('/project-expense-payments', { payment: { projectExpenseId: billId, amount, paymentMethod: paidBy, paymentDate: date } });
