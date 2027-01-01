import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { addPerson, type PersonType } from '@/api/people';
import { Field, type FieldRef } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { showToast } from '@/toast';
import { useSave } from '@/useSave';

const words = text.newPerson;

// A new customer or supplier. then opens the new project or quotation for this customer.
export default function NewPerson() {
  const { type = 'customer', then } = useLocalSearchParams<{ type?: PersonType; then?: 'project' | 'quotation' }>();
  const phoneField = useRef<FieldRef>(null);
  const placeField = useRef<FieldRef>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [place, setPlace] = useState('');
  const [tried, setTried] = useState(false);
  const saving = useSave();
  const phoneOk = /^[6-9]\d{9}$/.test(phone);

  function save() {
    setTried(true);
    if (!name.trim() || !phoneOk) return;
    saving.run(
      () => addPerson(type, { name: name.trim(), phone, place: place.trim() }),
      (id) => {
        showToast(text.saved);
        if (then) router.replace(then === 'project' ? `/new-project?customer=${id}` : `/new-quotation?customer=${id}`);
        else router.back();
      },
    );
  }

  return (
    <Screen header={<TopBar title={words[type]} />} footer={<SaveFooter saving={saving} title={words.save} onPress={save} />}>
      <LeaveGuard when={(name !== '' || phone !== '') && !saving.busy} />
      <Field label={words.name} next={phoneField} value={name} onChangeText={setName} error={tried && !name.trim() ? words.needName : undefined} autoCapitalize="words" />
      <Field ref={phoneField} label={words.phone} next={placeField} value={phone} onChangeText={(typed) => setPhone(typed.replace(/\D/g, '').slice(-10))} error={tried && !phoneOk ? words.needPhone : undefined} keyboardType="phone-pad" />
      <Field ref={placeField} label={words.place} value={place} onChangeText={setPlace} autoCapitalize="words" onSubmitEditing={save} />
    </Screen>
  );
}
