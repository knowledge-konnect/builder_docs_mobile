import { router } from 'expo-router';
import { View } from 'react-native';
import { me } from '@/api/account';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { text } from '@/en';
import { space } from '@/theme';

const words = text.account;

export function Profile() {
  const person = me();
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
      <Button title={text.newPassword.title} kind="outline" onPress={() => router.push('/password')} />
      <Button title={text.deleteAccount.title} kind="link" onPress={() => router.push('/delete-account')} />
    </View>
  );
}
