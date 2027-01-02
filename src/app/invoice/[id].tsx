import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { cancelInvoice, freePayments, getInvoice, payWithAdvances } from '@/api/invoices';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { InvoicePill } from '@/components/InvoicePill';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Menu, type MenuItem } from '@/components/Menu';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { PencilSimpleIcon, ProhibitIcon, XIcon } from '@/icons';
import { sharePdf } from '@/sharePdf';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.invoice;

export default function InvoicePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: one, failed, load, pull } = useLoad(useCallback(() => getInvoice(id), [id]));
  const sharing = useSave();
  const paying = useSave();
  if (!one || failed) return <Loading failed={failed} retry={load} title={words.title} />;
  const real = one.state !== 'draft' && one.state !== 'cancelled';
  const edit = () => router.push(`/new-invoice?edit=${id}`);
  const changed = (toast: string) => {
    showToast(toast);
    load();
  };
  const items: MenuItem[] = [
    ...(one.state === 'draft' ? [{ title: words.edit, icon: PencilSimpleIcon, onPress: edit }] : []),
    one.paid > 0
      ? { title: words.free, icon: XIcon, ask: { title: words.free, note: words.freeNote, button: words.free, reason: true, run: (reason: string) => freePayments(id, reason), done: () => changed(words.freed) } }
      : { title: words.cancel, icon: ProhibitIcon, ask: { title: words.cancelTitle(one.number), note: words.cancelNote, button: words.cancel, run: () => cancelInvoice(id), done: () => changed(words.cancelled) } },
  ];
  const advance = Math.min(one.left, one.advances.reduce((sum, { amount }) => sum + amount, 0));
  const problem = sharing.problem || paying.problem;
  return (
    <Screen
      pull={pull}
      header={<TopBar title={one.number || words.title} note={[one.customer, one.projectId && one.project].filter(Boolean).join(', ')} right={one.state !== 'cancelled' && <Menu items={items} note={one.paid > 0 ? words.hasPayment : undefined} />} />}
      footer={
        one.state === 'draft' ? (
          <Button title={text.quotation.continue} onPress={edit} />
        ) : real && (
          <View style={{ gap: space.s }}>
            {problem !== '' && (
              <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
                {problem}
              </Text>
            )}
            <Button title={text.quotation.share} busy={sharing.busy} onPress={() => sharing.run(() => sharePdf('invoices', id, `${words.title} ${one.number}`), sharing.stop, text.quotation.shareFailed)} />
            {advance > 0 && (
              <Button
                title={words.useAdvance(rupees(advance))}
                kind="outline"
                busy={paying.busy}
                onPress={() =>
                  paying.run(
                    () => payWithAdvances(one).then(load),
                    () => {
                      paying.stop();
                      showToast(words.used);
                    },
                  )
                }
              />
            )}
            {one.left > 0 && <Button title={text.projectPage.addPayment} kind="outline" onPress={() => router.push(`/payment?from=${one.projectId || one.customerId}&customer=${one.customerId}`)} />}
          </View>
        )
      }
    >
      <View style={{ alignItems: 'center', gap: space.s }}>
        <Text size="hero">{rupees(one.amount)}</Text>
        <View>
          <InvoicePill state={one.state} />
        </View>
      </View>
      <Facts
        facts={[
          [text.date, fullDay(one.date)],
          ...(one.dueOn ? [[words.due, fullDay(one.dueOn)] as [string, string]] : []),
          ...(one.taxes.length ? [[words.before, rupees(one.before)] as [string, string]] : []),
          ...one.taxes.map(([name, amount]): [string, string] => [name, rupees(amount)]),
          [text.newQuotation.total, rupees(one.amount)],
          ...(real ? ([[words.paid, rupees(one.paid)], [words.left, rupees(one.left)]] as [string, string][]) : []),
        ]}
      />
      <Section title={text.newQuotation.work}>
        <List rows={one.items.map((item, i) => ({ key: String(i), title: item.name, note: [item.quantity, item.unit, '×', rupees(item.rate)].filter(Boolean).join(' '), right: <Text size="strong">{rupees(item.amount)}</Text> }))} />
      </Section>
      {one.notes !== '' && <Facts facts={[[words.notes, one.notes]]} />}
    </Screen>
  );
}
