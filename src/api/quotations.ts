import { answer, sample } from '@/api/sample';

export type Quotation = { id: string; number: string; customer: string; amount: number; status: 'draft' | 'sent' | 'accepted' };

// GET /api/quotations
export const getQuotations = (): Promise<Quotation[]> => answer(sample.quotations);
