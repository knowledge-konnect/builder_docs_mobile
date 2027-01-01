import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { PaidBy } from '@/api/money';
import { cancelOffice, getOffice, type OfficeExpense, payOffice } from '@/api/office';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { PaidByChoices } from '@/components/PaidByChoices';
import { Pill } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { today } from '@/dates';
import { text } from '@/en';
import { dayWithYear, fullDay, rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.office;

export default function Office() {
  const { data, failed, load, pull } = useLoad(getOffice, 'office');
  const [chosen, setChosen] = useState<OfficeExpense>();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;
  const changed = (toast: string) => {
    setChosen(undefined);
    showToast(toast);
    load();
  };
  return (
    <>
      <ListScreen
        pull={pull}
        header={<TopBar title={words.title} />}
        footer={<Button title={words.add} icon={PlusIcon} onPress={() => router.push('/new-office')} />}
        empty={<Nothing picture title={words.none} />}
        rows={data.list.map((one) => ({
          key: one.id,
          title: one.name,
          note: [one.type !== one.name && one.type, dayWithYear(one.date), one.paidBy && text.paidBy[one.paidBy]].filter(Boolean).join(', '),
          onPress: () => setChosen(one),
          right: (
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text size="strong">{rupees(one.amount)}</Text>
              {!one.paid && <Pill title={words.unpaid} tone="soon" />}
            </View>
          ),
        }))}
      >
        {data.list.length > 0 && <Facts facts={[[words.paid, rupees(data.paid)], [words.unpaid, rupees(data.unpaid)]]} />}
      </ListScreen>
      <Sheet title={chosen?.name ?? ''} open={!!chosen} close={() => setChosen(undefined)}>
        {chosen && <Expense one={chosen} changed={changed} />}
      </Sheet>
    </>
  );
}

function Expense({ one, changed }: { one: OfficeExpense; changed: (toast: string) => void }) {
  const [paidBy, setPaidBy] = useState<PaidBy>('upi');
  const paying = useSave();
  const cancelling = useSave();
  const problem = paying.problem || cancelling.problem;
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Text color={colors.muted}>{[rupees(one.amount), one.type, fullDay(one.date)].join(', ')}</Text>
      {problem !== '' && (
        <Text color={colors.red} accessibilityLiveRegion="polite">
          {problem}
        </Text>
      )}
      {!one.paid && (
        <>
          <PaidByChoices label={words.how} value={paidBy} onChange={setPaidBy} />
          <Button title={words.payNow} busy={paying.busy} disabled={cancelling.busy} onPress={() => paying.run(() => payOffice(one.id, paidBy, today()), () => changed(text.saved))} />
        </>
      )}
      <Button title={words.cancel} kind="danger" busy={cancelling.busy} disabled={paying.busy} onPress={() => cancelling.run(() => cancelOffice(one.id), () => changed(words.cancelled))} />
    </View>
  );
}
