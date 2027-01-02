import { get } from '@/api/client';
import { today } from '@/dates';
import type { ReportId } from '@/reportList';

export type Month = { month: string; received: number; spent: number };
type Monthly = { monthly: { month: string; collected: number; expenses: number }[] };

// This month and the five before it: 2026-08 to 2027-01
export function lastMonths(): string[] {
  const [year, month] = today().split('-').map(Number);
  return [5, 4, 3, 2, 1, 0].map((back) => {
    const at = new Date(Date.UTC(year, month - 1 - back, 1));
    return at.toISOString().slice(0, 7);
  });
}

// GET /api/reports/monthly
export async function getMonths(): Promise<Month[]> {
  const { monthly } = await get<Monthly>('/reports/monthly');
  const found = new Map(monthly.map((one) => [one.month, one]));
  return lastMonths().map((month) => ({ month, received: found.get(month)?.collected ?? 0, spent: found.get(month)?.expenses ?? 0 }));
}

// A report as the server gives it. This app only draws it, so its numbers are the website's and the PDF's.
export type Cell = string | number | null;
export type Column = { name: string; kind: 'text' | 'date' | 'money' | 'number' | 'percent'; phone?: 'title' | 'note' | 'main' };
export type ReportRow = { cells: Cell[]; to?: { kind: 'project' | 'invoice' | 'expense' | 'receipt' | 'customer' | 'supplier' | 'office' | 'booking'; id: string }; late?: boolean };
export type Report = {
  id: ReportId;
  title: string;
  scope: string;
  from: string | null;
  to: string | null;
  figures: { name: string; value: number; kind?: 'money' | 'percent'; tone?: 'good' | 'late' }[];
  tables: { title: string; columns: Column[]; rows: ReportRow[]; total?: Cell[]; empty: string }[];
  notes: string[];
};
export type ReportAsk = { id: ReportId; from?: string; to?: string; projectId?: string; person?: string; contact?: string };

// GET /api/reports/view/{id}. With format it is the PDF or the Excel file.
export const reportPath = ({ id, ...ask }: ReportAsk, format?: 'pdf' | 'xlsx') => {
  const query = Object.entries({ ...ask, format }).filter(([, value]) => value).map(([name, value]) => `${name}=${value}`).join('&');
  return `/reports/view/${id}${query && `?${query}`}`;
};
export const getReport = async (ask: ReportAsk) => (await get<{ report: Report }>(reportPath(ask))).report;
