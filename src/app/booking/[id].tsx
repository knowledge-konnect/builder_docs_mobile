import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { type BookingState, getBookingPage, removeBooking, setBookingState } from '@/api/flats';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Menu, type MenuItem } from '@/components/Menu';
import { bookingTones, Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { callPhone, openWhatsApp } from '@/contact';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { CheckCircleIcon, PencilSimpleIcon, PhoneIcon, ProhibitIcon, WhatsappLogoIcon, XIcon } from '@/icons';
import { sharePdf } from '@/sharePdf';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.booking;

// One flat booking: the price, what came in, and when the rest is due
export default function BookingPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => getBookingPage(id), [id]));
  const changing = useSave();
  const sharing = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.one} />;
  const { booking: one, received, flats } = data;
  const sold = one.state === 'Confirmed' || one.state === 'Completed';
  const changed = (toast: string) => {
    changing.stop();
    showToast(toast);
    load();
  };
  const change = (state: BookingState) => changing.run(() => setBookingState(id, state), () => changed(text.saved));
  const items: MenuItem[] = [
    ...(one.state !== 'Cancelled' ? [{ title: words.edit, icon: PencilSimpleIcon, onPress: () => router.push(`/new-booking?edit=${id}`) }] : []),
    ...(one.state === 'Confirmed' ? [{ title: words.complete, icon: CheckCircleIcon, ask: { title: words.complete, note: words.completeNote, button: words.complete, safe: true, run: () => setBookingState(id, 'Completed'), done: () => changed(text.saved) } }] : []),
    ...(one.state !== 'Cancelled' ? [{ title: words.cancel, icon: ProhibitIcon, ask: { title: words.cancelTitle(one.flat), note: words.cancelNote, button: words.cancel, run: () => setBookingState(id, 'Cancelled'), done: () => changed(words.cancelled) } }] : []),
    {
      title: words.remove,
      icon: XIcon,
      ask: {
        title: words.remove,
        note: words.removeNote,
        button: words.remove,
        run: () => removeBooking(id),
        done: () => {
          showToast(words.removed);
          router.back();
        },
      },
    },
  ];
  const receipt = one.parts.some((part) => part.state === 'Paid'); // the PDF then says what was received
  const planned = one.parts.reduce((sum, part) => sum + part.amount, 0);
  const notPlanned = Math.round((one.value - planned) * 100) / 100;
  const facts = (
    [
      [words.flat, [one.flat, one.floor, one.block].filter(Boolean).join(', ')],
      [text.project, one.project],
      [words.area, one.area.toLocaleString('en-IN')],
      [words.rate, rupees(one.rate)],
      ...(sold || received > 0 ? [[flats > 1 ? words.receivedAll(flats) : words.received, rupees(received)], ...(flats > 1 ? [] : [[words.left, rupees(Math.max(0, one.value - received))]])] : []),
      [text.date, one.date && dayWithYear(one.date)],
      [words.bookingId, one.bookingId],
      [text.person.address, one.address],
    ] as [string, string][]
  ).filter(([, value]) => value);
  const problem = changing.problem || sharing.problem;
  return (
    <Screen
      pull={pull}
      header={<TopBar title={one.buyer} note={one.number} right={<Menu items={items} />} />}
      footer={
        <View style={{ gap: space.s }}>
          {problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
              {problem}
            </Text>
          )}
          {one.state === 'Draft' && <Button title={words.save} busy={changing.busy} onPress={() => change('Confirmed')} />}
          {one.state === 'Cancelled' && <Button title={words.again} kind="outline" busy={changing.busy} onPress={() => change('Draft')} />}
          {sold && <Button title={text.projectPage.addPayment} onPress={() => router.push(`/payment?from=${one.projectId}&customer=${one.customerId}`)} />}
          {one.state !== 'Cancelled' && <Button title={receipt ? words.sendReceipt : text.quotation.share} kind="outline" busy={sharing.busy} onPress={() => sharing.run(() => sharePdf('flat-billings', id, `${receipt ? words.receipt : words.one} ${one.flat} ${one.buyer}`), sharing.stop, text.quotation.shareFailed)} />}
        </View>
      }
    >
      <View style={styles.top}>
        <Text size="hero">{rupees(one.value)}</Text>
        <View>
          <Pill title={words.states[one.state]} tone={bookingTones[one.state]} />
        </View>
        {one.state === 'Draft' && <Text color={colors.muted}>{words.draftNote}</Text>}
      </View>
      {one.phone !== '' && (
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Button title={text.person.call} kind="small" icon={PhoneIcon} onPress={() => callPhone(one.phone)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title={text.person.whatsapp} kind="smallGreen" icon={WhatsappLogoIcon} onPress={() => openWhatsApp('', one.phone)} />
          </View>
        </View>
      )}
      <Facts facts={facts} />
      <Section title={words.plan}>
        <List
          rows={[
            ...one.parts.map((part, i) => ({ key: String(i), title: words.parts[part.stage] ?? part.stage, note: [part.dueOn && dayWithYear(part.dueOn), part.state !== 'Pending' && (words.partStates[part.state] ?? part.state)].filter(Boolean).join(', ') || undefined, right: <Text size="strong">{rupees(part.amount)}</Text> })),
            ...(notPlanned > 0 ? [{ key: 'rest', title: words.notPlanned, right: <Text color={colors.amber}>{rupees(notPlanned)}</Text> }] : []),
          ]}
        />
      </Section>
      {one.terms.some(Boolean) && <Facts facts={[[text.note, one.terms.filter(Boolean).join('\n')]]} />}
    </Screen>
  );
}

const styles = StyleSheet.create({ top: { alignItems: 'center', gap: space.s, paddingVertical: space.s }, row: { flexDirection: 'row', gap: space.m } });
