import { router } from 'expo-router';
import { getCancelled } from '@/api/projects';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { ListScreen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { useLoad } from '@/useLoad';

const words = text.projects;

// Projects that were cancelled, to look at their payments and papers
export default function Cancelled() {
  const { data: projects, failed, load, pull } = useLoad(getCancelled);
  if (!projects || failed) return <Loading failed={failed} retry={load} title={words.cancelled} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={words.cancelled} />}
      empty={<Nothing picture title={words.noCancelled} />}
      rows={projects.map((one) => ({ key: one.id, title: one.name, note: [one.customer, one.place].filter(Boolean).join(', '), right: <Text size="strong">{rupees(one.received)}</Text>, onPress: () => router.push(`/project/${one.id}`) }))}
    />
  );
}
