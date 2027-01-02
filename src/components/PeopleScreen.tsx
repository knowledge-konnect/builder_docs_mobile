import { router } from 'expo-router';
import type { Person, PersonType } from '@/api/people';
import { Button } from '@/components/Button';
import { useFind } from '@/components/Find';
import { IconButton } from '@/components/IconButton';
import { Menu } from '@/components/Menu';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { ListScreen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { callPhone } from '@/contact';
import { text } from '@/en';
import { EyeSlashIcon, PhoneIcon, PlusIcon } from '@/icons';
import { colors } from '@/theme';
import { useLoad } from '@/useLoad';

// Customers or suppliers, with a button to call. hidden is for the page with the names that are not used any more.
export function PeopleScreen({ title, type, get, hidden = false }: { title: string; type: PersonType; get: () => Promise<Person[]>; hidden?: boolean }) {
  const { data: people, failed, load, pull } = useLoad(get, hidden ? undefined : `${type}s`);
  const find = useFind(people ?? [], { words: (one) => `${one.name} ${one.place} ${one.phone}`, hint: text.people.find });
  if (!people || failed) return <Loading failed={failed} retry={load} title={title} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={title} note={hidden ? text.people.hidden : undefined} right={hidden ? undefined : <Menu items={[{ title: text.people.hidden, note: text.people.menu, icon: EyeSlashIcon, onPress: () => router.push(`/hidden?type=${type}`) }]} />} />}
      footer={hidden ? undefined : <Button title={text.people.add} icon={PlusIcon} onPress={() => router.push(`/new-person?type=${type}`)} />}
      empty={find.on ? find.empty : <Nothing picture title={hidden ? text.people.noHidden : text.people.none} />}
      rows={find.found.map(({ id, name, place, phone }) => ({ key: id, title: name, note: [place, phone].filter(Boolean).join(', '), onPress: () => router.push(`/person/${id}?type=${type}`), right: phone ? <IconButton icon={PhoneIcon} color={colors.primaryText} label={text.call(name)} onPress={() => callPhone(phone)} /> : undefined }))}
    >
      {find.bar}
    </ListScreen>
  );
}
