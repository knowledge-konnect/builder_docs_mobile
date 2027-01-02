import { useState } from 'react';
import { ApiError, problemOf } from '@/api/client';
import { text } from '@/en';

export type Saving = { busy: boolean; problem: string };

// Runs one save at a time and keeps the message to show when it fails: what did not work, and if the internet or the server is the reason
export function useSave() {
  const [saving, setSaving] = useState<Saving>({ busy: false, problem: '' });

  async function run<T>(work: () => Promise<T>, after: (result: T) => void, problem = text.saveFailed) {
    if (saving.busy) return;
    setSaving({ busy: true, problem: '' });
    try {
      after(await work());
    } catch (error) {
      // The API's own words say best what is wrong
      setSaving({ busy: false, problem: (error instanceof ApiError && error.message) || `${problem} ${text.problem[problemOf(error)]}` });
    }
  }

  // For a save that stays on the same screen
  const stop = () => setSaving({ busy: false, problem: '' });

  return { ...saving, run, stop };
}
