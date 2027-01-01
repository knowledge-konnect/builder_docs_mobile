import { get, post, put, remove } from '@/api/client';

export type Person = { id: string; name: string; place: string; phone: string };

type Row = { id: string; name: string; mobile: string | null; city: string | null; party_id?: string | null };

// 10 digits, from any way it was typed: +91 90000 00001
export const phoneOf = (mobile?: string | null) => (mobile ?? '').replace(/\D/g, '').slice(-10);

const toPerson = ({ id, name, mobile, city }: Row): Person => ({ id, name, place: city ?? '', phone: phoneOf(mobile) });
const byName = (a: Person, b: Person) => a.name.localeCompare(b.name);

// GET /api/parties: the contacts of the website's Customers and Suppliers pages
const getContacts = async (type: PersonType) => (await get<{ parties: Row[] }>(`/parties?type=${type}&activeOnly=true`)).parties.map(toPerson).sort(byName);

export const getCustomers = () => getContacts('customer');
export const getSuppliers = () => getContacts('supplier');
export const getInvestors = () => getContacts('investor');

// GET /api/customers: the customers of projects, invoices and receipts
export const getPayingCustomers = async () => (await get<{ customers: Row[] }>('/customers')).customers.map(toPerson);

export type PersonType = 'customer' | 'supplier' | 'investor';

// POST /api/parties. Gives the contact's id.
export const addPerson = async (type: PersonType, { name, phone, place }: { name: string; phone: string; place: string }) =>
  (await post<{ party: Row }>('/parties', { name, mobile: phone, city: place || null, is_customer: type === 'customer', is_supplier: type === 'supplier', is_investor: type === 'investor' })).party.id;

export type PersonDetails = Person & { email: string; address: string; gst: string };

// GET /api/parties/{id}
export async function getPerson(id: string): Promise<PersonDetails> {
  const { party } = await get<{ party: Row & { email: string | null; address: string | null; gstin: string | null } }>(`/parties/${id}`);
  return { ...toPerson(party), email: party.email ?? '', address: party.address ?? '', gst: party.gstin ?? '' };
}

// PUT /api/parties/{id}. The API changes the same details on this customer's invoices and quotations.
export const savePerson = ({ id, name, phone, place, email, address, gst }: PersonDetails) => put<void>(`/parties/${id}`, { name, mobile: phone || null, city: place || null, email: email || null, address: address || null, gstin: gst || null });

// DELETE /api/parties/{id}. The API says no when a project, bill or payment uses this name.
export const removePerson = (id: string) => remove(`/parties/${id}`);

// The ids this contact has in projects and invoices
export const getCustomerIds = async (contactId: string) => (await get<{ customers: Row[] }>('/customers')).customers.filter((one) => one.party_id === contactId).map((one) => one.id);

// A project needs the customer's billing record. It is made from the contact the first time.
export async function getBillingId(contactId: string) {
  const [{ customers }, contacts] = await Promise.all([get<{ customers: Row[] }>('/customers'), getCustomers()]);
  const contact = contacts.find((one) => one.id === contactId);
  const ready = customers.find((one) => one.party_id === contactId) ?? customers.find((one) => !one.party_id && contact?.phone && phoneOf(one.mobile) === contact.phone);
  if (ready) return ready.id;
  return (await post<{ customer: Row }>('/customers', { name: contact?.name, mobile: contact?.phone || null, city: contact?.place || null, party_id: contactId })).customer.id;
}
