import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { PaidBy } from '@/api/money';
import { cancelOffice, getOfficeExpense, payOffice } from '@/api/office';
import { Facts } from '@/components/Facts';
import { Loading } from '@/components/Loading';
import { Menu } from '@/components/Menu';
import { PaidByChoices } from '@/components/PaidByChoices';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { PencilSimpleIcon, ProhibitIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.office;

// One office expense, with pay, edit and cancel
export default function OfficeExpensePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => getOfficeExpense(id), [id]));
  const [paidBy, setPaidBy] = useState<PaidBy>('upi');
  const paying = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.page} />;
  const { form } = data;
  const facts = (
    [
      [words.what, form.type],
      [text.date, dayWithYear(form.date)],
      [words.paidOn, form.paid && form.paidOn && form.paidOn !== form.date ? dayWithYear(form.paidOn) : ''],
      [text.receipt.paidBy, form.paid ? text.paidBy[form.paidBy] : ''],
      [words.paidTo, form.paidTo],
      [words.number, form.number],
      [text.note, form.note],
      [words.notes, form.more],
    ] as [string, string][]
  ).filter(([, value]) => value);
  const menu = (
    <Menu
      items={[
        { title: words.edit, icon: PencilSimpleIcon, onPress: () => router.push(`/new-office?edit=${id}`) },
        {
          title: text.expense.cancel,
          icon: ProhibitIcon,
          ask: {
            title: text.expense.cancel,
            note: text.expense.cancelNote,
            button: text.expense.cancel,
            reason: true,
            run: (reason) => cancelOffice(id, reason),
            done: () => {
              showToast(text.expense.cancelled);
              router.back();
            },
          },
        },
      ]}
    />
  );
  const paid = () => {
    paying.stop();
    showToast(text.saved);
    load();
  };
  return (
    <Screen pull={pull} header={<TopBar title={words.page} right={menu} />} footer={!form.paid && <SaveFooter saving={paying} title={words.payNow} onPress={() => paying.run(() => payOffice(id, paidBy), paid)} />}>
      <View style={styles.top}>
        <Text size="hero">{rupees(form.amount ?? 0)}</Text>
        <Text color={form.paid ? colors.green : colors.amber}>{form.paid ? words.paid : words.unpaid}</Text>
      </View>
      <Facts facts={facts} />
      {!form.paid && <PaidByChoices label={words.how} value={paidBy} onChange={setPaidBy} />}
    </Screen>
  );
}

const styles = StyleSheet.create({ top: { alignItems: 'center', paddingVertical: space.s } });
