import { get, post, put, remove } from '@/api/client';
import type { StageStatus } from '@/api/projects';
import { changes } from '@/changes';

// place is its number in the list, from 1
export type StageForm = { name: string; place: number; status: StageStatus; percent: number; start: string; end: string };
export type FullStage = StageForm & { id: string };
type Row = { id: string; name: string; sequence_number: number; status: StageStatus; completion_percentage: number | null; planned_start_date: string | null; planned_end_date: string | null };

const dayOf = (value: string | null) => value?.slice(0, 10) ?? '';

// GET /api/project-stages?projectId={id}, in order
export async function getStages(projectId: string): Promise<FullStage[]> {
  const { stages } = await get<{ stages: Row[] }>(`/project-stages?projectId=${projectId}`);
  return stages.map((one, i) => ({ id: one.id, name: one.name, place: i + 1, status: one.status, percent: Number(one.completion_percentage ?? 0), start: dayOf(one.planned_start_date), end: dayOf(one.planned_end_date) }));
}

// A stage that is done is 100%, and one that did not start is 0%
const percentOf = ({ status, percent }: StageForm) => (status === 'completed' ? 100 : status === 'pending' ? 0 : percent);

const toBody = (form: StageForm) => ({ name: form.name.trim(), sequenceNumber: form.place, status: form.status, completionPercentage: percentOf(form), plannedStartDate: form.start || null, plannedEndDate: form.end || null });

// POST /api/project-stages
export const addStage = (projectId: string, form: StageForm) => post<void>('/project-stages', { stage: { projectId, ...toBody(form) } });

// PUT /api/project-stages/{id}, with what was changed. finishEarlier also marks the waiting stages before it as done.
export function saveStage(id: string, before: StageForm, now: StageForm, finishEarlier: boolean) {
  const { status, completionPercentage, ...changed } = changes(toBody(before), toBody(now));
  const moved = status !== undefined || completionPercentage !== undefined;
  return put<void>(`/project-stages/${id}`, { stage: { ...changed, ...(moved && { status: now.status, completionPercentage: percentOf(now) }), ...(finishEarlier && { finishEarlier }) } });
}

// DELETE /api/project-stages/{id}. The API says no when work or photos are saved for it.
export const removeStage = (id: string) => remove(`/project-stages/${id}`);
