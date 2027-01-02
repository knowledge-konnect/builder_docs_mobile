import { daysUntil } from '@/dates';
import { text } from '@/en';

// With paise only when there are any: ₹1,18,000 or ₹1,18,000.60
export function rupees(amount: number) {
  const rounded = Math.round(amount * 100) / 100;
  return '₹' + rounded.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2, maximumFractionDigits: 2 });
}

// For a big total in a small box: without paise. The page behind it has the exact amount.
export const wholeRupees = (amount: number) => rupees(amount >= 1000 ? Math.round(amount) : amount);

// ₹50 K, ₹2 L or ₹1 Cr, for a chart
export function shortRupees(amount: number) {
  const size = amount >= 1e7 ? ([1e7, ' Cr'] as const) : amount >= 1e5 ? ([1e5, ' L'] as const) : amount >= 1000 ? ([1000, ' K'] as const) : ([1, ''] as const);
  return `₹${Math.round((amount / size[0]) * 10) / 10}${size[1]}`;
}

const monthName = (day: string) => text.months[Number(day.slice(5, 7)) - 1];

// These take API days: 2027-01-05
export const monthYear = (day: string) => `${monthName(day)} ${day.slice(0, 4)}`;
export const fullDay = (day: string) => `${Number(day.slice(8))} ${monthName(day)} ${day.slice(0, 4)}`;
export const dayWithYear = (day: string) => `${shortDay(day)} ${day.slice(0, 4)}`;
export const shortDay = (day: string) => `${Number(day.slice(8))} ${monthName(day).slice(0, 3)}`;

// 10:20 AM today, or 5 Jan
export function when(time: string) {
  const at = new Date(time);
  if (at.toDateString() !== new Date().toDateString()) return `${at.getDate()} ${text.months[at.getMonth()].slice(0, 3)}`;
  return `${at.getHours() % 12 || 12}:${String(at.getMinutes()).padStart(2, '0')} ${at.getHours() < 12 ? 'AM' : 'PM'}`;
}

// How a due day reads, and its colour
export function dueWords(day?: string): { words: string; tone: 'late' | 'soon' | 'plain' } {
  if (!day) return { words: text.due.none, tone: 'plain' };
  const days = daysUntil(day);
  if (days < 0) return { words: text.due.late(-days), tone: 'late' };
  if (days === 0) return { words: text.due.today, tone: 'soon' };
  return { words: text.due.on(shortDay(day)), tone: days <= 7 ? 'soon' : 'plain' };
}
