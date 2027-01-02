import { forgetWaiting, getMyPhotos, sendAgain } from '@/api/photos';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { PhotoRow } from '@/components/PhotoRow';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';

export default function MyUpdates() {
  const { data: photos, failed, load, pull } = useLoad(getMyPhotos, 'updates');
  if (!photos || failed) return <Loading failed={failed} retry={load} tab title={text.tabs.updates} look="cards" />;
  const retry = (id: string) =>
    sendAgain(id).then(
      () => (showToast(text.photo.sent(1)), load()),
      () => showToast(text.photo.failed, true),
    );
  return (
    <Screen inTabs pull={pull} header={<TopBar tab title={text.tabs.updates} />}>
      {photos.length === 0 && <Nothing picture title={text.updates.none} />}
      {photos.map((photo) => (
        <PhotoRow key={photo.id} photo={photo} title={photo.project} onRetry={() => retry(photo.id)} onDelete={() => (forgetWaiting(photo.id), load())} />
      ))}
    </Screen>
  );
}
