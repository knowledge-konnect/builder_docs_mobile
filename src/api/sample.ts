import { addDays, today } from '@/dates';

// Sample data, so the screens can be tried before they use the BuilderDocs API.
// It lives only while the app is open. Each file in src/api reads and changes it, and names the
// API address that will take its place. Delete this file when they all use the API.

const at = (daysAgo: number, hour: number, minute: number) => {
  const time = new Date();
  time.setDate(time.getDate() - daysAgo);
  time.setHours(hour, minute, 0, 0);
  return time.toISOString();
};

const stages = (names: string[], now: number) => names.map((name, i) => ({ name, state: i < now ? ('done' as const) : i === now ? ('now' as const) : ('next' as const) }));

const work = ['Foundation', 'Pillars', 'Slab work', 'Brick work', 'Plastering', 'Painting'];

export const sample = {
  company: 'Sri Sai Constructions',

  // No phone numbers: WhatsApp then asks whom to send to
  customers: [
    { id: 'c1', name: 'Ramesh Kumar', place: 'Gopalapatnam', phone: '' },
    { id: 'c2', name: 'Suresh Rao', place: 'Madhurawada', phone: '' },
    { id: 'c3', name: 'Anitha Devi', place: 'Pendurthi', phone: '' },
  ],
  suppliers: [
    { id: 's1', name: 'Balaji Cements', place: 'Cement', phone: '' },
    { id: 's2', name: 'Sri Ram Steels', place: 'Steel', phone: '' },
    { id: 's3', name: 'Kumar Electricals', place: 'Electrical', phone: '' },
  ],
  projects: [
    { id: 'p1', name: 'Lakshmi House', customerId: 'c1', percent: 45, stages: stages(work, 2), contract: 24_00_000, received: 14_50_000, spent: 11_80_000, toCollect: 3_50_000, dueOn: addDays(today(), -6) },
    { id: 'p2', name: 'Green Valley House', customerId: 'c2', percent: 70, stages: stages(work, 4), contract: 32_00_000, received: 21_00_000, spent: 18_40_000, toCollect: 4_20_000, dueOn: addDays(today(), 4) },
    { id: 'p3', name: 'Sai Villa', customerId: 'c3', percent: 15, stages: stages(work, 0), contract: 18_50_000, received: 2_80_000, spent: 1_95_000, toCollect: 70_000, dueOn: addDays(today(), 11) },
  ],
  bills: [
    { id: 'b1', supplierId: 's1', projectId: 'p1', toPay: 1_85_000, dueOn: today() as string | undefined },
    { id: 'b2', supplierId: 's2', projectId: 'p2', toPay: 90_000, dueOn: addDays(today(), 3) as string | undefined },
    { id: 'b3', supplierId: 's3', projectId: 'p2', toPay: 40_000, dueOn: addDays(today(), 14) as string | undefined },
  ],
  photos: [
    { id: 'u3', projectId: 'p2', stage: 'Plastering', note: '', by: 'Ravi', at: at(0, 9, 5), state: 'failed' as 'sent' | 'failed', uri: '' },
    { id: 'u2', projectId: 'p1', stage: 'Slab work', note: 'Slab shuttering finished', by: 'Ravi', at: at(0, 8, 20), state: 'sent' as 'sent' | 'failed', uri: '' },
    { id: 'u1', projectId: 'p2', stage: 'Plastering', note: 'Front wall done', by: 'Ravi', at: at(1, 16, 40), state: 'sent' as 'sent' | 'failed', uri: '' },
  ],
  quotations: [
    { id: 'q1', number: 'QT/2026/014', customer: 'Anitha Devi', amount: 18_50_000, status: 'accepted' as const },
    { id: 'q2', number: 'QT/2026/015', customer: 'Venkat Rao', amount: 27_00_000, status: 'sent' as const },
    { id: 'q3', number: 'QT/2026/016', customer: 'Padma Latha', amount: 9_75_000, status: 'draft' as const },
  ],
  receipts: [] as { id: string; amount: number; customerId: string; projectId: string; paidBy: string; date: string; left: number; extra: number }[],
};

let last = 0;
export const newId = () => `new${++last}`;

// A short wait, like a real answer
export const answer = <T>(value: T) => new Promise<T>((done) => setTimeout(() => done(value), 250));
