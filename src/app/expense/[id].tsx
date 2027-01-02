import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { cancelExpense, getExpense, markPaid } from '@/api/expenses';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { Loading } from '@/components/Loading';
import { Menu } from '@/components/Menu';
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

const words = text.expense;

// One expense of a project, with edit and cancel. project is the project's id.
export default function ExpensePage() {
  const { id, project = '' } = useLocalSearchParams<{ id: string; project?: string }>();
  const { data: expense, failed, load, pull } = useLoad(useCallback(() => getExpense(id, project), [id, project]));
  const paying = useSave();
  if (!expense || failed) return <Loading failed={failed} retry={load} title={words.page} />;
  const { form, supplier, left, cancelled } = expense;
  const facts = (
    [
      [words.type, form.type],
      [text.project, expense.project],
      [words.paidTo, supplier],
      [text.date, dayWithYear(form.date)],
      [words.number, form.number],
      [text.note, form.note],
      [text.invoice.due, form.bill && form.dueOn && left > 0 ? dayWithYear(form.dueOn) : ''],
      [words.left, left > 0 && !cancelled ? rupees(left) : ''],
    ] as [string, string][]
  ).filter(([, value]) => value);
  const menu = (
    <Menu
      items={[
        { title: words.edit, icon: PencilSimpleIcon, onPress: () => router.push(`/add-expense?edit=${id}&project=${form.projectId}`) },
        {
          title: words.cancel,
          icon: ProhibitIcon,
          ask: {
            title: words.cancel,
            note: words.cancelNote,
            button: words.cancel,
            reason: true,
            run: (reason) => cancelExpense(id, reason),
            done: () => {
              showToast(words.cancelled);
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
    <Screen
      pull={pull}
      header={<TopBar title={words.page} right={cancelled ? undefined : menu} />}
      footer={!cancelled && left > 0 && (form.bill ? <Button title={words.pay} onPress={() => router.push(`/pay-supplier?bill=${id}`)} /> : <SaveFooter saving={paying} title={words.markPaid} onPress={() => paying.run(() => markPaid(id), paid)} />)}
    >
      <View style={styles.top}>
        <Text size="hero" color={cancelled ? colors.muted : colors.text}>
          {rupees(form.amount ?? 0)}
        </Text>
        <Text color={cancelled || left > 0 ? colors.amber : colors.green}>{cancelled ? text.history.cancelled : left > 0 ? words.notPaid : words.yes}</Text>
      </View>
      <Facts facts={facts} />
    </Screen>
  );
}

const styles = StyleSheet.create({ top: { alignItems: 'center', paddingVertical: space.s } });
