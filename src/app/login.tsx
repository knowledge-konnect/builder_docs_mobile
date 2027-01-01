import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { logIn } from '@/api/account';
import { Button } from '@/components/Button';
import { Field, type FieldRef } from '@/components/Field';
import { PictureScreen } from '@/components/PictureScreen';
import { SaveFooter } from '@/components/SaveFooter';
import { SiteScene } from '@/components/SiteScene';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { openFirst } from '@/openApp';
import { colors, space } from '@/theme';
import { useSave } from '@/useSave';

const words = text.login;

export default function Login() {
  const passwordField = useRef<FieldRef>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const saving = useSave();

  function submit() {
    setTried(true);
    if (!email.trim() || !password) return;
    saving.run(() => logIn(email.trim(), password), openFirst, words.failed);
  }

  return (
    <PictureScreen
      picture={<SiteScene />}
      footer={
        <View>
          <SaveFooter saving={saving} title={words.button} onPress={submit} />
          <Button title={words.register} kind="link" onPress={() => router.push('/register')} />
        </View>
      }
    >
      <View style={{ gap: space.xs }}>
        <Text size="title" accessibilityRole="header">
          {words.title}
        </Text>
        <Text color={colors.muted}>{words.body}</Text>
      </View>
      <Field label={words.email} next={passwordField} value={email} onChangeText={setEmail} error={tried && !email.trim() ? words.needEmail : undefined} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field ref={passwordField} label={words.password} password value={password} onChangeText={setPassword} error={tried && !password ? words.needPassword : undefined} autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} />
      <View style={{ alignItems: 'flex-start', marginTop: -space.m }}>
        <Button title={words.forgot} kind="text" onPress={() => router.push('/forgot')} />
      </View>
    </PictureScreen>
  );
}
