import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { changePassword, me } from '@/api/account';
import { Field, type FieldRef } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { openFirst } from '@/openApp';
import { showToast } from '@/toast';
import { useSave } from '@/useSave';

const words = text.newPassword;

// Opens from My profile, and by itself when the owner made the password
export default function ChangePassword() {
  const [first] = useState(() => !!me()?.newPassword);
  const nextField = useRef<FieldRef>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [tried, setTried] = useState(false);
  const saving = useSave();

  function save() {
    setTried(true);
    if (!current || next.length < 8) return;
    saving.run(
      () => changePassword(current, next),
      () => {
        showToast(text.saved);
        if (first) openFirst();
        else router.back();
      },
    );
  }

  return (
    <Screen header={<TopBar tab={first} title={words.title} />} footer={<SaveFooter saving={saving} title={words.title} onPress={save} />}>
      <LeaveGuard when={(current !== '' || next !== '') && !saving.busy} />
      {first && <Text>{words.first}</Text>}
      <Field label={words.current} next={nextField} password value={current} onChangeText={setCurrent} error={tried && !current ? text.login.needPassword : undefined} autoCapitalize="none" autoComplete="current-password" />
      <Field ref={nextField} label={words.next} password value={next} onChangeText={setNext} hint={words.rule} error={tried && next.length < 8 ? words.rule : undefined} autoCapitalize="none" autoComplete="new-password" onSubmitEditing={save} />
    </Screen>
  );
}
