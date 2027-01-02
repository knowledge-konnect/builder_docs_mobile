import { get, put, remove, saveMoney } from '@/api/client';
import type { PaidBy } from '@/api/money';
import { changes } from '@/changes';
import { today } from '@/dates';

// Rent, salary and other money that is not for a project
export type OfficeForm = { type: string; amount: number | null; date: string; paid: boolean; paidBy: PaidBy | 'other'; paidOn: string; paidTo: string; number: string; note: string; more: string };
export type OfficeExpense = { id: string; form: OfficeForm };
type Row = { id: string; category: string; description: string; amount: number; expense_date: string; status: 'paid' | 'unpaid'; payment_method: PaidBy | 'other' | null; paid_date: string | null; vendor_name: string | null; reference_number: string | null; notes: string | null };

const toExpense = (one: Row): OfficeExpense => ({
  id: one.id,
  form: {
    type: one.category,
    amount: Number(one.amount),
    date: one.expense_date.slice(0, 10),
    paid: one.status === 'paid',
    paidBy: one.payment_method ?? 'upi',
    paidOn: one.paid_date?.slice(0, 10) ?? '',
    paidTo: one.vendor_name ?? '',
    number: one.reference_number ?? '',
    note: one.description === one.category ? '' : one.description,
    more: one.notes ?? '',
  },
});

// GET /api/company-expenses, newest first and without cancelled ones
export async function getOffice() {
  const { expenses, summary } = await get<{ expenses: Row[]; summary: { paid: number; unpaid: number } }>('/company-expenses');
  return { ...summary, list: expenses.map(toExpense) };
}

export async function getOfficeExpense(id: string) {
  const one = (await getOffice()).list.find((expense) => expense.id === id);
  if (!one) throw new Error('No such expense');
  return one;
}

export type OfficeType = { id?: string; name: string };

// GET /api/company-expenses/categories: rent, salary and so on
export const getOfficeTypes = async () => (await get<{ categories: { id: string; name: string }[] }>('/company-expenses/categories')).categories.map(({ id, name }): OfficeType => ({ id, name }));

const toBody = (form: OfficeForm, types: OfficeType[]) => ({
  categoryId: types.find((one) => one.name === form.type)?.id ?? null,
  category: form.type,
  description: form.note.trim() || form.type,
  amount: form.amount ?? 0,
  expenseDate: form.date,
  vendorName: form.paidTo.trim() || null,
  referenceNumber: form.number.trim() || null,
  notes: form.more.trim() || null,
  status: form.paid ? 'paid' : 'unpaid',
  ...(form.paid && { paidDate: form.paidOn || form.date, paymentMethod: form.paidBy }),
});

// POST /api/company-expenses
export const saveOffice = (form: OfficeForm, types: OfficeType[]) => saveMoney<void>('/company-expenses', { expense: toBody(form, types) });

// PUT /api/company-expenses/{id}, with what was changed. The API needs a reason when it was paid already.
export const changeOffice = (id: string, before: OfficeForm, now: OfficeForm, types: OfficeType[], reason: string) => put<void>(`/company-expenses/${id}`, { expense: { ...changes(toBody(before, types), toBody(now, types)), ...(reason && { reason }) } });

export const payOffice = (id: string, paidBy: PaidBy) => put<void>(`/company-expenses/${id}`, { expense: { status: 'paid', paidDate: today(), paymentMethod: paidBy } });
export const cancelOffice = (id: string, reason: string) => remove(`/company-expenses/${id}`, { reason });
