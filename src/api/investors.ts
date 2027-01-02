import { get, post, put, remove, saveMoney } from '@/api/client';
import { type Contact, getContactsWithEmail, phoneOf } from '@/api/people';
import { changes } from '@/changes';
import { today } from '@/dates';

// How far someone is with opening the project on the website
export type Access = 'none' | 'invited' | 'expired' | 'open' | 'removed';
export type InvitedRow = { invitation_status: string | null; invitation_expires_at: string | null; user_id?: string | null };

// The same as on the website
export function accessOf({ invitation_status: status, invitation_expires_at: until, user_id }: InvitedRow): Access {
  if (status === 'accepted') return 'open';
  if (status === 'revoked') return 'removed';
  if (status === 'expired' || (status === 'pending' && until && Date.parse(until) <= Date.now())) return 'expired';
  if (status === 'pending') return 'invited';
  return user_id ? 'open' : 'none';
}

export type Given = { id: string; amount: number; date: string; number: string; note: string };
export type Investor = { id: string; contactId: string; name: string; email: string; phone: string; share: number | null; active: boolean; access: Access; given: Given[]; total: number };

type GivenRow = { id: string; amount: number; contribution_date: string | null; reference_number: string | null; notes: string | null; created_at: string };
type Row = InvitedRow & { id: string; party_id: string | null; name: string; email: string | null; phone: string | null; investment_percentage: number | null; is_active: boolean };

const toGiven = (row: GivenRow): Given => ({ id: row.id, amount: Number(row.amount), date: (row.contribution_date ?? row.created_at).slice(0, 10), number: row.reference_number ?? '', note: row.notes ?? '' });

// GET /api/reports/investors?projectId={id}. Someone who was removed stays while there is money from them.
export async function getInvestorsOf(projectId: string): Promise<Investor[]> {
  const { investors } = await get<{ investors: { investor: Row; contributions: GivenRow[]; totalContributed: number }[] }>(`/reports/investors?projectId=${projectId}`);
  return investors
    .map(({ investor: row, contributions, totalContributed }) => ({
      id: row.id,
      contactId: row.party_id ?? '',
      name: row.name,
      email: row.email ?? '',
      phone: phoneOf(row.phone),
      share: row.investment_percentage === null ? null : Number(row.investment_percentage),
      active: row.is_active,
      access: accessOf(row),
      given: contributions.map(toGiven).sort((a, b) => b.date.localeCompare(a.date)),
      total: totalContributed,
    }))
    .filter((one) => one.active || one.given.length > 0)
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
}

// An investor that the website invited by email has no contact id
export const isSame = (one: { contactId: string; email: string }, contact: Contact) => (one.contactId ? one.contactId === contact.id : one.email !== '' && one.email.toLowerCase() === contact.email.toLowerCase());

// The investor's place in the project. It is made the first time.
export async function getInvestorId(projectId: string, contact: Contact) {
  const known = (await getInvestorsOf(projectId)).find((one) => one.active && isSame(one, contact));
  if (known) return known.id;
  const { investor } = await post<{ investor: Row }>('/project-investors', { investor: { projectId, partyId: contact.id, name: contact.name, email: contact.email || null, phone: contact.phone || null } });
  return investor.id;
}

// PUT /api/project-investors/{id}
export const saveShare = (id: string, share: number | null) => put<void>(`/project-investors/${id}`, { investor: { investmentPercentage: share } });
export const saveInvestorEmail = (id: string, email: string) => put<void>(`/project-investors/${id}`, { investor: { email } });

// DELETE /api/project-investors/{id}. Their money stays.
export const removeInvestor = (id: string) => remove(`/project-investors/${id}`);

// investor is the id of one in the project, or contact- and the id of a contact that is not in it yet
export type MoneyForm = { investor: string; amount: number | null; date: string; number: string; note: string };

export async function getMoneyForm(projectId: string, edit?: string, investor = '') {
  const [investors, contacts] = await Promise.all([getInvestorsOf(projectId), getContactsWithEmail('investor')]);
  const owner = edit ? investors.find((one) => one.given.some((money) => money.id === edit)) : undefined;
  const money = owner?.given.find((one) => one.id === edit);
  if (edit && !money) throw new Error('No such money');
  const active = investors.filter((one) => one.active || one === owner);
  const others = contacts.filter((contact) => !active.some((one) => isSame(one, contact)));
  const only = active.length === 1 && others.length === 0 ? active[0].id : '';
  const form: MoneyForm = owner && money ? { investor: owner.id, amount: money.amount, date: money.date, number: money.number, note: money.note } : { investor: investor || only, amount: null, date: today(), number: '', note: '' };
  return { form, investors: active, others };
}
export type MoneyData = Awaited<ReturnType<typeof getMoneyForm>>;

const toBody = (form: MoneyForm) => ({ amount: form.amount ?? 0, contributionDate: form.date, referenceNumber: form.number.trim() || null, notes: form.note.trim() || null });

// POST /api/investor-contributions. Never counted as money from a customer.
export async function addMoney(projectId: string, form: MoneyForm, others: Contact[]) {
  const contact = others.find((one) => form.investor === `contact-${one.id}`);
  const investorId = contact ? await getInvestorId(projectId, contact) : form.investor;
  await saveMoney<void>('/investor-contributions', { contribution: { investorId, ...toBody(form) } });
}

// PUT /api/investor-contributions/{id}, with what was changed
export const changeMoney = (id: string, before: MoneyForm, now: MoneyForm) => put<void>(`/investor-contributions/${id}`, { contribution: changes(toBody(before), toBody(now)) });
export const cancelMoney = (id: string, reason: string) => remove(`/investor-contributions/${id}`, { reason });

export type InProject = { projectId: string; project: string; amount: number };

type Change = { field: 'amount' | 'contributionDate' | 'referenceNumber' | 'notes'; from: string | number | null; to: string | number | null };
export type MoneyEvent = { type: 'created' | 'edited' | 'voided'; at: string | null; by: string | null; changes?: Change[]; reason?: string | null };
// GET /api/investor-contributions/{id}/history: who added and changed it, and what
export const getMoneyHistory = async (id: string) => (await get<{ history: MoneyEvent[] }>(`/investor-contributions/${id}/history`)).history;

// GET /api/investor-contributions/all: what one investor gave, for each project
export async function getGivenBy(contactId: string, email: string): Promise<InProject[]> {
  const { contributions } = await get<{ contributions: { projectId: string; projectName: string | null; partyId: string | null; investorEmail: string | null; amount: number }[] }>('/investor-contributions/all');
  const projects = new Map<string, InProject>();
  for (const { projectId, projectName, partyId, investorEmail, amount } of contributions) {
    if (!isSame({ contactId: partyId ?? '', email: investorEmail ?? '' }, { id: contactId, email } as Contact)) continue;
    const before = projects.get(projectId)?.amount ?? 0;
    projects.set(projectId, { projectId, project: projectName ?? '', amount: before + Number(amount) });
  }
  return [...projects.values()];
}
