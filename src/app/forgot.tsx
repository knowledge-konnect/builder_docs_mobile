import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { askNewPassword } from '@/api/account';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { PictureScreen } from '@/components/PictureScreen';
import { SaveFooter } from '@/components/SaveFooter';
import { SiteScene } from '@/components/SiteScene';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CheckCircleIcon, EnvelopeSimpleIcon } from '@/icons';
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
      <PictureScreen picture={<SiteScene />} footer={<Button title={words.back} onPress={back} />}>
        <View style={{ alignItems: 'center', gap: space.m }}>
          <CheckCircleIcon size={64} color={colors.green} weight="fill" />
          <Text size="title" accessibilityRole="header">
            {words.sent}
          </Text>
          <Text style={{ textAlign: 'center' }}>{words.sentBody(email.trim())}</Text>
        </View>
      </PictureScreen>
    );
  }
  return (
    <PictureScreen
      picture={<SiteScene />}
      footer={
        <View>
          <SaveFooter saving={saving} title={words.button} onPress={send} />
          <Button title={words.back} kind="link" onPress={back} />
        </View>
      }
    >
      <View style={{ gap: space.xs }}>
        <Text size="title" accessibilityRole="header">
          {words.title}
        </Text>
        <Text color={colors.muted}>{words.body}</Text>
      </View>
      <Field icon={EnvelopeSimpleIcon} label={text.login.email} value={email} onChangeText={setEmail} error={tried && !email.trim() ? text.login.needEmail : undefined} keyboardType="email-address" autoCapitalize="none" autoComplete="email" onSubmitEditing={send} />
      <Text size="small" color={colors.muted}>
        {words.staff}
      </Text>
    </PictureScreen>
  );
}
