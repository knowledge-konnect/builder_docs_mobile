import { router } from 'expo-router';
import { me } from '@/api/account';
import { getMyWork } from '@/api/projects';
import { Button } from '@/components/Button';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { WorkCard } from '@/components/WorkCard';
import { text } from '@/en';
import { CameraIcon } from '@/icons';
import { useLoad } from '@/useLoad';

const words = text.work;

export default function MyWork() {
  const { data: work, failed, load, pull } = useLoad(getMyWork);
  if (!work || failed) return <Loading failed={failed} retry={load} />;
  return (
    <Screen inTabs pull={pull} header={<TopBar tab title={text.tabs.work} note={`${me()?.name}, ${me()?.company}`} />}>
      {work.length === 0 && <Nothing picture title={words.none} />}
      {work.map((one) => (
        <WorkCard key={one.id} work={one} note={one.place} stage={words.now(one.stage)}>
          <Button title={words.add} label={`${words.add}, ${one.name}`} icon={CameraIcon} onPress={() => router.push(`/photo?project=${one.id}`)} />
        </WorkCard>
      ))}
    </Screen>
  );
}
