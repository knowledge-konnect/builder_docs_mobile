import { me } from '@/api/account';
import { Facts } from '@/components/Facts';
import { text } from '@/en';

const words = text.account;

export function Profile() {
  const person = me();
  if (!person) return null;
  return (
    <Facts
      facts={[
        [words.name, person.name],
        [words.email, person.email],
        [words.company, person.company],
        [words.role, words.roles[person.role]],
      ]}
    />
  );
}
