import { get, endSession, me, start } from '@/api/client';

export { addCompany, askNewPassword, changePassword, deleteAccount, getMe, me, register, resume, saveMe } from '@/api/client';

export const isOwner = () => me()?.role === 'owner';
export const isStaff = () => me()?.role === 'staff';
export const logIn = start;
export const logOut = endSession;

// GET /api/subscription. limit is the quotations of a month, and null without one.
export type Plan = { plan: 'free' | 'paid'; currentPeriodEnd: string | null; limit: number | null; used: number };
export const getPlan = () => get<Plan>('/subscription');
