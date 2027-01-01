import { get } from '@/api/client';

export type Stage = { id: string; name: string; state: 'done' | 'now' | 'next' };
export type ProjectStatus = 'in_progress' | 'planned' | 'on_hold' | 'completed';
export type Work = { id: string; name: string; place: string; status: ProjectStatus; percent: number; stages: Stage[] };
export type Project = Work & { customer: string; customerId: string; contract: number; received: number; spent: number; toCollect: number };

type StageRow = { id: string; name: string; status: string };
type ProjectRow = {
  id: string;
  name: string;
  status: string;
  site_address: string | null;
  contract_amount: number | null;
  progress_percent: number | null;
  customer_id: string | null;
  customers: { name: string; city: string | null } | null;
};
type Dashboard = { dashboard: { projectSummaries: { projectId: string; collected: number; expenses: number; netOutstanding: number }[] } };

const states: Record<string, Stage['state']> = { completed: 'done', in_progress: 'now' };
const toStages = (rows: StageRow[]) => rows.filter((one) => one.status !== 'skipped').map(({ id, name, status }): Stage => ({ id, name, state: states[status] ?? 'next' }));

// The work going on now
export const stageNow = (stages: Stage[]) => stages.find((one) => one.state === 'now');

// Finished projects go last
const order: string[] = ['in_progress', 'planned', 'on_hold', 'completed'];
const byStatus = (a: { status: string }, b: { status: string }) => order.indexOf(a.status) - order.indexOf(b.status);

// GET /api/projects, with the totals of GET /api/reports/dashboard-v2
export async function getProjects(): Promise<Project[]> {
  const [{ projects }, { dashboard }] = await Promise.all([get<{ projects: ProjectRow[] }>('/projects'), get<Dashboard>('/reports/dashboard-v2')]);
  const totals = new Map(dashboard.projectSummaries.map((one) => [one.projectId, one]));
  return projects
    .filter((one) => one.status !== 'cancelled')
    .sort(byStatus)
    .map((one) => {
      const total = totals.get(one.id);
      return {
        id: one.id,
        name: one.name,
        place: one.site_address || one.customers?.city || '',
        status: one.status as ProjectStatus,
        percent: one.progress_percent ?? 0,
        stages: [], // only the project's own page has them
        customer: one.customers?.name ?? '',
        customerId: one.customer_id ?? '',
        contract: Number(one.contract_amount ?? 0),
        received: total?.collected ?? 0,
        spent: total?.expenses ?? 0,
        toCollect: total?.netOutstanding ?? 0,
      };
    });
}

// The same with GET /api/project-stages?projectId={id}
export async function getProject(id: string): Promise<Project> {
  const [projects, { stages }] = await Promise.all([getProjects(), get<{ stages: StageRow[] }>(`/project-stages?projectId=${id}`)]);
  const project = projects.find((one) => one.id === id);
  if (!project) throw new Error('No such project');
  return { ...project, stages: toStages(stages) };
}

type MyProject = { id: string; name: string; siteAddress: string | null; status: ProjectStatus; percent: number; stages: StageRow[] };

// GET /api/mobile/my-projects. Has no amounts, so staff never receive them.
export async function getMyWork(): Promise<Work[]> {
  const { projects } = await get<{ projects: MyProject[] }>('/mobile/my-projects');
  return projects.sort(byStatus).map(({ id, name, siteAddress, status, percent, stages }) => ({ id, name, place: siteAddress ?? '', status, percent, stages: toStages(stages) }));
}
