const two = (value: number) => String(value).padStart(2, '0');
const toText = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

// Days are text like 2027-01-05, in the phone's own time zone
export const today = () => toText(new Date());

// The phone's day of a moment in time: an invitation ends at 2027-01-08T20:00:00Z
export const dayOf = (time: string) => toText(new Date(time));

export const daysUntil = (day: string) => Math.round((Date.parse(day) - Date.parse(today())) / 86_400_000);

export function addDays(day: string, days: number, months = 0) {
  const [year, month, date] = day.split('-').map(Number);
  return toText(new Date(year, month - 1 + months, date + days));
}
