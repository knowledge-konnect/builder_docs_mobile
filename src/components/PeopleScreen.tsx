import type { Person } from '@/api/people';
import { IconButton } from '@/components/IconButton';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { callPhone } from '@/contact';
import { text } from '@/en';
import { PhoneIcon } from '@/icons';
import { colors } from '@/theme';
import { useLoad } from '@/useLoad';

// Customers or suppliers, with a button to call
export function PeopleScreen({ title, get }: { title: string; get: () => Promise<Person[]> }) {
  const { data: people, failed, load, pull } = useLoad(get);
  if (!people || failed) return <Loading failed={failed} retry={load} />;
  return (
    <Screen pull={pull} header={<TopBar title={title} />}>
      {people.length === 0 && <Nothing picture title={text.people.none} />}
      <List rows={people.map(({ id, name, place, phone }) => ({ key: id, title: name, note: [place, phone].filter(Boolean).join(', '), right: <IconButton icon={PhoneIcon} color={colors.primaryText} label={text.call(name)} onPress={() => callPhone(phone)} /> }))} />
    </Screen>
  );
}
