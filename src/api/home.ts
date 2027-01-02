import { me } from '@/api/account';
import { getMissing } from '@/api/company';
import { getGuide } from '@/api/guide';
import { type Due, getToCollect, getToPay } from '@/api/money';
import { getPhotos } from '@/api/photos';
import { countWork, getProjects } from '@/api/projects';
import { daysUntil } from '@/dates';

export type Attention = Due & { kind: 'collect' | 'pay' };

const total = (list: Due[]) => list.reduce((sum, one) => sum + one.amount, 0);

// The same lists as Money and Projects, so the totals always match. Home also opens when the photos or the guide cannot load.
export async function getHome() {
  const [projects, collect, pay, photos, guide, missing] = await Promise.all([getProjects(), getToCollect(), getToPay(), getPhotos().catch(() => []), getGuide().catch(() => undefined), getMissing().catch(() => [])]);
  const attention: Attention[] = [...collect.map((one) => ({ ...one, kind: 'collect' as const })), ...pay.map((one) => ({ ...one, kind: 'pay' as const }))]
    .filter((one) => one.dueOn && daysUntil(one.dueOn) <= 0) // late or today
    .sort((a, b) => a.dueOn!.localeCompare(b.dueOn!));
  return {
    company: me()?.company ?? '',
    count: countWork(projects),
    projects: projects.filter((one) => one.status !== 'completed').slice(0, 2),
    collect: { amount: total(collect), people: new Set(collect.map((one) => one.name + one.phone)).size },
    pay: { amount: total(pay), bills: pay.length },
    attention: attention.slice(0, 3),
    photos: photos.slice(0, 2),
    guide,
    missing,
  };
}
