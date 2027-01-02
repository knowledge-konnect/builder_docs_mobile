import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

let latest = '';
// The page that adds a name or a project says which one it was, and then goes back
export const tellAdded = (id: string) => {
  latest = id;
};

// For a name or a project that is added on its own page: the form chooses it when it opens again.
// A name that was saved already counts too, when the person chose it there. ids are the ones in the list.
export function useAdded(ids: string[]) {
  const [waiting, setWaiting] = useState(false);
  const [told, setTold] = useState('');
  useFocusEffect(useCallback(() => setTold(latest), []));
  const watch = () => {
    latest = '';
    setTold('');
    setWaiting(true);
  };
  return { added: waiting && told ? ids.find((id) => id === told) : undefined, watch, stop: () => setWaiting(false) };
}
