import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { me } from '@/api/account';
import { type Due, getToCollect, getToPay } from '@/api/money';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { IconButton } from '@/components/IconButton';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { callPhone, openWhatsApp } from '@/contact';
import { text } from '@/en';
import { dueWords, rupees } from '@/format';
import { PhoneIcon } from '@/icons';
import { box, colors, fonts, radius, space, status } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.money;
const views = [
  { value: 'collect', title: words.collect },
  { value: 'pay', title: words.pay },
] as const;

const getMoney = () => Promise.all([getToCollect(), getToPay()]);

export default function Money() {
  const { show = 'collect' } = useLocalSearchParams<{ show?: 'collect' | 'pay' }>();
  const { data, failed, load, pull } = useLoad(getMoney, 'money');
  if (!data || failed) return <Loading failed={failed} retry={load} tab title={words.title} look="cards" />;
  const collecting = show === 'collect';
  const list = data[collecting ? 0 : 1];
  return (
    <Screen inTabs pull={pull} header={<TopBar tab title={words.title} />}>
      <Choices options={views} value={show} onChange={(value) => router.setParams({ show: value })} />
      {list.length === 0 && <Nothing picture title={collecting ? words.nothingToCollect : words.nothingToPay} />}
      {list.length > 0 && (
        <View style={styles.row}>
          <Text color={colors.muted} style={{ flex: 1 }}>
            {words.total}
          </Text>
          <Text size="title">{rupees(list.reduce((sum, one) => sum + one.amount, 0))}</Text>
        </View>
      )}
      {list.map((one) => (
        <DueCard key={one.id} due={one} collecting={collecting} />
      ))}
    </Screen>
  );
}

function DueCard({ due: { id, name, phone, project, amount, dueOn }, collecting }: { due: Due; collecting: boolean }) {
  const due = dueWords(dueOn);
  const company = me()?.company ?? '';
  const message = collecting ? words.remind(name, rupees(amount), project, company) : words.tell(name, rupees(amount), company);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text size="strong">{name}</Text>
          <Text size="small" color={colors.muted}>
            {project}
          </Text>
          <Text size="small" color={status[due.tone].text} style={{ fontFamily: fonts.semibold }}>
            {due.words}
          </Text>
        </View>
        <Text size="heading">{rupees(amount)}</Text>
      </View>
      <View style={styles.buttons}>
        <View style={styles.call}>
          <IconButton icon={PhoneIcon} label={text.call(name)} onPress={() => callPhone(phone)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={words.whatsapp} label={`${words.whatsapp}, ${name}`} kind="smallGreen" onPress={() => openWhatsApp(message, phone)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={collecting ? words.received : words.payNow} label={`${collecting ? words.received : words.payNow}, ${name}`} kind="smallMain" onPress={() => router.push(collecting ? `/payment?from=${id}` : `/pay-supplier?bill=${id}`)} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...box, gap: space.m, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  buttons: { flexDirection: 'row', gap: space.s },
  call: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.m },
});
