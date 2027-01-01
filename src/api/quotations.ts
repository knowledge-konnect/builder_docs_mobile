import { get } from '@/api/client';

export type QuotationStatus = 'Draft' | 'Generated' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired' | 'Completed' | 'Cancelled';
export type Quotation = { id: string; number: string; customer: string; amount: number; status: QuotationStatus };

type Row = { id: string; document_number: string; status: QuotationStatus; grand_total: number | null; customers: { name: string } | null };

// GET /api/quotations
export async function getQuotations(): Promise<Quotation[]> {
  const { quotations } = await get<{ quotations: Row[] }>('/quotations');
  return quotations.map((one) => ({ id: one.id, number: one.document_number, customer: one.customers?.name ?? '', amount: Number(one.grand_total ?? 0), status: one.status }));
}
