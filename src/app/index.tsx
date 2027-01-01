import { useCallback } from 'react';
import { resume } from '@/api/account';
import { Opening } from '@/components/Opening';
import { openApp, openFirst } from '@/openApp';

export default function Start() {
  return <Opening onDone={useCallback(() => void resume().then((session) => (session ? openFirst() : openApp('/login'))), [])} />;
}
