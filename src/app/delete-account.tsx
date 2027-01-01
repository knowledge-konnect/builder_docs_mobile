import { useState } from 'react';
import { View } from 'react-native';
import { deleteAccount, isOwner, me } from '@/api/account';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { openApp } from '@/openApp';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useSave } from '@/useSave';

const words = text.deleteAccount;

export default function DeleteAccount() {
  const [owner] = useState(isOwner);
  const [company] = useState(() => me()?.company ?? '');
  const [password, setPassword] = useState('');
  const saving = useSave();
  const remove = () =>
    saving.run(
      () => deleteAccount(password),
      () => {
        openApp('/login');
        showToast(words.done);
      },
    );

  return (
    <Screen
      header={<TopBar title={words.title} />}
      footer={
        <View style={{ gap: space.s }}>
          {saving.problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
              {saving.problem}
            </Text>
          )}
          <Button title={owner ? words.buttonOwner : words.button} kind="danger" disabled={!password} busy={saving.busy} onPress={remove} />
        </View>
      }
    >
      <Text>{owner ? words.owner(company) : words.other}</Text>
      <Field label={words.password} password value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="current-password" />
    </Screen>
  );
}
