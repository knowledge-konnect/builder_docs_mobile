import { answer, newId, sample } from '@/api/sample';

// The codes of GET /api/masters/expenseCategories
export const expenseTypes = ['labour', 'materials', 'transport', 'equipment', 'misc'] as const;
export type ExpenseType = (typeof expenseTypes)[number];

export type NewExpense = { projectId: string; type: ExpenseType; amount: number; date: string; note: string; supplierId?: string };

// POST /api/project-expenses. Without a supplier it is paid already. With one it is a bill to pay later.
export function saveExpense({ projectId, amount, supplierId }: NewExpense) {
  sample.projects.find((one) => one.id === projectId)!.spent += amount;
  if (supplierId) sample.bills.push({ id: newId(), supplierId, projectId, toPay: amount, dueOn: undefined });
  return answer(undefined);
}
