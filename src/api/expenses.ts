import { get, saveMoney } from '@/api/client';
import { text } from '@/en';

// The codes of GET /api/masters/expenseCategories
export const expenseTypes = ['labour', 'materials', 'transport', 'equipment', 'misc'] as const;
export type ExpenseType = (typeof expenseTypes)[number];

export type NewExpense = { projectId: string; type: ExpenseType; amount: number; date: string; note: string; supplierId?: string };

// POST /api/project-expenses. Without a supplier it is paid already. With one it is a bill to pay later.
export async function saveExpense({ projectId, type, amount, date, note, supplierId }: NewExpense) {
  const { items } = await get<{ items: { id: string; code: string; name: string }[] }>('/masters/expenseCategories');
  const category = items.find((one) => one.code === type);
  const typeName = text.expense.types[type];
  await saveMoney('/project-expenses', {
    expense: {
      projectId,
      categoryId: category?.id,
      category: category?.name ?? typeName,
      description: note || typeName,
      billAmount: amount,
      billDate: date,
      ...(supplierId ? { expenseType: 'supplier_bill', supplierPartyId: supplierId } : { expenseType: 'direct', status: 'paid' }),
    },
  });
}
