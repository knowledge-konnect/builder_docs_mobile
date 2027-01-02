import { me } from '@/api/account';
import { ApiError, ConnectionError, get, post, problemOf, put } from '@/api/client';
import { text } from '@/en';
import { deleteKept, keepFile } from '@/keepFile';
import { getSaved, save } from '@/saved';
import { shrink } from '@/shrink';

export type Photo = { id: string; project: string; projectId: string; stage: string; note: string; by: string; at: string; state: 'sent' | 'failed'; uri: string; shared?: boolean };

type Row = { id: string; projectId: string; projectName: string; stage: string | null; note: string; by: string; at: string; photoUrl: string; shared?: boolean };

const toPhoto = ({ id, projectId, projectName, stage, note, by, at, photoUrl, shared }: Row): Photo => ({ id, projectId, project: projectName, stage: stage ?? text.photo.other, note, by, at, state: 'sent', uri: photoUrl, shared });

// PUT /api/project-progress-updates/{id}. Only an owner or admin chooses what the customer sees.
export const sharePhoto = (id: string, shared: boolean) => put<void>(`/project-progress-updates/${id}`, { update: { visibilityStatus: shared ? 'published' : 'draft' } });

// GET /api/mobile/site-updates. Newest first.
export async function getPhotos(projectId?: string): Promise<Photo[]> {
  try {
    return (await get<{ updates: Row[] }>(`/mobile/site-updates${projectId ? `?projectId=${projectId}` : ''}`)).updates.map(toPhoto);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return []; // the server does not have this API yet
    throw error;
  }
}

// Photos that could not be sent wait on this phone, for each person
export type NewPhoto = { id: string; projectId: string; project: string; stageId?: string; stage: string; note: string; uri: string };
type Unsent = NewPhoto & { at: string };

const unsentName = () => `unsent ${me()?.email}`;
const getUnsent = () => getSaved<Unsent[]>(unsentName()) ?? [];
const setUnsent = (list: Unsent[]) => save(unsentName(), list.length ? list : undefined);

const getWaiting = () => getUnsent().map((one): Photo => ({ ...one, by: me()?.name ?? '', state: 'failed' }));

// Of one project
export const waitingPhotos = (projectId: string) => getWaiting().filter((one) => one.projectId === projectId);

// The person's own photos, with the ones that could not be sent
export async function getMyPhotos(): Promise<Photo[]> {
  const waiting = getWaiting();
  try {
    const { updates } = await get<{ updates: Row[] }>('/mobile/site-updates?mine=true');
    return [...waiting, ...updates.map(toPhoto)];
  } catch (error) {
    if (waiting.length && error instanceof ConnectionError) return waiting; // without internet, still show what has to be sent
    throw error;
  }
}

// POST /api/mobile/site-updates. Saves the photo, stage and note together. The id stops a second copy.
const send = async ({ id, projectId, stageId, note, uri }: NewPhoto) => post<void>('/mobile/site-updates', { id, projectId, stageId, note, photo: await shrink(uri) });

// Without internet, or while the server does not answer, a photo is kept on this phone and sent later
export async function sendPhoto(photo: NewPhoto): Promise<'sent' | 'kept'> {
  try {
    await send(photo);
    return 'sent';
  } catch (error) {
    if (problemOf(error) === 'other') throw error;
    setUnsent([{ ...photo, uri: await keepFile(photo.uri, `${photo.id}.jpg`), at: new Date().toISOString() }, ...getUnsent()]);
    return 'kept';
  }
}

export async function sendAgain(id: string) {
  const photo = getUnsent().find((one) => one.id === id);
  if (!photo) return;
  await send(photo);
  forgetWaiting(id);
}

// Also for a photo that can never be sent, because its project is gone
export function forgetWaiting(id: string) {
  const photo = getUnsent().find((one) => one.id === id);
  setUnsent(getUnsent().filter((one) => one.id !== id));
  if (photo) deleteKept(photo.uri);
}

// For a page that shows photos, to load again after the waiting ones went
const listeners = new Set<() => void>();
export function onPhotosSent(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

let sending = false;

// Sends what waits on this phone, oldest first, and gives how many went. Called when the app opens and every minute.
export async function sendWaiting(): Promise<number> {
  if (sending || !me()) return 0;
  sending = true;
  let sent = 0;
  try {
    for (const { id } of [...getUnsent()].reverse()) {
      try {
        await sendAgain(id);
        sent += 1;
      } catch (error) {
        if (problemOf(error) !== 'other') break; // still no internet. Any other photo may still go.
      }
    }
  } finally {
    sending = false;
  }
  if (sent > 0) for (const listener of listeners) listener();
  return sent;
}
