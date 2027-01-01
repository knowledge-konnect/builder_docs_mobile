import { useRef, useState } from 'react';
import { addCompany } from '@/api/account';
import { Field, type FieldRef } from '@/components/Field';
import { LogOut } from '@/components/LogOut';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { openFirst } from '@/openApp';
import { colors } from '@/theme';
import { useSave } from '@/useSave';

const words = text.company;

// A new owner's company. The app opens after this.
export default function NewCompany() {
  const phoneField = useRef<FieldRef>(null);
  const cityField = useRef<FieldRef>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [tried, setTried] = useState(false);
  const saving = useSave();
  const phoneOk = /^[6-9]\d{9}$/.test(phone);

  function save() {
    setTried(true);
    if (!name.trim() || !phoneOk || !city.trim()) return;
    saving.run(() => addCompany(name.trim(), phone, city.trim()), openFirst);
  }

  return (
    <Screen header={<TopBar tab title={words.title} />} footer={<SaveFooter saving={saving} title={words.button} onPress={save} />}>
      <Text color={colors.muted}>{words.body}</Text>
      <Field label={words.name} next={phoneField} value={name} onChangeText={setName} placeholder={words.example} error={tried && !name.trim() ? words.needName : undefined} autoCapitalize="words" autoComplete="organization" />
      <Field ref={phoneField} label={words.phone} next={cityField} value={phone} onChangeText={(typed) => setPhone(typed.replace(/\D/g, '').slice(-10))} error={tried && !phoneOk ? words.needPhone : undefined} keyboardType="phone-pad" autoComplete="tel" />
      <Field ref={cityField} label={words.city} value={city} onChangeText={setCity} error={tried && !city.trim() ? words.needCity : undefined} autoCapitalize="words" onSubmitEditing={save} />
      <LogOut />
    </Screen>
  );
}
