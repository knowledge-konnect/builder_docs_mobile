import { router } from 'expo-router';
import type { Person, PersonType } from '@/api/people';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { ListScreen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { callPhone } from '@/contact';
import { text } from '@/en';
import { PhoneIcon, PlusIcon } from '@/icons';
import { colors } from '@/theme';
import { useLoad } from '@/useLoad';

// Customers or suppliers, with a button to call
export function PeopleScreen({ title, type, get }: { title: string; type: PersonType; get: () => Promise<Person[]> }) {
  const { data: people, failed, load, pull } = useLoad(get, `${type}s`);
  if (!people || failed) return <Loading failed={failed} retry={load} title={title} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={title} />}
      footer={<Button title={text.people.add} icon={PlusIcon} onPress={() => router.push(`/new-person?type=${type}`)} />}
      empty={<Nothing picture title={text.people.none} />}
      rows={people.map(({ id, name, place, phone }) => ({ key: id, title: name, note: [place, phone].filter(Boolean).join(', '), onPress: () => router.push(`/person/${id}?type=${type}`), right: <IconButton icon={PhoneIcon} color={colors.primaryText} label={text.call(name)} onPress={() => callPhone(phone)} /> }))}
    />
  );
}
