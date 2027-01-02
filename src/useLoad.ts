import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { forgetRecent, lastChange, me, type Problem, problemOf } from '@/api/client';
import { text } from '@/en';
import { getSaved, save } from '@/saved';
import { showToast } from '@/toast';

type Loaded<T> = { data: T; at: string };

const newEnough = 30_000;
const partly = new Date(0).toISOString();

// Loads data each time the screen opens, so totals are fresh after a payment. Going back to a screen
// loaded less than 30 seconds ago, with nothing saved since, asks the server nothing.
// Pass a function from src/api, or one kept with useCallback.
// With a name, the last answer shows at once the next time, and a thin line shows while the new one loads.
// first gives a part of the data that another screen has already, to show until the answer comes.
// It is kept on the phone, or with keep: false until the app closes. A form has no name: it needs today's amounts.
export function useLoad<T>(get: () => Promise<T>, name?: string, keep = true, first?: () => T | undefined) {
  const [loaded, setLoaded] = useState(() => {
    const saved = name ? getSaved<Loaded<T>>(name) : undefined;
    const part = saved ? undefined : first?.();
    return saved ?? (part && { data: part, at: partly });
  });
  const [fresh, setFresh] = useState(false);
  const [failed, setFailed] = useState<Problem | false>(false);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const last = useRef(0); // only the last request counts
  const shown = useRef(loaded);

  const load = useCallback(() => {
    const mine = ++last.current;
    const started = new Date().toISOString();
    setFailed(false);
    setUpdating(true);
    return get()
      .then(
        (data) => {
          if (mine !== last.current) return;
          const answer = { data, at: started };
          shown.current = answer;
          setLoaded(answer);
          setFresh(true);
          if (name && me()) save(name, answer, keep);
        },
        (error) => {
          if (mine !== last.current) return;
          // Something is on the screen already, so keep it
          if (shown.current && shown.current.at !== partly) showToast(`${text.notRefreshed} ${text.problem[problemOf(error)]}`, true);
          else setFailed(problemOf(error));
        },
      )
      .finally(() => {
        if (mine === last.current) setUpdating(false);
      });
  }, [get, name, keep]);

  useFocusEffect(
    useCallback(() => {
      const at = shown.current ? Date.parse(shown.current.at) : 0;
      if (at > lastChange() && Date.now() - at < newEnough) return setFresh(true);
      void load();
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    forgetRecent();
    load().finally(() => setRefreshing(false));
  };
  return { data: loaded?.data, partial: loaded?.at === partly, oldFrom: fresh ? undefined : loaded?.at, failed, load, pull: { refreshing, onRefresh, updating: updating && !!loaded && !refreshing } };
}
