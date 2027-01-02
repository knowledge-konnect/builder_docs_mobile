import { get, patch, post, remove, saveMoney } from '@/api/client';
import { today } from '@/dates';

export type OrderState = 'draft' | 'approved' | 'closed' | 'cancelled';
export type Item = { id: string; name: string; quantity: number; unit: string; rate: number; amount: number; came: number };
export type Delivery = { id: string; number: string; date: string; challan: string; note: string; lines: { name: string; good: number; bad: number; note: string }[] };
export type Order = { id: string; number: string; supplierId: string; supplier: string; state: OrderState; date: string; expected: string; tax: number; total: number; note: string; items: Item[]; deliveries: Delivery[]; billed: number };

type OrderRow = { id: string; poNumber: string; supplierPartyId: string; supplierName: string | null; status: OrderState; orderDate: string; expectedDeliveryDate: string | null; taxAmount: number; totalAmount: number; notes: string | null; lineItems: { id: string; description: string; quantity: number; unit: string | null; rate: number; lineAmount: number }[] };
type DeliveryRow = { id: string; purchaseOrderId: string; receiptNumber: string; receiptDate: string; deliveryReferenceNumber: string | null; notes: string | null; status: string; lineItems: { purchaseOrderLineId: string; purchaseOrderLineDescription: string; acceptedQuantity: number; rejectedQuantity: number; notes: string | null }[] };
type BillRow = { purchase_order_id: string | null; expense_type: string; status: string; bill_amount: number };

const rounded = (value: number) => Math.round(value * 10000) / 10000; // as exact as the API keeps a quantity

// The purchase orders of a project, newest first, with what came and the supplier's bills for them
export async function getOrders(projectId: string): Promise<Order[]> {
  const [{ purchaseOrders }, { materialReceipts }, { expenses }] = await Promise.all([
    get<{ purchaseOrders: OrderRow[] }>(`/project-purchase-orders?projectId=${projectId}`),
    get<{ materialReceipts: DeliveryRow[] }>(`/project-material-receipts?projectId=${projectId}`),
    get<{ expenses: BillRow[] }>(`/project-expenses?projectId=${projectId}`),
  ]);
  return purchaseOrders.map((one) => {
    const deliveries = materialReceipts.filter((row) => row.purchaseOrderId === one.id);
    const came = (lineId: string) => rounded(deliveries.filter((row) => row.status === 'accepted').flatMap((row) => row.lineItems).filter((line) => line.purchaseOrderLineId === lineId).reduce((sum, line) => sum + line.acceptedQuantity, 0));
    return {
      id: one.id,
      number: one.poNumber,
      supplierId: one.supplierPartyId,
      supplier: one.supplierName ?? '',
      state: one.status,
      date: one.orderDate.slice(0, 10),
      expected: one.expectedDeliveryDate?.slice(0, 10) ?? '',
      tax: one.taxAmount,
      total: one.totalAmount,
      note: one.notes ?? '',
      items: one.lineItems.map((line) => ({ id: line.id, name: line.description, quantity: line.quantity, unit: line.unit ?? '', rate: line.rate, amount: line.lineAmount, came: came(line.id) })),
      deliveries: deliveries.map((row) => ({ id: row.id, number: row.receiptNumber, date: row.receiptDate.slice(0, 10), challan: row.deliveryReferenceNumber ?? '', note: row.notes ?? '', lines: row.lineItems.map((line) => ({ name: line.purchaseOrderLineDescription, good: line.acceptedQuantity, bad: line.rejectedQuantity, note: line.notes ?? '' })) })),
      billed: expenses.filter((bill) => bill.purchase_order_id === one.id && bill.expense_type === 'supplier_bill' && bill.status !== 'void').reduce((sum, bill) => sum + Number(bill.bill_amount), 0),
    };
  });
}

export async function getOrder(projectId: string, id: string) {
  const order = (await getOrders(projectId)).find((one) => one.id === id);
  if (!order) throw new Error('No such order');
  return order;
}

export type NewItem = Pick<Item, 'name' | 'quantity' | 'unit' | 'rate'>;
export type OrderForm = { supplierId: string; items: NewItem[]; date: string; expected: string; tax: number | null; number: string; note: string };
export const emptyOrder = (): OrderForm => ({ supplierId: '', items: [], date: today(), expected: '', tax: null, number: '', note: '' });
export const costOf = ({ quantity, rate }: NewItem) => Math.round(quantity * rate * 100) / 100;

// POST /api/project-purchase-orders. Only the owner and admins can order, so it needs no second yes. Gives the order's id.
export async function saveOrder(projectId: string, form: OrderForm) {
  const { purchaseOrder } = await saveMoney<{ purchaseOrder: { id: string } }>('/project-purchase-orders', {
    purchaseOrder: {
      projectId,
      supplierPartyId: form.supplierId,
      poNumber: form.number.trim() || undefined,
      orderDate: form.date,
      expectedDeliveryDate: form.expected || null,
      status: 'approved',
      taxAmount: form.tax ?? 0,
      notes: form.note.trim() || null,
      lines: form.items.map((one) => ({ description: one.name, quantity: one.quantity, unit: one.unit || null, rate: one.rate })),
    },
  });
  return purchaseOrder.id;
}

// PATCH /api/project-purchase-orders/{id}/status
export const setOrderState = (id: string, status: 'approved' | 'closed') => patch<void>(`/project-purchase-orders/${id}/status`, { status });
// POST /api/project-purchase-orders/{id}/cancel. The API says no when material came already.
export const cancelOrder = (id: string) => post<void>(`/project-purchase-orders/${id}/cancel`, {});

export type DeliveryForm = { lines: { id: string; good: string; bad: string }[]; date: string; challan: string; note: string };

// A number of our own, as on the website: MR- and the time
export const newDeliveryNumber = () => `MR-${Date.now()}`;

// POST /api/project-material-receipts. The order is completed when all of it came.
export const saveDelivery = (projectId: string, orderId: string, form: DeliveryForm, receiptNumber: string) =>
  saveMoney<void>('/project-material-receipts', {
    materialReceipt: {
      projectId,
      purchaseOrderId: orderId,
      receiptNumber,
      receiptDate: form.date,
      deliveryReferenceNumber: form.challan.trim() || null,
      notes: form.note.trim() || null,
      status: 'accepted',
      lines: form.lines.map((one) => ({ purchaseOrderLineId: one.id, acceptedQuantity: Number(one.good) || 0, rejectedQuantity: Number(one.bad) || 0 })).filter((one) => one.acceptedQuantity > 0 || one.rejectedQuantity > 0),
    },
  });

export const removeDelivery = (id: string) => remove(`/project-material-receipts/${id}`);
