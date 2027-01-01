import { answer, sample } from '@/api/sample';

export type Stage = { name: string; state: 'done' | 'now' | 'next' };
export type Work = { id: string; name: string; place: string; percent: number; stage: string; stages: Stage[] };
export type Project = Work & { customer: string; contract: number; received: number; spent: number; toCollect: number };

const customerOf = (id: string) => sample.customers.find((one) => one.id === id)!;

const toWork = ({ id, name, customerId, percent, stages }: (typeof sample.projects)[number]): Work => ({
  id,
  name,
  place: customerOf(customerId).place,
  percent,
  stage: stages.find((one) => one.state === 'now')?.name ?? '',
  stages,
});

const toProject = (one: (typeof sample.projects)[number]): Project => ({
  ...toWork(one),
  customer: customerOf(one.customerId).name,
  contract: one.contract,
  received: one.received,
  spent: one.spent,
  toCollect: one.toCollect,
});

// GET /api/projects
export const getProjects = () => answer(sample.projects.map(toProject));

// GET /api/projects/{id} and /api/project-stages?projectId={id}
export async function getProject(id: string) {
  const one = sample.projects.find((project) => project.id === id);
  if (!one) throw new Error('No such project');
  return answer(toProject(one));
}

// GET /api/mobile/my-projects (new). Has no amounts, so staff never receive them.
export const getMyWork = () => answer(sample.projects.map(toWork));
