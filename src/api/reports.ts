import { get } from '@/api/client';
import { getToCollect, getToPay } from '@/api/money';
import { getProjects } from '@/api/projects';
import { today } from '@/dates';

export type Month = { month: string; received: number; spent: number };
type Monthly = { summary: { totalCollected: number; totalExpenses: number }; monthly: { month: string; collected: number; expenses: number }[] };

// This month and the five before it: 2026-08 to 2027-01
export function lastMonths(): string[] {
  const [year, month] = today().split('-').map(Number);
  return [5, 4, 3, 2, 1, 0].map((back) => {
    const at = new Date(Date.UTC(year, month - 1 - back, 1));
    return at.toISOString().slice(0, 7);
  });
}

// GET /api/reports/monthly for the totals, with the same lists as Home and Projects
export async function getReport() {
  const [{ summary, monthly }, projects, collect, pay] = await Promise.all([get<Monthly>('/reports/monthly'), getProjects(), getToCollect(), getToPay()]);
  const found = new Map(monthly.map((one) => [one.month, one]));
  const sum = (list: { amount: number }[]) => list.reduce((total, one) => total + one.amount, 0);
  return {
    received: summary.totalCollected,
    spent: summary.totalExpenses,
    toCollect: collect.total,
    toPay: sum(pay),
    months: lastMonths().map((month): Month => ({ month, received: found.get(month)?.collected ?? 0, spent: found.get(month)?.expenses ?? 0 })),
    projects,
  };
}
