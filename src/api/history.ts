import { get } from '@/api/client';
import type { PaidBy } from '@/api/money';
import { text } from '@/en';

export const pageSize = 30;

// One payment from a customer, or one expense
export type Entry = { id: string; projectId: string; name: string; project: string; amount: number; date: string; cancelled: boolean; paidBy?: PaidBy | 'other'; left: number; bill: boolean; about: string };

// Page 0 is everything, for the search
const page = (number: number, projectId?: string) => `?${[number && `page=${number}&limit=${pageSize}`, projectId && `projectId=${projectId}`].filter(Boolean).join('&')}`;

type ReceiptRow = { id: string; amount: number; receivedDate: string; paymentMethod: PaidBy | 'other'; voidedAt: string | null; receiptNumber?: string; referenceNumber?: string | null; notes?: string | null; project: { name: string } | null; customer: { name: string } | null };

// GET /api/receipts, newest first
export async function getReceived(number: number, projectId?: string): Promise<Entry[]> {
  const { receipts } = await get<{ receipts: ReceiptRow[] }>(`/receipts${page(number, projectId)}`);
  return receipts.map((one) => ({ id: one.id, projectId: '', name: one.customer?.name ?? '', project: one.project?.name ?? text.noProject, amount: one.amount, date: one.receivedDate?.slice(0, 10) ?? '', cancelled: !!one.voidedAt, paidBy: one.paymentMethod, left: 0, bill: false, about: [one.receiptNumber, one.referenceNumber, one.notes].filter(Boolean).join(' ') }));
}

type ExpenseRow = { id: string; project_id: string; supplier_name: string | null; description: string | null; category: string | null; expense_type: string; supplier_bill_number?: string | null; bill_amount: number; bill_date: string | null; created_at: string; status: string; outstanding_amount: number; project: { name: string } | null };

// GET /api/project-expenses, newest first. left is what is not paid yet.
export async function getSpent(number: number, projectId?: string): Promise<Entry[]> {
  const { expenses } = await get<{ expenses: ExpenseRow[] }>(`/project-expenses${page(number, projectId)}`);
  return expenses.map((one) => ({
    id: one.id,
    projectId: one.project_id,
    name: one.supplier_name || one.description || one.category || '',
    project: one.project?.name ?? text.noProject,
    amount: Number(one.bill_amount),
    date: (one.bill_date ?? one.created_at).slice(0, 10),
    cancelled: one.status === 'void',
    left: one.outstanding_amount,
    bill: one.expense_type === 'supplier_bill',
    about: [one.category, one.description, one.supplier_bill_number].filter(Boolean).join(' '),
  }));
}
