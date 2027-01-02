import { get, post, put, remove } from '@/api/client';
import { today } from '@/dates';
import type { PickedFile } from '@/fileTypes';
import { shrink } from '@/shrink';

export type Document = { id: string; name: string; date: string; shared: boolean; url: string };
type Row = { id: string; expense_id: string | null; original_filename: string | null; visibility_status: 'internal' | 'published'; created_at: string; open_url: string | null };

// GET /api/project-attachments?projectId={id}, newest first
const getRows = async (projectId: string) => (await get<{ attachments: Row[] }>(`/project-attachments?projectId=${projectId}`)).attachments;

export async function getDocuments(projectId: string) {
  return (await getRows(projectId)).filter((one) => !one.expense_id).map((one): Document => ({ id: one.id, name: one.original_filename ?? '', date: one.created_at.slice(0, 10), shared: one.visibility_status === 'published', url: one.open_url ?? '' }));
}

export const addDocument = async (projectId: string, file: PickedFile, shared: boolean) => post<void>('/project-attachments', { attachment: { projectId, originalFilename: file.name, fileContent: await file.read(), visibilityStatus: shared ? 'published' : 'internal' } });
export const shareDocument = (id: string, shared: boolean) => put<void>(`/project-attachments/${id}`, { visibilityStatus: shared ? 'published' : 'internal' });
export const deleteDocument = (id: string) => remove(`/project-attachments/${id}`);

// The papers of one expense. They show amounts, so they are not in the project's documents, where a customer can be let in.
export type BillFile = { id: string; name: string; url: string; picture: boolean };
export const getBillFiles = async (projectId: string, expenseId: string) =>
  (await getRows(projectId)).filter((one) => one.expense_id === expenseId).map((one): BillFile => ({ id: one.id, name: one.original_filename ?? '', url: one.open_url ?? '', picture: /\.(jpe?g|png)$/i.test(one.original_filename ?? '') }));

// POST /api/project-attachments with the expense it belongs to
export const addBillPhoto = async (projectId: string, expenseId: string, uri: string) =>
  post<void>('/project-attachments', { attachment: { projectId, expenseId, originalFilename: `Bill photo ${today()}.jpg`, fileContent: await shrink(uri), visibilityStatus: 'internal' } });
