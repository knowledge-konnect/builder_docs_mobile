import { get, post, put, remove } from '@/api/client';
import type { PickedFile } from '@/fileTypes';

export type Document = { id: string; name: string; date: string; shared: boolean; url: string };
type Row = { id: string; original_filename: string | null; visibility_status: 'internal' | 'published'; created_at: string; open_url: string | null };

// GET /api/project-attachments?projectId={id}, newest first
export async function getDocuments(projectId: string) {
  const { attachments } = await get<{ attachments: Row[] }>(`/project-attachments?projectId=${projectId}`);
  return attachments.map((one): Document => ({ id: one.id, name: one.original_filename ?? '', date: one.created_at.slice(0, 10), shared: one.visibility_status === 'published', url: one.open_url ?? '' }));
}

export const addDocument = async (projectId: string, file: PickedFile, shared: boolean) => post<void>('/project-attachments', { attachment: { projectId, originalFilename: file.name, fileContent: await file.read(), visibilityStatus: shared ? 'published' : 'internal' } });
export const shareDocument = (id: string, shared: boolean) => put<void>(`/project-attachments/${id}`, { visibilityStatus: shared ? 'published' : 'internal' });
export const deleteDocument = (id: string) => remove(`/project-attachments/${id}`);
