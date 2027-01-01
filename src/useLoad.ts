import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { me } from '@/api/client';
import { text } from '@/en';
import { getSaved, save } from '@/saved';
import { showToast } from '@/toast';

type Loaded<T> = { data: T; at: string };

// Loads data each time the screen opens, so totals are fresh after a payment.
// Pass a function from src/api, or one kept with useCallback.
// With a name, the last answer is kept on the phone and shown at once the next time; oldFrom says
// when it was loaded, until the new answer is here.
export function useLoad<T>(get: () => Promise<T>, name?: string) {
  const [loaded, setLoaded] = useState(() => (name ? getSaved<Loaded<T>>(name) : undefined));
  const [fresh, setFresh] = useState(false);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const last = useRef(0); // only the last request counts
  const shown = useRef(!!loaded);

  const load = useCallback(() => {
    const mine = ++last.current;
    setFailed(false);
    return get().then(
      (data) => {
        if (mine !== last.current) return;
        shown.current = true;
        const answer = { data, at: new Date().toISOString() };
        setLoaded(answer);
        setFresh(true);
        if (name && me()) save(name, answer);
      },
      () => {
        if (mine !== last.current) return;
        // Something is on the screen already, so keep it
        if (shown.current) showToast(text.notRefreshed);
        else setFailed(true);
      },
    );
  }, [get, name]);

  useFocusEffect(useCallback(() => void load(), [load]));

  const onRefresh = () => {
    setRefreshing(true);
    load().finally(() => setRefreshing(false));
  };
  return { data: loaded?.data, oldFrom: fresh ? undefined : loaded?.at, failed, load, pull: { refreshing, onRefresh } };
}
