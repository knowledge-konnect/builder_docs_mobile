import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { text } from '@/en';
import { showToast } from '@/toast';

// Loads data each time the screen opens, so totals are fresh after a payment.
// Pass a function from src/api, or one kept with useCallback.
export function useLoad<T>(get: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const last = useRef(0); // only the last request counts
  const shown = useRef(false);

  const load = useCallback(() => {
    const mine = ++last.current;
    setFailed(false);
    return get().then(
      (answer) => {
        if (mine !== last.current) return;
        shown.current = true;
        setData(answer);
      },
      () => {
        if (mine !== last.current) return;
        // Something is on the screen already, so keep it
        if (shown.current) showToast(text.notRefreshed);
        else setFailed(true);
      },
    );
  }, [get]);

  useFocusEffect(useCallback(() => void load(), [load]));

  const onRefresh = () => {
    setRefreshing(true);
    load().finally(() => setRefreshing(false));
  };
  return { data, failed, load, pull: { refreshing, onRefresh } };
}
