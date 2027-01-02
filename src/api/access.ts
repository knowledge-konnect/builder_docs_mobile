import { ApiError, get, post, remove } from '@/api/client';
import { type Access, accessOf, getInvestorId, getInvestorsOf, type InvitedRow, saveInvestorEmail } from '@/api/investors';
import { type Contact, getBillingCustomers, getContactsWithEmail, saveEmail } from '@/api/people';
import { getBuyers } from '@/api/flats';
import { getProject } from '@/api/projects';
import { text } from '@/en';

export const website = process.env.EXPO_PUBLIC_WEBSITE_URL ?? 'https://construction-management-sigma.vercel.app';

export type Kind = 'customer' | 'investor';
export type CanSee = { id: string; kind: Kind; name: string; email: string; phone: string; access: Access; contactId?: string };
// The link is given only once, so it has to be sent now
export type Invite = { name: string; email: string; phone: string; kind: Kind; link: string; until: string };

type ClientRow = InvitedRow & { id: string; email: string };
type Invitation = { token: string; expiresAt: string };

const toInvite = (person: Omit<Invite, 'link' | 'until'>, { token, expiresAt }: Invitation): Invite => ({ ...person, link: `${website}/invite/${token}`, until: expiresAt });

// Who outside the company can open this project on the website
export async function getAccess(projectId: string) {
  const [project, customers, billing, investors, { access }] = await Promise.all([getProject(projectId), getContactsWithEmail('customer'), getBillingCustomers(), getInvestorsOf(projectId), get<{ access: ClientRow[] }>(`/project-client-access?projectId=${projectId}`)]);
  const flats = project.model === 'property_development';
  const buyers = flats ? (await getBuyers()).filter((one) => one.projectId === projectId).map((one) => billing.find((row) => row.id === one.customerId)?.contactId) : [];
  const contactId = billing.find((one) => one.id === project.customerId)?.contactId;
  const clients = access
    .filter((row) => row.invitation_status !== 'revoked')
    .map((row): CanSee => {
      const contact = customers.find((one) => one.email.toLowerCase() === row.email.toLowerCase());
      return { id: row.id, kind: 'customer', name: contact?.name ?? row.email, email: row.email, phone: contact?.phone ?? '', access: accessOf(row) };
    });
  return {
    name: project.name,
    // A house has one customer, so only that one can be invited. Flats have many buyers, each with a booking.
    customers: flats ? customers.filter((one) => buyers.includes(one.id)) : customers.filter((one) => one.id === contactId),
    flats,
    hasCustomer: flats || project.customerId !== '',
    people: [...clients, ...investors.filter((one) => one.active).map(({ id, name, email, phone, contactId: contact, access: now }): CanSee => ({ id, kind: 'investor', name, email, phone, access: now, contactId: contact }))],
  };
}

// POST /api/project-client-access. Someone with a login can open the project at once, and then there is no link.
async function inviteCustomer(projectId: string, person: { name: string; email: string; phone: string }) {
  const { invitation } = await post<{ invitation?: Invitation }>('/project-client-access', { access: { projectId, email: person.email } });
  return invitation && toInvite({ ...person, kind: 'customer' }, invitation);
}

// POST /api/project-investors/{id}/invite
async function inviteInvestor(id: string, person: { name: string; email: string; phone: string }) {
  const { invitation } = await post<{ invitation: Invitation }>(`/project-investors/${id}/invite`, {});
  return toInvite({ ...person, kind: 'investor' }, invitation);
}

// A link works once. A new one ends the one before.
export const inviteAgain = (projectId: string, one: CanSee) => (one.kind === 'customer' ? inviteCustomer(projectId, one) : inviteInvestor(one.id, one));

export const stopAccess = ({ id, kind }: CanSee) => (kind === 'customer' ? remove(`/project-client-access/${id}`) : post<void>(`/project-investors/${id}/revoke-access`, {}));

// They log in with the email of their contact, so that is saved first
export async function invite(projectId: string, kind: Kind, contact: Contact, typed: string) {
  const email = typed.trim().toLowerCase();
  const person = { name: contact.name, email, phone: contact.phone };
  const saveContact = async () => {
    if (contact.email.trim().toLowerCase() !== email) await saveEmail(contact.id, email);
  };
  if (kind === 'customer') {
    await saveContact();
    return inviteCustomer(projectId, person);
  }
  const investorId = await getInvestorId(projectId, contact);
  const investor = (await getInvestorsOf(projectId)).find((one) => one.id === investorId);
  if (investor?.access === 'open') throw new ApiError(text.access.already(contact.name), 409);
  await saveContact();
  if (investor?.email.toLowerCase() !== email) await saveInvestorEmail(investorId, email);
  return inviteInvestor(investorId, person);
}
