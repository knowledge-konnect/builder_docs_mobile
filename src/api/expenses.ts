import { get, saveMoney } from '@/api/client';
import { text } from '@/en';

// The codes of GET /api/masters/expenseCategories
export const expenseTypes = ['labour', 'materials', 'transport', 'equipment', 'misc'] as const;
export type ExpenseType = (typeof expenseTypes)[number];

export type NewExpense = { projectId: string; type: ExpenseType; amount: number; date: string; note: string; bill?: { supplierId: string; dueOn: string } };

// POST /api/project-expenses. Without a bill it is paid already. A bill is paid to the supplier later.
export async function saveExpense({ projectId, type, amount, date, note, bill }: NewExpense) {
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
      ...(bill ? { expenseType: 'supplier_bill', supplierPartyId: bill.supplierId, dueDate: bill.dueOn } : { expenseType: 'direct', status: 'paid' }),
    },
  });
}
