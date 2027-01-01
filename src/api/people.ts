import { get } from '@/api/client';

export type Person = { id: string; name: string; place: string; phone: string };

type Row = { id: string; name: string; mobile: string | null; city: string | null };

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
