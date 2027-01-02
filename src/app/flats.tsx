import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { type FlatState, getFlatsPage } from '@/api/flats';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Pill, type Tone } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { PencilSimpleIcon, PlusIcon } from '@/icons';
import { colors } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.flats;
const tones: Record<FlatState, Tone> = { available: 'plain', allocated: 'soon', booked: 'good' };

// The flats of one project. A tap books a free one, or opens the booking.
export default function Flats() {
  const { project, name } = useLocalSearchParams<{ project: string; name?: string }>();
  const { data: flats, failed, load, pull } = useLoad(useCallback(() => getFlatsPage(project), [project]));
  if (!flats || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;
  const count = (state: FlatState) => flats.filter((one) => one.state === state).length;
  const edit = (id: string) => router.push(`/new-flat?project=${project}&edit=${id}`);
  return (
    <ListScreen
      pull={pull}
      header={<TopBar title={words.title} note={[name, flats.length > 0 && `${count('available')} ${words.free.toLowerCase()}`, flats.length > 0 && `${count('booked')} ${words.booked.toLowerCase()}`].filter(Boolean).join(', ')} />}
      footer={<Button title={words.add} icon={PlusIcon} onPress={() => router.push(`/new-flat?project=${project}`)} />}
      empty={<Nothing picture title={words.none} />}
      rows={flats.map((one) => ({
        key: one.id,
        title: words.flat(one.number),
        note: [one.booking && (one.booking.state === 'Draft' ? words.draft(one.booking.buyer) : one.booking.buyer), one.block, one.floor !== null && words.floor(one.floor), one.share === 'landowner' && words.landowner].filter(Boolean).join(', '),
        right: (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View>
              <Pill title={words.states[one.state]} tone={tones[one.state]} />
            </View>
            {one.state !== 'booked' && <IconButton icon={PencilSimpleIcon} color={colors.primaryText} label={`${words.edit} ${one.number}`} onPress={() => edit(one.id)} />}
          </View>
        ),
        onPress: () => (one.booking ? router.push(`/booking/${one.booking.id}`) : one.state === 'available' ? router.push(`/new-booking?project=${project}&flat=${one.id}`) : edit(one.id)),
      }))}
    />
  );
}
