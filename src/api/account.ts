import { endSession, me, start } from '@/api/client';

export { addCompany, askNewPassword, changePassword, deleteAccount, me, register, resume } from '@/api/client';

export const isOwner = () => me()?.role === 'owner';
export const isStaff = () => me()?.role === 'staff';
export const logIn = start;
export const logOut = endSession;
