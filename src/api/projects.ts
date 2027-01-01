import { get, post } from '@/api/client';
import { getBillingId } from '@/api/people';
import { text } from '@/en';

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

// For the line under a title: 2 projects running, or 1 project to start
export function countWork(projects: { status: ProjectStatus }[]) {
  const many = (status: ProjectStatus) => projects.filter((one) => one.status === status).length;
  return many('in_progress') || !many('planned') ? text.home.running(many('in_progress')) : text.home.toStart(many('planned'));
}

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

type Type = { id: string; name: string };
type AcceptedRow = { id: string; project_name: string | null; project_city: string | null; project_location: string | null; project_type: string | null; project_type_id: string | null; grand_total: number | null; customers: { name: string } | null };
export type Accepted = { id: string; name: string; customer: string; place: string; typeId: string; type: string; amount: number };

// GET /api/masters/projectTypes: house, villa, apartment. The work stages come from the type.
export const getTypes = async () => (await get<{ items: Type[] }>('/masters/projectTypes')).items.map(({ id, name }) => ({ id, name }));

// What the accepted quotation says about the project
export async function getAccepted(quotationId: string): Promise<Accepted | undefined> {
  const { quotations } = await get<{ quotations: AcceptedRow[] }>('/quotations');
  const one = quotations.find(({ id }) => id === quotationId);
  return one && { id: one.id, name: one.project_name ?? '', customer: one.customers?.name ?? '', place: one.project_location || one.project_city || '', typeId: one.project_type_id ?? '', type: one.project_type ?? '', amount: Number(one.grand_total ?? 0) };
}

type NewProject = { name: string; place: string; typeId: string; type: string; amount: number | null; contactId?: string; quotationId?: string };

// POST /api/projects. With a quotation, the customer comes from it. Gives the project's id.
export async function addProject({ name, place, typeId, type, amount, contactId, quotationId }: NewProject) {
  const { project } = await post<{ project: { id: string } }>('/projects', {
    name,
    siteAddress: place || null,
    projectTypeId: typeId || null,
    projectType: type,
    businessModel: 'contract_construction',
    contractAmount: amount ?? 0,
    customerId: contactId ? await getBillingId(contactId) : null,
    sourceDocumentId: quotationId ?? null,
  });
  return project.id;
}
