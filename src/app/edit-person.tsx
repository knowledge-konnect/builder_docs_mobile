import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { getPerson, type PersonDetails, removePerson, savePerson } from '@/api/people';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.newPerson;
type Name = 'name' | 'phone' | 'place' | 'email' | 'address' | 'gst';

export default function EditPerson() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: person, failed, load } = useLoad(useCallback(() => getPerson(id), [id]));
  if (!person || failed) return <Loading failed={failed} retry={load} title={words.edit} />;
  return <Form person={person} />;
}

// The same rules as the website
const rules: { [name in Name]?: [(value: string) => boolean, string] } = {
  name: [(value) => value !== '', words.needName],
  phone: [(value) => /^[6-9]\d{9}$/.test(value), words.needPhone],
  email: [(value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), words.wrongEmail],
  gst: [(value) => !value || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[\dA-Z]$/.test(value), words.wrongGst],
};

function Form({ person }: { person: PersonDetails }) {
  const [before] = useState(person);
  const [now, setNow] = useState(person);
  const [tried, setTried] = useState(false);
  const [asking, setAsking] = useState(false);
  const saving = useSave();
  const removing = useSave();
  const names: Name[] = ['name', 'phone', 'place', 'email', 'address', 'gst'];
  // What was saved on the website and not changed here is not checked again
  const wrong = (name: Name) => (now[name] !== before[name] && rules[name] && !rules[name][0](now[name].trim()) ? rules[name][1] : undefined);

  const field = (name: Name, clean = (typed: string) => typed) => ({ label: words[name], value: now[name], onChangeText: (typed: string) => setNow((old) => ({ ...old, [name]: clean(typed) })), error: tried ? wrong(name) : undefined });
  const save = () => {
    setTried(true);
    if (names.some(wrong)) return;
    saving.run(
      () => savePerson({ ...now, ...Object.fromEntries(names.map((name) => [name, now[name].trim()])) }),
      () => {
        showToast(text.saved);
        router.back();
      },
    );
  };
  const remove = () =>
    removing.run(
      () => removePerson(person.id),
      () => {
        showToast(words.removed);
        router.dismiss(2); // this page and the person's page
      },
    );

  return (
    <Screen header={<TopBar title={words.edit} note={before.name} />} footer={<SaveFooter saving={saving} title={words.save} onPress={save} />}>
      <LeaveGuard when={names.some((name) => now[name] !== before[name]) && !saving.busy && !removing.busy} />
      <Field {...field('name')} autoCapitalize="words" />
      <Field {...field('phone', (typed) => typed.replace(/\D/g, '').slice(-10))} keyboardType="phone-pad" />
      <Field {...field('place')} autoCapitalize="words" />
      <Field {...field('address')} autoCapitalize="words" />
      <Field {...field('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <Field {...field('gst', (typed) => typed.replace(/\s/g, '').toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={15} />
      <Button title={words.remove} kind="danger" onPress={() => setAsking(true)} />
      <Sheet title={words.removeTitle(before.name)} open={asking} close={() => setAsking(false)}>
        <View style={{ gap: space.l, paddingVertical: space.m }}>
          <Text color={colors.muted}>{words.removeNote}</Text>
          {removing.problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite">
              {removing.problem}
            </Text>
          )}
          <Button title={words.remove} kind="danger" busy={removing.busy} onPress={remove} />
        </View>
      </Sheet>
    </Screen>
  );
}
