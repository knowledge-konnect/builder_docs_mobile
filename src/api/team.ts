import { getCompany } from '@/api/company';
import { get, post, put } from '@/api/client';
import type { Role } from '@/api/client';

export type Member = { userId: string; name: string; email: string; role: Role; active: boolean };

// GET /api/company/{id}/users
export async function getTeam(): Promise<Member[]> {
  const { id } = await getCompany();
  const { members } = await get<{ members: { userId: string; fullName: string | null; email: string; role: Role; isActive: boolean }[] }>(`/company/${id}/users`);
  return members.map((one) => ({ userId: one.userId, name: one.fullName || one.email, email: one.email, role: one.role, active: one.isActive }));
}

const path = async (rest = '') => `/company/${(await getCompany()).id}/users${rest}`;

// They choose their own password at the first login
export const addMember = async (person: { fullName: string; email: string; password: string; role: 'admin' | 'staff' }) => post<void>(await path(), person);
export const setRole = async (userId: string, role: 'admin' | 'staff') => put<void>(await path(`/${userId}`), { role });
export const setPassword = async (userId: string, password: string) => post<void>(await path(`/${userId}/password`), { password });
export const setActive = async (userId: string, isActive: boolean) => put<void>(await path(`/${userId}`), { isActive });
