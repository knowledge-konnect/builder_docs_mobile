import { router } from 'expo-router';
import { isStaff, me } from '@/api/account';

// Clears the screens before, so Back does not return to them
export function openApp(screen: '/login' | '/company' | '/password' | '/home' | '/work') {
  if (router.canDismiss()) router.dismissAll();
  router.replace(screen);
}

// A new owner adds the company first, and staff whose password was made by the owner choose their own
export const openFirst = () => openApp(!me() ? '/company' : me()?.newPassword ? '/password' : isStaff() ? '/work' : '/home');
