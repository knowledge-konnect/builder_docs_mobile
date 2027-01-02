import { get } from '@/api/client';
import type { BookingState } from '@/api/flats';

export type Entry = { type: 'invoice' | 'receipt'; id: string; date: string; reference: string; debit: number; credit: number; balance: number; voided: boolean };
export type Statement = { customer: { name: string; mobile: string | null }; summary: { openingBalance: number; totalInvoiced: number; totalPayments: number; closingBalance: number }; entries: Entry[]; bookings: { id: string; project: string; unit: string | null; status: BookingState; agreementValue: number }[] };

// GET /api/customer-statement: every invoice and payment of one contact, oldest first. Empty days mean from the start, or until now.
export const getStatement = async (contactId: string, from: string, to: string) => (await get<{ statement: Statement }>(`/customer-statement?partyId=${contactId}${from && `&from=${from}`}${to && `&to=${to}`}`)).statement;
