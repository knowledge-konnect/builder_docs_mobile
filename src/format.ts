import { daysUntil } from '@/dates';
import { text } from '@/en';

export const rupees = (amount: number) => '₹' + amount.toLocaleString('en-IN');

const monthName = (day: string) => text.months[Number(day.slice(5, 7)) - 1];

// These take API days: 2027-01-05
export const monthYear = (day: string) => `${monthName(day)} ${day.slice(0, 4)}`;
export const fullDay = (day: string) => `${Number(day.slice(8))} ${monthName(day)} ${day.slice(0, 4)}`;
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
