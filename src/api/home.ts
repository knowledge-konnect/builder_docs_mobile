import { me } from '@/api/account';
import { get } from '@/api/client';
import { getMissing } from '@/api/company';
import { getGuide } from '@/api/guide';
import { type Due, getToCollect, getToPay } from '@/api/money';
import { getPhotos } from '@/api/photos';
import { countWork, dashboardPath, getProjects } from '@/api/projects';
import { lastMonths, type Month } from '@/api/reports';
import { daysUntil } from '@/dates';

export type Attention = Due & { kind: 'collect' | 'pay' };
type Late = { amount: number; count: number };
export type Coming = { kind: 'customer_invoice' | 'supplier_bill' | 'flat_instalment' | 'stage_end' | 'po_delivery'; date: string; title: string; subtitle: string | null; amount: number | null; projectId: string | null };
export type FlatSales = { bookings: number; agreementValue: number; paid: number; balanceDue: number };
type Dashboard = {
  dashboard: { customerOverdue: Late; supplierOverdue: Late };
  monthly: { month: string; collected: number; expenses: number }[];
  upcoming: Coming[];
  flatSales: FlatSales | null; // only for a company that builds flats to sell
};

const total = (list: Due[]) => list.reduce((sum, one) => sum + one.amount, 0);

// The website's dashboard, with the same lists as Money and Projects, so the totals always match.
// Home also opens when the photos or the guide cannot load.
export async function getHome() {
  const [{ dashboard, monthly, upcoming, flatSales }, projects, collect, pay, photos, guide, missing] = await Promise.all([get<Dashboard>(dashboardPath), getProjects(), getToCollect(), getToPay(), getPhotos().catch(() => []), getGuide().catch(() => undefined), getMissing().catch(() => [])]);
  const attention: Attention[] = [...collect.list.map((one) => ({ ...one, kind: 'collect' as const })), ...pay.map((one) => ({ ...one, kind: 'pay' as const }))]
    .filter((one) => one.dueOn && daysUntil(one.dueOn) <= 0) // late or today
    .sort((a, b) => a.dueOn!.localeCompare(b.dueOn!));
  const found = new Map(monthly.map((one) => [one.month, one]));
  return {
    company: me()?.company ?? '',
    count: countWork(projects),
    months: lastMonths().map((month): Month => ({ month, received: found.get(month)?.collected ?? 0, spent: found.get(month)?.expenses ?? 0 })),
    projects: projects.filter((one) => one.status !== 'completed').slice(0, 3),
    collect: { amount: collect.total, late: dashboard.customerOverdue.amount },
    pay: { amount: total(pay), late: dashboard.supplierOverdue.amount },
    attention: attention.slice(0, 3),
    coming: upcoming.filter((one) => daysUntil(one.date) > 0).slice(0, 4), // today's are in attention
    flatSales,
    photos: photos.slice(0, 2),
    guide,
    missing,
  };
}
