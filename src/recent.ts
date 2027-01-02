import { getSaved, save } from '@/saved';

// The names chosen last on this phone, newest first. list is what they are for, like supplier.
export const recentOf = (list: string) => getSaved<string[]>(`recent ${list}`) ?? [];
export const keepRecent = (list: string, id: string) => save(`recent ${list}`, [id, ...recentOf(list).filter((one) => one !== id)].slice(0, 5));

// The unit and rate that an item had the last time. What is bought and what is sold have different rates.
export type Item = { name: string; unit: string; rate: number };
export type ItemList = 'bought' | 'sold';
const itemsOf = (list: ItemList) => getSaved<Item[]>(`items ${list}`) ?? [];
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const keepItem = (list: ItemList, { name, unit, rate }: Item) => save(`items ${list}`, [{ name, unit, rate }, ...itemsOf(list).filter((one) => !sameName(one.name, name))].slice(0, 200));

// What fits the typed name. Nothing typed gives the last ones.
export const findItems = (list: ItemList, typed: string) => itemsOf(list).filter((one) => one.name.toLowerCase().includes(typed.trim().toLowerCase())).slice(0, 3);
