import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { me } from '@/api/account';
import { type Due, getToCollect, getToPay } from '@/api/money';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { useFind } from '@/components/Find';
import { IconButton } from '@/components/IconButton';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { callPhone, openWhatsApp } from '@/contact';
import { daysUntil } from '@/dates';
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

const filters = [{ title: words.late, is: (one: Due) => !!one.dueOn && daysUntil(one.dueOn) < 0 }, { title: words.notLate, is: (one: Due) => !one.dueOn || daysUntil(one.dueOn) >= 0 }];
const getMoney = () => Promise.all([getToCollect(), getToPay()]);

export default function Money() {
  const { show = 'collect', only = '' } = useLocalSearchParams<{ show?: 'collect' | 'pay'; only?: string }>();
  const { data, failed, load, pull } = useLoad(getMoney, 'money-2');
  const collecting = show === 'collect';
  const list = (collecting ? data?.[0].list : data?.[1]) ?? [];
  // From Home: only the customer or bill that was tapped there, with its buttons
  const one = list.find(({ id }) => id === only);
  const find = useFind(list, { words: (one) => `${one.name} ${one.project} ${one.phone}`, hint: words.find, filters });
  if (!data || failed) return <Loading failed={failed} retry={load} tab title={words.title} look="cards" />;
  const [{ total, advance }] = data;
  return (
    <Screen inTabs pull={pull} header={<TopBar tab title={words.title} />}>
      <Choices options={views} value={show} onChange={(value) => router.setParams({ show: value, only: '' })} />
      {list.length === 0 && <Nothing picture title={collecting ? words.nothingToCollect : words.nothingToPay} />}
      {list.length > 0 && (
        <View>
          <View style={styles.row}>
            <Text color={colors.muted} style={{ flex: 1 }}>
              {words.total}
            </Text>
            <Text size="title">{rupees(collecting ? total : list.reduce((sum, one) => sum + one.amount, 0))}</Text>
          </View>
          {collecting && advance > 0 && (
            <Text size="small" color={colors.muted}>
              {words.advanceOff(rupees(advance))}
            </Text>
          )}
        </View>
      )}
      {one ? (
        <>
          <DueCard due={one} collecting={collecting} />
          {list.length > 1 && <Button title={words.showAll} kind="link" onPress={() => router.setParams({ only: '' })} />}
        </>
      ) : (
        <>
          {find.bar}
          {find.on && find.found.length === 0 && find.empty}
          {find.found.map((due) => (
            <DueCard key={due.id} due={due} collecting={collecting} />
          ))}
        </>
      )}
    </Screen>
  );
}

function DueCard({ due: { id, name, phone, project, amount, dueOn, advance }, collecting }: { due: Due; collecting: boolean }) {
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
          {!!advance && (
            <Text size="small" color={colors.green}>
              {words.hasAdvance(rupees(advance))}
            </Text>
          )}
        </View>
        <Text size="heading">{rupees(amount)}</Text>
      </View>
      <View style={styles.buttons}>
        {phone !== '' && (
          <View style={styles.call}>
            <IconButton icon={PhoneIcon} label={text.call(name)} onPress={() => callPhone(phone)} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Button title={words.whatsapp} label={`${words.whatsapp}, ${name}`} kind="smallGreen" onPress={() => openWhatsApp(message, phone)} />
        </View>
        <View style={{ flex: 1.2 }}>
          <Button title={collecting ? words.add : words.payNow} label={`${collecting ? words.add : words.payNow}, ${name}`} kind="smallMain" onPress={() => router.push(collecting ? `/payment?from=${id}` : `/pay-supplier?bill=${id}`)} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...box, gap: 16, padding: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  buttons: { flexDirection: 'row', gap: space.s },
  call: { borderRadius: 14, backgroundColor: colors.soft },
});
