import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { askNewPassword } from '@/api/account';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { CheckCircleIcon } from '@/icons';
import { colors, space } from '@/theme';
import { useSave } from '@/useSave';

const words = text.forgot;

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const saving = useSave();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  function send() {
    setTried(true);
    if (!email.trim()) return;
    saving.run(() => askNewPassword(email.trim()), () => setSent(true), words.failed);
  }

  if (sent) {
    return (
      <Screen header={<TopBar title={words.sent} />} footer={<Button title={words.back} onPress={back} />}>
        <View style={{ alignItems: 'center', gap: space.m }}>
          <CheckCircleIcon size={64} color={colors.green} weight="fill" />
          <Text style={{ textAlign: 'center' }}>{words.sentBody(email.trim())}</Text>
        </View>
      </Screen>
    );
  }
  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.button} onPress={send} />}>
      <Text>{words.body}</Text>
      <Field label={text.login.email} value={email} onChangeText={setEmail} error={tried && !email.trim() ? text.login.needEmail : undefined} keyboardType="email-address" autoCapitalize="none" autoComplete="email" onSubmitEditing={send} />
      <Text size="small" color={colors.muted}>
        {words.staff}
      </Text>
    </Screen>
  );
}
