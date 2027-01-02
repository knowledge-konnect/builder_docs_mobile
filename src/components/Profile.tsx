import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { getMe, me, saveMe } from '@/api/account';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { Field } from '@/components/Field';
import { Group } from '@/components/Group';
import { SaveFooter } from '@/components/SaveFooter';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useSave } from '@/useSave';

const words = text.account;

export function Profile() {
  const person = me();
  const opening = useSave();
  const [editing, setEditing] = useState<{ name: string; phone: string }>();
  if (!person) return null;
  return (
    <View style={{ gap: space.l }}>
      <Facts
        facts={[
          [words.name, person.name],
          [words.email, person.email],
          [words.company, person.company],
          [words.role, words.roles[person.role]],
        ]}
      />
      {opening.problem !== '' && (
        <Text color={colors.red} accessibilityLiveRegion="polite">
          {opening.problem}
        </Text>
      )}
      <Button
        title={words.edit}
        kind="outline"
        busy={opening.busy}
        onPress={() =>
          opening.run(getMe, (now) => {
            opening.stop();
            setEditing(now);
          }, text.loadFailed)
        }
      />
      <Sheet title={words.edit} open={!!editing} close={() => setEditing(undefined)}>
        {editing && (
          <Edit
            first={editing}
            done={() => {
              setEditing(undefined);
              showToast(text.saved);
            }}
          />
        )}
      </Sheet>
      <Button title={text.newPassword.title} kind="outline" onPress={() => router.push('/password')} />
      <Button title={text.deleteAccount.title} kind="link" onPress={() => router.push('/delete-account')} />
    </View>
  );
}

function Edit({ first, done }: { first: { name: string; phone: string }; done: () => void }) {
  const [now, setNow] = useState(first);
  const saving = useSave();
  const missing = now.name.trim().length < 2 ? words.needName : now.phone !== '' && !/^[6-9]\d{9}$/.test(now.phone) && words.wrongPhone;
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Group>
        <Field label={words.name} value={now.name} onChangeText={(name) => setNow({ ...now, name })} autoCapitalize="words" maxLength={100} />
        <Field label={words.phone} value={now.phone} onChangeText={(phone) => setNow({ ...now, phone: phone.replace(/\D/g, '').slice(0, 10) })} keyboardType="phone-pad" />
      </Group>
      <SaveFooter saving={saving} title={text.saveChanges} missing={missing} onPress={() => saving.run(() => saveMe(now), done)} />
    </View>
  );
}
