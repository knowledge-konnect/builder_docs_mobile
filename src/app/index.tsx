import { useCallback } from 'react';
import { me } from '@/api/account';
import { Opening } from '@/components/Opening';
import { openApp, openFirst } from '@/openApp';

export default function Start() {
  return <Opening onDone={useCallback(() => (me() ? openFirst() : openApp('/login')), [])} />;
}
