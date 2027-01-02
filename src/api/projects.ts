import { get, post, put } from '@/api/client';
import { getCompany } from '@/api/company';
import { getAllContacts, getBillingCustomers, getBillingId, type Person } from '@/api/people';
import { type BusinessModel, businessModels } from '@/businessModels';
import { changes } from '@/changes';
import { text } from '@/en';
import { getSaved } from '@/saved';

export type Stage = { id: string; name: string; state: 'done' | 'now' | 'next' | 'hold' | 'skip' };
export type ProjectStatus = 'in_progress' | 'planned' | 'on_hold' | 'completed' | 'cancelled';
export type Work = { id: string; name: string; place: string; status: ProjectStatus; percent: number; stages: Stage[] };
// stage is the work going on, or the next one
export type Project = Work & { stage: string; customer: string; customerId: string; contract: number; received: number; spent: number; toCollect: number; budget?: number; model?: BusinessModel | null; joint?: boolean };

type StageRow = { id: string; name: string; status: StageStatus };
export type StageStatus = 'pending' | 'in_progress' | 'completed' | 'on_hold' | 'skipped';
type ProjectRow = {
  id: string;
  name: string;
  status: string;
  site_address: string | null;
  contract_amount: number | null;
  progress_percent: number | null;
  customer_id: string | null;
  customers: { name: string; city: string | null } | null;
  budget_amount: number | null;
  business_model: BusinessModel | null;
  development_arrangement: 'self' | 'joint_development' | null;
};
type Dashboard = { dashboard: { projectSummaries: { projectId: string; collected: number; expenses: number; netOutstanding: number }[] }; projectProgress: { projectId: string; currentStageName: string | null }[] };

const states: Record<StageStatus, Stage['state']> = { completed: 'done', in_progress: 'now', pending: 'next', on_hold: 'hold', skipped: 'skip' };
const toStages = (rows: StageRow[]) => rows.map(({ id, name, status }): Stage => ({ id, name, state: states[status] ?? 'next' }));
// Photos are for the work that is done
const needed = (rows: StageRow[]) => rows.filter((one) => one.status !== 'skipped');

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

export const getProjects = async () => (await getEveryProject()).filter((one) => one.status !== 'cancelled');
export const getCancelled = async () => (await getEveryProject()).filter((one) => one.status === 'cancelled');

// The website's dashboard. Home needs more of it, and one path means one request for both.
export const dashboardPath = '/reports/dashboard-full';

// GET /api/projects, with the totals of the dashboard
async function getEveryProject(): Promise<Project[]> {
  const [{ projects }, { dashboard, projectProgress }] = await Promise.all([get<{ projects: ProjectRow[] }>('/projects'), get<Dashboard>(dashboardPath)]);
  const totals = new Map(dashboard.projectSummaries.map((one) => [one.projectId, one]));
  const stages = new Map(projectProgress.map((one) => [one.projectId, one.currentStageName]));
  return projects
    .sort(byStatus)
    .map((one) => {
      const total = totals.get(one.id);
      return {
        id: one.id,
        name: one.name,
        place: one.site_address || one.customers?.city || '',
        status: one.status as ProjectStatus,
        percent: one.progress_percent ?? 0,
        stage: stages.get(one.id) ?? '',
        stages: [], // only the project's own page has them
        customer: one.customers?.name ?? '',
        customerId: one.customer_id ?? '',
        contract: Number(one.contract_amount ?? 0),
        received: total?.collected ?? 0,
        spent: total?.expenses ?? 0,
        toCollect: total?.netOutstanding ?? 0,
        budget: Number(one.budget_amount ?? 0),
        model: one.business_model,
        joint: one.development_arrangement === 'joint_development',
      };
    });
}

// The project as the list or Home showed it, so its page opens at once
export function getListed(id: string) {
  const lists = [getSaved<{ data: Project[] }>('projects')?.data, getSaved<{ data: { projects: Project[] } }>('home-4')?.data.projects];
  return lists.flatMap((list) => list ?? []).find((one) => one.id === id);
}

// The same with GET /api/project-stages?projectId={id}
export async function getProject(id: string): Promise<Project> {
  const [projects, { stages }] = await Promise.all([getEveryProject(), get<{ stages: StageRow[] }>(`/project-stages?projectId=${id}`)]);
  const project = projects.find((one) => one.id === id);
  if (!project) throw new Error('No such project');
  return { ...project, stages: toStages(stages) };
}

type MyProject = { id: string; name: string; siteAddress: string | null; status: ProjectStatus; percent: number; stages: StageRow[] };

// GET /api/mobile/my-projects. Has no amounts, so staff never receive them.
export async function getMyWork(): Promise<Work[]> {
  const { projects } = await get<{ projects: MyProject[] }>('/mobile/my-projects');
  return projects.sort(byStatus).map(({ id, name, siteAddress, status, percent, stages }) => ({ id, name, place: siteAddress ?? '', status, percent, stages: toStages(needed(stages)) }));
}

type Type = { id: string; name: string };

// GET /api/masters/projectTypes: house, villa, apartment. The work stages come from the type.
export const getTypes = async () => (await get<{ items: Type[] }>('/masters/projectTypes')).items.map(({ id, name }) => ({ id, name }));

// The business types of the company's projects. These cannot be switched off.
export const getUsedModels = async () => [...new Set((await get<{ projects: ProjectRow[] }>('/projects')).projects.flatMap((one) => one.business_model ?? []))];

// What the website's project form asks. customerId is a contact, or a customer of a project that is no contact.
export type ProjectForm = {
  name: string;
  customerId: string;
  typeId: string;
  model: BusinessModel | '';
  arrangement: 'self' | 'joint_development';
  amount: number | null;
  place: string;
  notes: string;
  start: string;
  end: string;
  budget: number | null;
  sales: number | null;
  land: number | null;
  quotationId: string;
  flats: string;
  builderFlats: string;
  landownerId: string;
  jdaNumber: string;
  jdaLink: string;
  jdaDate: string;
};

const empty: ProjectForm = { name: '', customerId: '', typeId: '', model: '', arrangement: 'self', amount: null, place: '', notes: '', start: '', end: '', budget: null, sales: null, land: null, quotationId: '', flats: '', builderFlats: '', landownerId: '', jdaNumber: '', jdaLink: '', jdaDate: '' };

type FullRow = ProjectRow & {
  updated_at: string;
  source_document_id: string | null;
  project_type_id: string | null;
  description: string | null;
  start_date: string | null;
  expected_end_date: string | null;
  projected_sales_value: number | null;
  land_cost: number | null;
  total_project_flats: number | null;
  builder_share_units: number | null;
  landowner_party_id: string | null;
  jda_agreement_reference: string | null;
  jda_agreement_document_url: string | null;
  jda_agreement_date: string | null;
};
type AcceptedRow = { id: string; document_number: string | null; status: string; customer_id: string | null; project_name: string | null; project_city: string | null; project_location: string | null; project_type: string | null; project_type_id: string | null; grand_total: number | null; revision_of: string | null; customers: { name: string } | null };
export type Accepted = { id: string; number: string; name: string; customer: string; customerId: string; place: string; typeId: string; amount: number };

const amountOf = (value: number | null) => Number(value) || null; // the website saves 0 for an empty amount
const dayOf = (value: string | null) => value?.slice(0, 10) ?? '';

// Everything the project form needs. Without an id it is for a new project.
export async function getProjectForm(id?: string) {
  const [contacts, customers, types, company, { quotations }, { projects }] = await Promise.all([getAllContacts(), getBillingCustomers(), getTypes(), getCompany(), get<{ quotations: AcceptedRow[] }>('/quotations'), get<{ projects: FullRow[] }>('/projects')]);
  const row = id ? projects.find((one) => one.id === id) : undefined;
  if (id && !row) throw new Error('No such project');

  const choices: Person[] = contacts.filter((one) => one.customer);
  const choiceOf = (billingId: string | null) => {
    const customer = customers.find((one) => one.id === billingId);
    if (!customer) return '';
    if (choices.some((one) => one.id === customer.contactId)) return customer.contactId;
    if (!choices.some((one) => one.id === customer.id)) choices.push(customer); // an old customer without a contact
    return customer.id;
  };

  // A project made from one version of a quotation covers every version of it
  const older = new Map(quotations.map((one) => [one.id, one.revision_of]));
  const firstOf = (quotationId: string): string => {
    const before = older.get(quotationId);
    return before ? firstOf(before) : quotationId;
  };
  const used = new Set(projects.filter((one) => one.id !== id && one.source_document_id).map((one) => firstOf(one.source_document_id ?? '')));
  const accepted = quotations
    .filter((one) => (one.status === 'Accepted' && !used.has(firstOf(one.id))) || one.id === row?.source_document_id)
    .map((one): Accepted => ({
      id: one.id,
      number: one.document_number ?? '',
      name: one.project_name ?? '',
      customer: one.customers?.name ?? '',
      customerId: choiceOf(one.customer_id),
      place: one.project_location || one.project_city || '',
      typeId: (types.find((type) => type.id === one.project_type_id) ?? types.find((type) => type.name === one.project_type))?.id ?? '',
      amount: Number(one.grand_total ?? 0),
    }));

  const models = businessModels.filter((one) => one === row?.business_model || (company.enabled_business_models ?? businessModels).includes(one));
  const form: ProjectForm = row
    ? {
        name: row.name,
        customerId: choiceOf(row.customer_id),
        typeId: row.project_type_id ?? '',
        model: row.business_model ?? '',
        arrangement: row.development_arrangement ?? 'self',
        amount: amountOf(row.contract_amount),
        place: row.site_address ?? '',
        notes: row.description ?? '',
        start: dayOf(row.start_date),
        end: dayOf(row.expected_end_date),
        budget: amountOf(row.budget_amount),
        sales: amountOf(row.projected_sales_value),
        land: amountOf(row.land_cost),
        quotationId: row.source_document_id ?? '',
        flats: String(row.total_project_flats ?? ''),
        builderFlats: String(row.builder_share_units ?? ''),
        landownerId: row.landowner_party_id ?? '',
        jdaNumber: row.jda_agreement_reference ?? '',
        jdaLink: row.jda_agreement_document_url ?? '',
        jdaDate: dayOf(row.jda_agreement_date),
      }
    : { ...empty, model: models.length === 1 ? models[0] : models.includes('contract_construction') ? 'contract_construction' : '' };
  return { form, customers: choices, people: contacts, types, models, accepted, saved: row && { id: row.id, updatedAt: row.updated_at } };
}
export type ProjectFormData = Awaited<ReturnType<typeof getProjectForm>>;

// The API's names. What the business type does not have is null, as on the website.
function toBody(form: ProjectForm, customerId: string | null, types: Type[]) {
  const develops = form.model === 'property_development';
  const joint = develops && form.arrangement === 'joint_development';
  const flats = joint && form.flats ? Number(form.flats) : null;
  const builderFlats = joint && form.builderFlats ? Number(form.builderFlats) : null;
  return {
    name: form.name.trim(),
    customerId,
    projectTypeId: form.typeId || null,
    projectTypeSnapshot: types.find((one) => one.id === form.typeId)?.name ?? null,
    businessModel: form.model || null,
    contractAmount: develops ? 0 : (form.amount ?? 0),
    siteAddress: form.place.trim() || null,
    description: form.notes.trim() || null,
    startDate: form.start || null,
    expectedEndDate: form.end || null,
    budgetAmount: form.budget,
    projectedSalesValue: form.sales ?? 0,
    landCost: form.land ?? 0,
    sourceDocumentId: form.quotationId || null,
    developmentArrangement: develops ? form.arrangement : null,
    totalProjectFlats: flats,
    builderShareUnits: builderFlats,
    landownerShareUnits: flats !== null && builderFlats !== null ? flats - builderFlats : null,
    landowner_party_id: (joint && form.landownerId) || null,
    jdaAgreementReference: (joint && form.jdaNumber.trim()) || null,
    jdaAgreementDocumentUrl: (joint && form.jdaLink.trim()) || null,
    jdaAgreementDate: (joint && form.jdaDate) || null,
  };
}

// POST /api/projects, or PUT /api/projects/{id} with what was changed. Gives the project's id.
// The API says no when someone else changed the project after this form was opened.
export async function saveProject(now: ProjectForm, { form: before, types, saved }: ProjectFormData) {
  const customerId = now.customerId && now.customerId !== before.customerId ? await getBillingId(now.customerId) : null;
  if (!saved) return (await post<{ project: { id: string } }>('/projects', toBody(now, customerId, types))).project.id;
  const same = now.customerId === before.customerId;
  const { customerId: sent, ...changed } = changes(toBody(before, null, types), toBody(now, customerId, types));
  await put<void>(`/projects/${saved.id}`, { ...changed, ...(!same && { customerId: sent ?? null }), expectedUpdatedAt: saved.updatedAt });
  return saved.id;
}

// PUT /api/projects/{id}
export const setStatus = (id: string, status: 'in_progress' | 'on_hold' | 'cancelled') => put<void>(`/projects/${id}`, { status });
