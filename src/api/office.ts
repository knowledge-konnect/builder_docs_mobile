import { get, put, remove, saveMoney } from '@/api/client';
import type { PaidBy } from '@/api/money';

// Rent, salary and other money that is not for a project
export type OfficeExpense = { id: string; name: string; type: string; amount: number; date: string; paid: boolean; paidBy?: PaidBy | 'other' };
type Row = { id: string; category: string; description: string; amount: number; expense_date: string; status: 'paid' | 'unpaid'; payment_method: PaidBy | 'other' | null };

// GET /api/company-expenses, newest first and without cancelled ones
export async function getOffice() {
  const { expenses, summary } = await get<{ expenses: Row[]; summary: { paid: number; unpaid: number } }>('/company-expenses');
  return { ...summary, list: expenses.map((one): OfficeExpense => ({ id: one.id, name: one.description, type: one.category, amount: Number(one.amount), date: one.expense_date.slice(0, 10), paid: one.status === 'paid', paidBy: one.payment_method ?? undefined })) };
}

// GET /api/company-expenses/categories: rent, salary and so on
export const getOfficeTypes = async () => (await get<{ categories: { id: string; name: string }[] }>('/company-expenses/categories')).categories.map(({ id, name }) => ({ id, name }));

type New = { type: { id?: string; name: string }; amount: number; date: string; note: string; paidBy?: PaidBy };

// POST /api/company-expenses. Without paidBy it is still to pay.
export const saveOffice = ({ type, amount, date, note, paidBy }: New) =>
  saveMoney<void>('/company-expenses', { expense: { categoryId: type.id, category: type.name, description: note || type.name, amount, expenseDate: date, ...(paidBy ? { status: 'paid', paidDate: date, paymentMethod: paidBy } : { status: 'unpaid' }) } });

export const payOffice = (id: string, paidBy: PaidBy, date: string) => put<void>(`/company-expenses/${id}`, { expense: { status: 'paid', paidDate: date, paymentMethod: paidBy } });
export const cancelOffice = (id: string) => remove(`/company-expenses/${id}`, { reason: 'Cancelled in the mobile app' });
