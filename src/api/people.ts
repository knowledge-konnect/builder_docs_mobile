import { ApiError, get, post, put, remove } from '@/api/client';
import { changes } from '@/changes';
import { text } from '@/en';

export type Person = { id: string; name: string; place: string; phone: string };

type Row = { id: string; name: string; mobile: string | null; email?: string | null; city: string | null; party_id?: string | null; is_customer?: boolean };

// 10 digits, from any way it was typed: +91 90000 00001
export const phoneOf = (mobile?: string | null) => (mobile ?? '').replace(/\D/g, '').slice(-10);

const toPerson = ({ id, name, mobile, city }: Row): Person => ({ id, name, place: city ?? '', phone: phoneOf(mobile) });
const byName = (a: Person, b: Person) => a.name.localeCompare(b.name);

// GET /api/parties: the contacts of the website's Customers and Suppliers pages
const getContacts = async (type: PersonType) => (await get<{ parties: Row[] }>(`/parties?type=${type}&activeOnly=true`)).parties.map(toPerson).sort(byName);

export const getCustomers = () => getContacts('customer');
export const getSuppliers = () => getContacts('supplier');
export const getInvestors = () => getContacts('investor');

// With the email, for an invitation to the website
export type Contact = Person & { email: string };
export const getContactsWithEmail = async (type: PersonType) => (await get<{ parties: Row[] }>(`/parties?type=${type}&activeOnly=true`)).parties.map((row): Contact => ({ ...toPerson(row), email: row.email ?? '' })).sort(byName);
export const saveEmail = (id: string, email: string) => put<void>(`/parties/${id}`, { email });

// Every contact, for the customer and the landowner of a project
export const getAllContacts = async () => (await get<{ parties: Row[] }>('/parties?activeOnly=true')).parties.map((row) => ({ ...toPerson(row), customer: !!row.is_customer })).sort(byName);

// GET /api/customers: the customers of projects, invoices and receipts
export const getBillingCustomers = async () => (await get<{ customers: Row[] }>('/customers')).customers.map((row) => ({ ...toPerson(row), contactId: row.party_id ?? '' }));
export const getPayingCustomers = async () => (await get<{ customers: Row[] }>('/customers')).customers.map(toPerson);

export type PersonType = 'customer' | 'supplier' | 'investor';

export type PersonForm = { name: string; phone: string; city: string; business: boolean; contactName: string; email: string; gst: string; address: string; pin: string; state: string; notes: string };
export const emptyPerson: PersonForm = { name: '', phone: '', city: '', business: false, contactName: '', email: '', gst: '', address: '', pin: '', state: '', notes: '' };

type FullRow = Row & { entity_type: string | null; contact_person_name: string | null; email: string | null; gstin: string | null; address: string | null; pincode: string | null; state: string | null; notes: string | null };

// GET /api/parties/{id}
export async function getPerson(id: string): Promise<PersonForm> {
  const { party } = await get<{ party: FullRow }>(`/parties/${id}`);
  return {
    name: party.name,
    phone: phoneOf(party.mobile),
    city: party.city ?? '',
    business: party.entity_type === 'business',
    contactName: party.contact_person_name ?? '',
    email: party.email ?? '',
    gst: party.gstin ?? '',
    address: party.address ?? '',
    pin: party.pincode ?? '',
    state: party.state ?? '',
    notes: party.notes ?? '',
  };
}

const toBody = (form: PersonForm) => ({
  name: form.name.trim(),
  mobile: form.phone || null,
  city: form.city.trim() || null,
  entity_type: form.business ? 'business' : 'person',
  contact_person_name: form.contactName.trim() || null,
  email: form.email.trim() || null,
  gstin: form.gst || null,
  address: form.address.trim() || null,
  pincode: form.pin || null,
  state: form.state || null,
  notes: form.notes.trim() || null,
});

// POST /api/parties. Gives the contact's id.
export const addPerson = async (type: PersonType, form: PersonForm) => (await post<{ party: Row }>('/parties', { ...toBody(form), is_customer: type === 'customer', is_supplier: type === 'supplier', is_investor: type === 'investor' })).party.id;

// PUT /api/parties/{id}, with what was changed. The API changes the same details on this customer's invoices and quotations.
export const savePerson = (id: string, before: PersonForm, now: PersonForm) => put<void>(`/parties/${id}`, changes(toBody(before), toBody(now)));

// DELETE /api/parties/{id}. The API says no when a project, bill or payment uses this name.
export const removePerson = (id: string) => remove(`/parties/${id}`);

// The ids this contact has in projects and invoices
export const getCustomerIds = async (contactId: string) => (await get<{ customers: Row[] }>('/customers')).customers.filter((one) => one.party_id === contactId).map((one) => one.id);

// A project needs the customer's billing record. It is made from the contact the first time.
// An old customer without a contact is its own billing record.
export async function getBillingId(contactId: string) {
  const [{ customers }, contacts] = await Promise.all([get<{ customers: Row[] }>('/customers'), getCustomers()]);
  const contact = contacts.find((one) => one.id === contactId);
  const ready = customers.find((one) => one.party_id === contactId || one.id === contactId) ?? customers.find((one) => !one.party_id && contact?.phone && phoneOf(one.mobile) === contact.phone);
  if (ready) return ready.id;
  const form = await getPerson(contactId);
  if (!form.phone) throw new ApiError(text.personForm.phoneFirst(form.name), 400);
  // With the address and GST number, for the invoices
  const { name, mobile, city, email, gstin, address, pincode, state } = toBody(form);
  return (await post<{ customer: Row }>('/customers', { name, mobile, city, email, gstin, address, pincode, state, party_id: contactId })).customer.id;
}
