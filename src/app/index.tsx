import { Redirect } from 'expo-router';
import { isStaff, me } from '@/api/account';

export default function Start() {
  return <Redirect href={!me() ? '/login' : isStaff() ? '/work' : '/home'} />;
}
