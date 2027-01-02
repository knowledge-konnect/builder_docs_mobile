import { router } from 'expo-router';
import { View } from 'react-native';
import { type Booking, getBookings } from '@/api/flats';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { useFind } from '@/components/Find';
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
const filters = (['Draft', 'Confirmed', 'Completed', 'Cancelled'] as const).map((state) => ({ title: words.states[state], is: (one: Booking) => one.state === state }));

// The flat bookings of every project
export default function Bookings() {
  const { data: bookings, failed, load, pull } = useLoad(getAll);
  const find = useFind(bookings ?? [], { words: (one) => `${one.buyer} ${one.flat} ${one.project}`, hint: words.find, filters });
  if (!bookings || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;
  const booked = bookings.filter((one) => one.state === 'Confirmed' || one.state === 'Completed');
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={words.title} />}
      footer={<Button title={words.add} icon={PlusIcon} onPress={() => router.push('/new-booking')} />}
      empty={find.on ? find.empty : <Nothing picture title={words.none} />}
      rows={find.found.map((one) => ({ key: one.id, title: one.buyer, note: [text.flats.flat(one.flat), one.project, rupees(one.value)].filter(Boolean).join(', '), right: <View><Pill title={words.states[one.state]} tone={bookingTones[one.state]} /></View>, onPress: () => router.push(`/booking/${one.id}`) }))}
    >
      {bookings.length > 0 && <Facts facts={[[words.total(booked.length), rupees(booked.reduce((sum, one) => sum + one.value, 0))]]} />}
      {find.bar}
    </ListScreen>
  );
}
