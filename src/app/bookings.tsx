import { router } from 'expo-router';
import { View } from 'react-native';
import { getBookings } from '@/api/flats';
import { Button } from '@/components/Button';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { bookingTones, Pill } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { useLoad } from '@/useLoad';

const words = text.booking;
const getAll = () => getBookings();

// The flat bookings of every project
export default function Bookings() {
  const { data: bookings, failed, load, pull } = useLoad(getAll);
  if (!bookings || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={words.title} />}
      footer={<Button title={words.add} icon={PlusIcon} onPress={() => router.push('/new-booking')} />}
      empty={<Nothing picture title={words.none} />}
      rows={bookings.map((one) => ({ key: one.id, title: one.buyer, note: [text.flats.flat(one.flat), one.project, rupees(one.value)].filter(Boolean).join(', '), right: <View><Pill title={words.states[one.state]} tone={bookingTones[one.state]} /></View>, onPress: () => router.push(`/booking/${one.id}`) }))}
    />
  );
}
