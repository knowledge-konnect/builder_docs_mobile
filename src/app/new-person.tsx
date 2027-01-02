import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { addPerson, addRole, emptyPerson, findSaved, getPerson, type NewType, type PersonForm, type Saved, savePerson } from '@/api/people';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { UsersThreeIcon } from '@/icons';
import { canPickContact, pickContact } from '@/pickContact';
import { states } from '@/states';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { tellAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.personForm;
type Params = { type?: NewType; then?: 'quotation'; edit?: string; name?: string };
type Name = Exclude<keyof PersonForm, 'business'>;

// A new customer, supplier, investor or landowner, or with edit the one with that id. name is what was typed in a form that waits for this one.
// then opens the new quotation for this customer.
export default function NewPerson() {
  const { type = 'customer', then, edit, name } = useLocalSearchParams<Params>();
  return edit ? <Edit id={edit} type={type} /> : <Form first={emptyPerson} typed={name} type={type} then={then} many={name === undefined && !then} />;
}

function Edit({ id, type }: { id: string; type: NewType }) {
  const { data, failed, load } = useLoad(useCallback(() => getPerson(id), [id]));
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.edit} />;
  return <Form first={data} id={id} type={type} />;
}

// The same rules as the website
const rules: { [name in Name]?: [(value: string) => boolean, string] } = {
  name: [(value) => value !== '', words.needName],
  phone: [(value) => !value || /^[6-9]\d{9}$/.test(value), words.wrongPhone],
  email: [(value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), words.wrongEmail],
  gst: [(value) => !value || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[\dA-Z]$/.test(value), words.wrongGst],
  pin: [(value) => !value || /^\d{6}$/.test(value), words.wrongPin],
};

function Form({ first, typed = '', id, type = 'customer', then, many = false }: { many?: boolean; first: PersonForm; typed?: string; id?: string; type?: NewType; then?: Params['then'] }) {
  const [before] = useState(first);
  // What was typed in a search is a number or a name
  const [now, setNow] = useState(() => (/^[\d\s+]{5,}$/.test(typed) ? { ...first, phone: typed.replace(/\D/g, '').slice(-10) } : typed ? { ...first, name: typed } : first));
  const [found, setFound] = useState<Saved>(); // someone with this name or number
  const [tried, setTried] = useState(false);
  const nameField = useRef<FieldRef>(null);
  const phoneField = useRef<FieldRef>(null);
  const cityField = useRef<FieldRef>(null);
  const saving = useSave();
  // What was saved on the website and not changed here is not checked again
  const wrong = (name: Name) => {
    if (id && now[name] === before[name]) return;
    if (name === 'phone' && type === 'customer' && !now.phone) return words.wrongPhone; // a project and a bill need it
    return rules[name] && !rules[name][0](now[name].trim()) ? rules[name][1] : undefined;
  };
  const shownWrong = (...names: Name[]) => tried && names.some((name) => !!wrong(name));

  const set = (change: Partial<PersonForm>) => setNow((old) => ({ ...old, ...change }));
  const field = (name: Name, clean = (typed: string) => typed) => ({ label: words[name], value: now[name], onChangeText: (typed: string) => set({ [name]: clean(typed) }), error: tried ? wrong(name) : undefined });
  const shows = (...values: string[]) => values.filter(Boolean).join(', ');

  const again = useRef(false); // stay on this page for the next name
  const done = (saved: string) => {
    showToast(again.current ? text.savedNext : text.saved);
    setFound(undefined);
    if (again.current) {
      saving.stop();
      setTried(false);
      setNow(emptyPerson);
      nameField.current?.focus();
      return;
    }
    tellAdded(saved);
    if (then) router.replace(`/new-quotation?customer=${saved}`);
    else router.back();
  };
  const save = (another = false) => {
    again.current = another;
    setTried(true);
    if ((Object.keys(rules) as Name[]).some(wrong)) return;
    if (id) return saving.run(() => savePerson(id, before, now), () => done(id));
    saving.run(
      async () => {
        const same = await findSaved(now);
        return same ? { same } : { id: await addPerson(type, now) };
      },
      (result) => {
        if (result.id) return done(result.id);
        saving.stop();
        setFound(result.same);
      },
    );
  };
  const pick = async () => {
    const one = await pickContact();
    if (one) set({ name: one.name || now.name, phone: one.phone || now.phone });
  };

  return (
    <Screen header={<TopBar title={id ? words.edit : words[type]} note={id ? before.name : undefined} />} footer={<SaveFooter saving={saving} title={words.save} onPress={() => save()} another={many ? () => save(true) : undefined} />}>
      <LeaveGuard when={JSON.stringify(now) !== JSON.stringify(before) && !saving.busy} />
      {!id && canPickContact && <Button title={words.pick} kind="outline" icon={UsersThreeIcon} onPress={pick} />}
      <Group>
        <Field {...field('name')} ref={nameField} next={phoneField} autoCapitalize="words" />
        <Field {...field('phone', (typed) => typed.replace(/\D/g, '').slice(-10))} ref={phoneField} next={cityField} keyboardType="phone-pad" />
        <Field {...field('city')} ref={cityField} autoCapitalize="words" onSubmitEditing={() => save()} />
      </Group>
      <Section title={text.moreDetails}>
        <Group>
          <Fold title={words.addressTitle} shows={shows(now.address, now.pin, now.state)} wrong={shownWrong('pin')}>
            <Field {...field('address')} autoCapitalize="words" />
            <Field {...field('pin', (typed) => typed.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" />
            <Select label={words.state} placeholder={words.chooseState} options={[...states, ...(now.state && !states.includes(now.state) ? [now.state] : [])].map((name) => ({ value: name, title: name }))} value={now.state} onChange={(state) => set({ state })} />
          </Fold>
          <Fold title={words.emailTitle} shows={shows(now.email, now.gst)} wrong={shownWrong('email', 'gst')}>
            <Field {...field('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <Field {...field('gst', (typed) => typed.replace(/\s/g, '').toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={15} />
          </Fold>
          <Fold title={words.business} shows={shows(words.isBusiness[now.business ? 'business' : 'person'], now.contactName)}>
            <Choices options={(['person', 'business'] as const).map((value) => ({ value, title: words.isBusiness[value] }))} value={now.business ? 'business' : 'person'} onChange={(value) => set({ business: value === 'business' })} />
            {now.business && <Field {...field('contactName')} autoCapitalize="words" />}
          </Fold>
          <Fold title={words.notes} shows={now.notes}>
            <Field {...field('notes')} multiline />
          </Fold>
        </Group>
      </Section>
      <Sheet title={words.found} open={!!found} close={() => setFound(undefined)}>
        {found && (
          <View style={{ gap: space.m, paddingVertical: space.m }}>
            <Text>{found.by === 'name' ? words.savedName(found.name, found.phone) : words.savedPhone(found.name)}</Text>
            {saving.problem !== '' && (
              <Text color={colors.red} accessibilityLiveRegion="polite">
                {saving.problem}
              </Text>
            )}
            <Button title={words.use(found.name)} busy={saving.busy} onPress={() => saving.run(() => addRole(found, type, now.phone), done)} />
            {found.by === 'phone' && <Button title={words.addToo(now.name.trim())} kind="outline" disabled={saving.busy} onPress={() => saving.run(() => addPerson(type, now), done)} />}
          </View>
        )}
      </Sheet>
    </Screen>
  );
}
