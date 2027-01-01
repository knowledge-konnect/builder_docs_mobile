import { router } from 'expo-router';
import { isStaff, me } from '@/api/account';

// Clears the screens before, so Back does not return to them
export function openApp(screen: '/login' | '/password' | '/home' | '/work') {
  if (router.canDismiss()) router.dismissAll();
  router.replace(screen);
}

// Staff whose password was made by the owner choose their own first
export const openFirst = () => openApp(me()?.newPassword ? '/password' : isStaff() ? '/work' : '/home');
