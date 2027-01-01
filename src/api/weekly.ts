import { get, post } from '@/api/client';

export type Weekly = { customer: { name: string; mobile: string } | null; canOpen: boolean; message: string; photos: { id: string; stage: string | null; note: string; photoUrl: string }[] };

// GET /api/projects/{id}/weekly-update: the words for the customer, and the photos of the last 7 days
export const getWeekly = (projectId: string) => get<Weekly>(`/projects/${projectId}/weekly-update`);

// Puts these photos on the customer's page
export const sharePhotos = (projectId: string, ids: string[]) => post<void>(`/projects/${projectId}/share-photos`, { ids });
