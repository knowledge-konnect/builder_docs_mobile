import { get, put, saveMoney } from '@/api/client';

export type Payment = { id: string; name: string; percentage: number; amount: number; status: 'not_asked' | 'draft' | 'asked' | 'part_paid' | 'paid' | 'asked_elsewhere'; paid: number; dueDate: string | null };
export type Step =
  | { kind: 'collect'; stageName: string | null; amount: number; dueDate: string | null; overdue: boolean }
  | { kind: 'ask_payment'; paymentStageId: string; stageName: string; amount: number }
  | { kind: 'start_work'; stageId: string; stageName: string; laterStages?: { id: string; name: string }[] }
  | { kind: 'finish_work'; stageId: string; stageName: string }
  | { kind: 'close_project' };
export type Plan = { stages: Payment[]; nextSteps: Step[] };

// GET /api/projects/{id}/payment-plan: the payments of the quotation, and what to do next
export const getPlan = (projectId: string) => get<Plan>(`/projects/${projectId}/payment-plan`);

// Makes the invoice for one payment. An advance that is there already pays it, so this gives what is left to pay.
export async function askForPayment(projectId: string, { id, amount }: Payment, dueDate: string) {
  await saveMoney<void>(`/projects/${projectId}/payment-plan/${id}/ask`, { dueDate });
  // It is asked now, so a failed reload must not show it as failed
  const plan = await getPlan(projectId).catch(() => undefined);
  return amount - (plan?.stages.find((one) => one.id === id)?.paid ?? 0);
}

// The work is at this stage already, so the stages before it are done
export const startFurther = (stageId: string) => put<void>(`/project-stages/${stageId}`, { stage: { status: 'in_progress', finishEarlier: true } });
export const setWork = (stageId: string, state: 'in_progress' | 'completed') => put<void>(`/project-stages/${stageId}`, { stage: { status: state } });
export const finishProject = (projectId: string) => put<void>(`/projects/${projectId}`, { status: 'completed' });
