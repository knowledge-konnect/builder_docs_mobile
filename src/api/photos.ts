import { isStaff, me } from '@/api/account';
import { answer, newId, sample } from '@/api/sample';

// Without a uri the screen shows a drawing, because the sample has no real photos
export type Photo = { id: string; project: string; projectId: string; stage: string; note: string; by: string; at: string; state: 'sent' | 'failed'; uri: string };

const toPhoto = (one: (typeof sample.photos)[number]): Photo => ({ ...one, project: sample.projects.find((project) => project.id === one.projectId)!.name });

// GET /api/mobile/site-updates?projectId={id} (new). Newest first, only the ones that were sent.
export const getPhotos = (projectId?: string) => answer(sample.photos.filter((one) => one.state === 'sent' && (!projectId || one.projectId === projectId)).map(toPhoto));

// The person's own photos, with the ones that could not be sent
export const getMyPhotos = () => answer(sample.photos.filter((one) => one.by === (isStaff() ? me()?.name : one.by)).map(toPhoto));

// POST /api/mobile/site-updates (new). Saves the photo, stage and note together.
export function sendPhoto({ projectId, stage, note, uri }: { projectId: string; stage: string; note: string; uri: string }) {
  sample.photos.unshift({ id: newId(), projectId, stage, note, uri, by: me()?.name ?? '', at: new Date().toISOString(), state: 'sent' });
  return answer(undefined);
}

// Sends one again that failed
export function sendAgain(id: string) {
  sample.photos.find((one) => one.id === id)!.state = 'sent';
  return answer(undefined);
}
