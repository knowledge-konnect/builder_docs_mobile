import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { register } from '@/api/account';
import { Button } from '@/components/Button';
import { Field, type FieldRef } from '@/components/Field';
import { PictureScreen } from '@/components/PictureScreen';
import { SaveFooter } from '@/components/SaveFooter';
import { SiteScene } from '@/components/SiteScene';
import { Text } from '@/components/Text';
import { openPage } from '@/contact';
import { text } from '@/en';
import { EnvelopeSimpleIcon, LockSimpleIcon, UserIcon } from '@/icons';
import { openApp } from '@/openApp';
import { colors, fonts, space } from '@/theme';
import { useSave } from '@/useSave';

const words = text.register;
const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

// The first of two steps. The company comes next.
export default function Register() {
  const emailField = useRef<FieldRef>(null);
  const passwordField = useRef<FieldRef>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const saving = useSave();

  function submit() {
    setTried(true);
    if (!name.trim() || !isEmail(email.trim()) || password.length < 8) return;
    saving.run(() => register(name.trim(), email.trim(), password), () => openApp('/company'), words.failed);
  }

  return (
    <PictureScreen
      picture={<SiteScene />}
      footer={
        <View>
          <SaveFooter saving={saving} title={words.button} onPress={submit} />
          <Button title={words.login} kind="link" onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} />
        </View>
      }
    >
      <View style={{ gap: space.xs }}>
        <Text size="title" accessibilityRole="header">
          {words.title}
        </Text>
        <Text color={colors.muted}>{words.body}</Text>
      </View>
      <Field icon={UserIcon} label={words.name} next={emailField} value={name} onChangeText={setName} error={tried && !name.trim() ? words.needName : undefined} autoCapitalize="words" autoComplete="name" />
      <Field icon={EnvelopeSimpleIcon} ref={emailField} label={text.login.email} next={passwordField} value={email} onChangeText={setEmail} error={tried && !isEmail(email.trim()) ? words.needEmail : undefined} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field icon={LockSimpleIcon} ref={passwordField} label={text.login.password} password value={password} onChangeText={setPassword} hint={text.newPassword.rule} error={tried && password.length < 8 ? text.newPassword.rule : undefined} autoCapitalize="none" autoComplete="new-password" onSubmitEditing={submit} />
      <Text size="small" color={colors.muted}>
        {words.agree}
        <Text size="small" color={colors.primaryText} accessibilityRole="link" onPress={() => openPage('terms')} style={{ fontFamily: fonts.semibold }}>
          {words.terms}
        </Text>
        {words.and}
        <Text size="small" color={colors.primaryText} accessibilityRole="link" onPress={() => openPage('privacy')} style={{ fontFamily: fonts.semibold }}>
          {words.privacy}
        </Text>
      </Text>
    </PictureScreen>
  );
}
