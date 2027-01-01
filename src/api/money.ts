import { answer, newId, sample } from '@/api/sample';

// Same names as the API
export type PaidBy = 'cash' | 'upi' | 'bank_transfer' | 'cheque';

// One customer's money for a project, or one supplier's bill
export type Due = { id: string; name: string; phone: string; project: string; amount: number; dueOn?: string };
export type Receipt = { id: string; customer: string; phone: string; project: string; amount: number; paidBy: PaidBy; date: string; left: number; extra: number };

const project = (id: string) => sample.projects.find((one) => one.id === id)!;
const customer = (id: string) => sample.customers.find((one) => one.id === id)!;
const supplier = (id: string) => sample.suppliers.find((one) => one.id === id)!;

// No due day goes last
const byDay = (a: Due, b: Due) => (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999');

// GET /api/reports/defaulters. The id is the project's.
export const getToCollect = () =>
  answer(
    sample.projects
      .filter((one) => one.toCollect > 0)
      .map((one): Due => ({ id: one.id, name: customer(one.customerId).name, phone: customer(one.customerId).phone, project: one.name, amount: one.toCollect, dueOn: one.dueOn }))
      .sort(byDay),
  );

// GET /api/reports/supplier-outstanding. The id is the bill's.
export const getToPay = () =>
  answer(
    sample.bills
      .filter((one) => one.toPay > 0)
      .map((one): Due => ({ id: one.id, name: supplier(one.supplierId).name, phone: supplier(one.supplierId).phone, project: project(one.projectId).name, amount: one.toPay, dueOn: one.dueOn }))
      .sort(byDay),
  );

// POST /api/receipts. Gives the id of the receipt.
export function savePayment({ projectId, amount, paidBy, date }: { projectId: string; amount: number; paidBy: PaidBy; date: string }) {
  const one = project(projectId);
  const extra = Math.max(0, amount - one.toCollect);
  one.toCollect = Math.max(0, one.toCollect - amount);
  one.received += amount;
  const id = newId();
  sample.receipts.push({ id, amount, customerId: one.customerId, projectId, paidBy, date, left: one.toCollect, extra });
  return answer(id);
}

// GET /api/receipts/{id}
export async function getReceipt(id: string): Promise<Receipt> {
  const one = sample.receipts.find((receipt) => receipt.id === id);
  if (!one) throw new Error('No such receipt');
  const { name, phone } = customer(one.customerId);
  return answer({ id, customer: name, phone, project: project(one.projectId).name, amount: one.amount, paidBy: one.paidBy as PaidBy, date: one.date, left: one.left, extra: one.extra });
}

// POST /api/project-expense-payments. The API refuses more than the bill.
export async function paySupplier({ billId, amount }: { billId: string; amount: number; paidBy: PaidBy; date: string }) {
  const bill = sample.bills.find((one) => one.id === billId)!;
  if (amount > bill.toPay) throw new Error('More than the bill');
  bill.toPay -= amount;
  return answer(undefined);
}
