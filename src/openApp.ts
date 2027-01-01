import { router } from 'expo-router';
import { isStaff } from '@/api/account';

// Clears the screens before, so Back does not return to them
export function openApp(screen: '/login' | '/home' | '/work') {
  if (router.canDismiss()) router.dismissAll();
  router.replace(screen);
}

export const openFirst = () => openApp(isStaff() ? '/work' : '/home');
