import { get, post, saveMoney } from '@/api/client';

export type Extra = { id: string; title: string; description: string | null; amount: number; status: 'sent' | 'approved' | 'rejected' | 'withdrawn'; createdAt: string; decidedAt: string | null; decidedBy: string | null; decidedByCustomer: boolean | null; note: string | null };

// GET /api/projects/{id}/extra-works, newest first
export const getExtras = async (projectId: string) => (await get<{ extraWorks: Extra[] }>(`/projects/${projectId}/extra-works`)).extraWorks.reverse();
export const addExtra = (projectId: string, work: { title: string; description: string; amount: number }) => saveMoney<void>(`/projects/${projectId}/extra-works`, work);

// The builder takes it back, or writes down that the customer agreed
export const answerExtra = (id: string, status: 'withdrawn' | 'approved', note = '') => post<void>(`/extra-works/${id}/answer`, { status, note });
