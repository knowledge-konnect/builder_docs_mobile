import { answer, sample } from '@/api/sample';

// place is where a customer lives, or what a supplier sells
export type Person = { id: string; name: string; place: string; phone: string };

// GET /api/customers
export const getCustomers = (): Promise<Person[]> => answer(sample.customers);

// GET /api/suppliers
export const getSuppliers = (): Promise<Person[]> => answer(sample.suppliers);
