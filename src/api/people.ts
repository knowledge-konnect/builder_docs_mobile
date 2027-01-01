import { get, post } from '@/api/client';

export type Person = { id: string; name: string; place: string; phone: string };

type Row = { id: string; name: string; mobile: string | null; city: string | null; party_id?: string | null };

// 10 digits, from any way it was typed: +91 90000 00001
export const phoneOf = (mobile?: string | null) => (mobile ?? '').replace(/\D/g, '').slice(-10);

const toPerson = ({ id, name, mobile, city }: Row): Person => ({ id, name, place: city ?? '', phone: phoneOf(mobile) });
const byName = (a: Person, b: Person) => a.name.localeCompare(b.name);

// GET /api/parties: the contacts of the website's Customers and Suppliers pages
const getContacts = async (type: 'customer' | 'supplier') => (await get<{ parties: Row[] }>(`/parties?type=${type}&activeOnly=true`)).parties.map(toPerson).sort(byName);

export const getCustomers = () => getContacts('customer');
export const getSuppliers = () => getContacts('supplier');

// GET /api/customers: the customers of projects, invoices and receipts
export const getPayingCustomers = async () => (await get<{ customers: Row[] }>('/customers')).customers.map(toPerson);

export type PersonType = 'customer' | 'supplier';

// POST /api/parties. Gives the contact's id.
export const addPerson = async (type: PersonType, { name, phone, place }: { name: string; phone: string; place: string }) =>
  (await post<{ party: Row }>('/parties', { name, mobile: phone, city: place || null, is_customer: type === 'customer', is_supplier: type === 'supplier' })).party.id;

// A project needs the customer's billing record. It is made from the contact the first time.
export async function getBillingId(contactId: string) {
  const [{ customers }, contacts] = await Promise.all([get<{ customers: Row[] }>('/customers'), getCustomers()]);
  const contact = contacts.find((one) => one.id === contactId);
  const ready = customers.find((one) => one.party_id === contactId) ?? customers.find((one) => !one.party_id && contact?.phone && phoneOf(one.mobile) === contact.phone);
  if (ready) return ready.id;
  return (await post<{ customer: Row }>('/customers', { name: contact?.name, mobile: contact?.phone || null, city: contact?.place || null, party_id: contactId })).customer.id;
}
