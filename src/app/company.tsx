import { useRef, useState } from 'react';
import { View } from 'react-native';
import { addCompany } from '@/api/account';
import Settings from '@/app/settings';
import type { BusinessModel } from '@/businessModels';
import { Field, type FieldRef } from '@/components/Field';
import { Group } from '@/components/Group';
import { LogOut } from '@/components/LogOut';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { WorkChoices } from '@/components/WorkChoices';
import { text } from '@/en';
import { states } from '@/states';
import { box, colors } from '@/theme';
import { useSave } from '@/useSave';

const words = text.company;

// A new owner's company. Then the details for its PDFs, which can wait.
export default function NewCompany() {
  const phoneField = useRef<FieldRef>(null);
  const cityField = useRef<FieldRef>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [works, setWorks] = useState<BusinessModel[]>([]);
  const [tried, setTried] = useState(false);
  const [made, setMade] = useState(false);
  const saving = useSave();
  const phoneOk = /^[6-9]\d{9}$/.test(phone);

  function save() {
    setTried(true);
    if (!name.trim() || !phoneOk || !city.trim() || !state || !works.length) return;
    saving.run(
      () => addCompany({ name: name.trim(), phone, city: city.trim(), state, works }),
      () => setMade(true),
    );
  }

  if (made) return <Settings isNew />;
  return (
    <Screen header={<TopBar tab title={words.title} />} footer={<SaveFooter saving={saving} title={words.button} onPress={save} />}>
      <Text color={colors.muted}>{words.body}</Text>
      <Group>
        <Field label={words.name} next={phoneField} value={name} onChangeText={setName} placeholder={words.example} error={tried && !name.trim() ? words.needName : undefined} autoCapitalize="words" autoComplete="organization" />
        <Field ref={phoneField} label={words.phone} next={cityField} value={phone} onChangeText={(typed) => setPhone(typed.replace(/\D/g, '').slice(-10))} error={tried && !phoneOk ? words.needPhone : undefined} keyboardType="phone-pad" autoComplete="tel" />
        <Field ref={cityField} label={words.city} value={city} onChangeText={setCity} error={tried && !city.trim() ? words.needCity : undefined} autoCapitalize="words" />
        <Select label={words.state} placeholder={text.personForm.chooseState} options={states.map((one) => ({ value: one, title: one }))} value={state} onChange={setState} />
      </Group>
      {tried && !state && (
        <Text size="small" color={colors.red}>
          {words.needState}
        </Text>
      )}
      <Section title={words.work}>
        <Text size="small" color={colors.muted}>
          {words.workNote}
        </Text>
        <View style={[box, { overflow: 'hidden' }]}>
          <WorkChoices titles={words.works} notes={words.workNotes} value={works} onChange={setWorks} problem={tried && !works.length ? words.needWork : undefined} />
        </View>
      </Section>
      <LogOut />
    </Screen>
  );
}
