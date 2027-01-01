import { endSession, me, start } from '@/api/client';

export { addCompany, changePassword, me, register, resume } from '@/api/client';

export const isStaff = () => me()?.role === 'staff';
export const logIn = start;
export const logOut = endSession;
