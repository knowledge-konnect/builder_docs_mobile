import { useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { logIn, tryAs } from '@/api/account';
import { Button } from '@/components/Button';
import { Field, type FieldRef } from '@/components/Field';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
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
    saving.run(() => logIn(email.trim()), openFirst, words.failed);
  }

  const open = (role: 'owner' | 'staff') => {
    tryAs(role);
    openFirst();
  };

  return (
    <Screen
      header={
        <View style={styles.top}>
          <Image source={require('../../assets/logo.png')} style={{ width: 56, height: 56 }} />
          <Text size="title" color={colors.white} accessibilityRole="header">
            {words.title}
          </Text>
          <Text color={colors.onNavy}>{words.body}</Text>
        </View>
      }
      footer={<SaveFooter saving={saving} title={words.button} onPress={submit} />}
    >
      <Field label={words.email} next={passwordField} value={email} onChangeText={setEmail} error={tried && !email.trim() ? words.needEmail : undefined} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field ref={passwordField} label={words.password} password value={password} onChangeText={setPassword} error={tried && !password ? words.needPassword : undefined} autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} />
      <View style={{ gap: space.s }}>
        <Text size="small" color={colors.muted} style={{ textAlign: 'center' }}>
          {words.test}
        </Text>
        <View style={styles.try}>
          <View style={{ flex: 1 }}>
            <Button title={words.owner} kind="small" onPress={() => open('owner')} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title={words.staff} kind="small" onPress={() => open('staff')} />
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.s, padding: space.l, paddingVertical: space.xl, backgroundColor: colors.navy },
  try: { flexDirection: 'row', gap: space.m },
});
