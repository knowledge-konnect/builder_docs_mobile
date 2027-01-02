import { get, put, remove, saveMoney } from '@/api/client';
import type { PaidBy } from '@/api/money';
import { changes } from '@/changes';
import { type GstChoice, gstChoiceOf, gstOf } from '@/billGst';

export type ExpenseType = { id?: string; name: string };

// The website's own list, for a company whose database has none
const usual = ['Materials', 'Labour', 'Equipment', 'Transport', 'Miscellaneous'].map((name): ExpenseType => ({ name }));

// GET /api/masters/expenseCategories: the website's categories. applies_to says if one is only for the office.
export async function getExpenseTypes() {
  const { items } = await get<{ items: { id: string; name: string; applies_to?: string }[] }>('/masters/expenseCategories');
  const types = items.filter((one) => one.applies_to !== 'company').map(({ id, name }): ExpenseType => ({ id, name }));
  return types.length ? types : usual;
}

// A bill is paid to a supplier later. Any other expense is paid, or not paid yet.
export type ExpenseForm = { projectId: string; type: string; amount: number | null; date: string; bill: boolean; paid: boolean; supplierId: string; dueOn: string; paidTo: string; number: string; note: string; gst: GstChoice; gstTyped: number | null; claim: boolean; orderId?: string };

const toBody = (form: ExpenseForm, types: ExpenseType[]) => ({
  projectId: form.projectId,
  categoryId: types.find((one) => one.name === form.type)?.id ?? null,
  category: form.type,
  description: form.note.trim() || form.type,
  billAmount: form.amount ?? 0,
  gstAmount: gstOf(form),
  gstClaim: gstOf(form) > 0 && form.claim,
  billDate: form.date,
  supplierBillNumber: form.number.trim() || null,
  ...(form.bill ? { expenseType: 'supplier_bill', supplierPartyId: form.supplierId || null, dueDate: form.dueOn || null, ...(form.orderId && { purchaseOrderId: form.orderId }) } : { expenseType: 'direct', status: form.paid ? 'paid' : 'unpaid', supplierName: form.paidTo.trim() || null }),
});

// POST /api/project-expenses
export const saveExpense = (form: ExpenseForm, types: ExpenseType[]) => saveMoney<void>('/project-expenses', { expense: toBody(form, types) });

// PUT /api/project-expenses/{id}, with what was changed. The API refuses an amount that is less than what is paid already.
export const changeExpense = (id: string, before: ExpenseForm, now: ExpenseForm, types: ExpenseType[]) => put<void>(`/project-expenses/${id}`, { expense: changes(toBody(before, types), toBody(now, types)) });

export const markPaid = (id: string) => put<void>(`/project-expenses/${id}`, { expense: { status: 'paid' } });

// DELETE /api/project-expenses/{id}. It stays in the history as cancelled. The API says no when a bill has payments.
export const cancelExpense = (id: string, reason: string) => remove(`/project-expenses/${id}`, { reason });

type Row = {
  id: string;
  project_id: string;
  expense_type: string;
  category: string | null;
  description: string | null;
  party_id: string | null;
  supplier_name: string | null;
  supplier_bill_number: string | null;
  bill_date: string | null;
  due_date: string | null;
  created_at: string;
  bill_amount: number;
  gst_amount?: number;
  gst_claim?: boolean;
  outstanding_amount: number;
  status: string;
  project: { name: string } | null;
};
export type Paid = { id: string; amount: number; date: string; paidBy: PaidBy | 'other'; reference: string; cancelled: boolean };
type PaidRow = { id: string; amount: number; payment_date: string; payment_method: PaidBy | 'other'; reference_number: string | null; voided_at: string | null };

// GET /api/project-expense-payments?projectExpenseId={id}: what was paid for one supplier bill, newest first
export const getPaid = async (billId: string) =>
  (await get<{ payments: PaidRow[] }>(`/project-expense-payments?projectExpenseId=${billId}`)).payments.map((one): Paid => ({ id: one.id, amount: Number(one.amount), date: one.payment_date.slice(0, 10), paidBy: one.payment_method, reference: one.reference_number ?? '', cancelled: !!one.voided_at }));

// DELETE /api/project-expense-payments/{id}. It stays as cancelled, and the bill has to be paid again.
export const cancelPaid = (id: string, reason: string) => remove(`/project-expense-payments/${id}`, { reason });

export type Expense = { form: ExpenseForm; project: string; supplier: string; left: number; cancelled: boolean };

// GET /api/project-expenses?projectId={project}
export async function getExpense(id: string, projectId: string): Promise<Expense> {
  const { expenses } = await get<{ expenses: Row[] }>(`/project-expenses?projectId=${projectId}`);
  const row = expenses.find((one) => one.id === id);
  if (!row) throw new Error('No such expense');
  const bill = row.expense_type === 'supplier_bill';
  return {
    form: {
      projectId: row.project_id,
      type: row.category ?? '',
      amount: Number(row.bill_amount),
      date: (row.bill_date ?? row.created_at).slice(0, 10),
      bill,
      paid: row.status === 'paid',
      supplierId: row.party_id ?? '',
      dueOn: row.due_date?.slice(0, 10) ?? '',
      paidTo: bill ? '' : (row.supplier_name ?? ''),
      number: row.supplier_bill_number ?? '',
      note: row.description === row.category ? '' : (row.description ?? ''),
      gst: gstChoiceOf(Number(row.bill_amount), Number(row.gst_amount ?? 0)),
      gstTyped: Number(row.gst_amount) || null,
      claim: Number(row.gst_amount) > 0 ? row.gst_claim === true : true,
    },
    project: row.project?.name ?? '',
    supplier: row.supplier_name ?? '',
    left: Number(row.outstanding_amount ?? 0),
    cancelled: row.status === 'void',
  };
}
