import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { me } from '@/api/account';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { when } from '@/format';
import { getSaved, save } from '@/saved';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';

// What is typed in a long form is kept on this phone until it is saved or left on purpose.
// So a call, the camera or an empty battery does not lose it.
type Kept<T> = { form: T; at: string; stamp?: string };
const month = 30 * 86_400_000;

// start is what the person goes on with. Without one, the form opens as always.
export type Draft<T> = { start?: T; name: string; stamp?: string };

type Props<T> = { name: string; stamp?: string; about: (form: T) => string; children: (draft: Draft<T>) => ReactNode };

// Asks once, when the form opens, if something was left unfinished. stamp is for an edit: what the server had when it
// was typed. If that changed since, the draft is old and would undo someone's work.
export function WithDraft<T>({ name: form, stamp, about, children }: Props<T>) {
  const [name] = useState(`draft ${me()?.email} ${form}`);
  const [first] = useState(stamp);
  const [kept] = useState(() => getSaved<Kept<T>>(name));
  const old = !!kept && (kept.stamp !== first || Date.now() - Date.parse(kept.at) > month);
  const [asking, setAsking] = useState(!!kept && !old);
  const [start, setStart] = useState<T>();
  useEffect(() => {
    if (!old) return;
    save(name, undefined);
    if (kept?.stamp !== first) showToast(text.draft.changed, true);
  }, [old, name, kept, first]);
  const go = () => {
    setStart(kept?.form);
    setAsking(false);
  };
  return (
    <>
      <Fragment key={start ? 'draft' : 'new'}>{children({ start, name, stamp: first })}</Fragment>
      <Sheet title={text.draft.title} open={asking} close={go}>
        {kept && (
          <View style={{ gap: space.m, paddingTop: space.s }}>
            <Text color={colors.muted}>{[about(kept.form), text.draft.typed(when(kept.at))].filter(Boolean).join(', ')}</Text>
            <Button title={text.draft.go} onPress={go} />
            <Button
              title={text.draft.fresh}
              kind="outline"
              onPress={() => {
                save(name, undefined);
                setAsking(false);
              }}
            />
          </View>
        )}
      </Sheet>
    </>
  );
}

// Keeps now while it is changed. The form calls clear when it is saved, and also when the person leaves it.
export function useKeepDraft<T>({ name, stamp }: Draft<T>, now: T, changed: boolean) {
  const [email] = useState(me()?.email);
  const latest = useRef({ now, changed });
  const kept = useRef(false); // by this form
  const ended = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const keep = useRef(() => {
    clearTimeout(timer.current);
    if (ended.current || me()?.email !== email) return; // also not after a log out
    if (latest.current.changed) save(name, { form: latest.current.now, at: new Date().toISOString(), stamp } satisfies Kept<T>);
    else if (kept.current) save(name, undefined);
    kept.current = latest.current.changed;
  });
  const typed = JSON.stringify(now);
  useEffect(() => {
    latest.current = { now: JSON.parse(typed), changed };
    clearTimeout(timer.current);
    timer.current = setTimeout(keep.current, 400);
  }, [typed, changed]);
  useEffect(() => {
    const write = keep.current;
    const leaving = AppState.addEventListener('change', (state) => state !== 'active' && write());
    return () => {
      leaving.remove();
      write();
    };
  }, []);
  // stay: the form is empty again, for the next one
  return (stay = false) => {
    clearTimeout(timer.current);
    ended.current = !stay;
    kept.current = false;
    save(name, undefined);
  };
}
