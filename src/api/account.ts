import { endSession, me, start } from '@/api/client';

export { changePassword, me, resume } from '@/api/client';

export const isStaff = () => me()?.role === 'staff';
export const logIn = start;
export const logOut = endSession;
