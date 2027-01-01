import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { getPayers, type PaidBy, savePayment } from '@/api/money';
import { AmountInput } from '@/components/AmountInput';
import { DayPicker } from '@/components/DayPicker';
import { FullAmount } from '@/components/FullAmount';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { PaidByChoices } from '@/components/PaidByChoices';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { TopBar } from '@/components/TopBar';
import { today } from '@/dates';
import { text } from '@/en';
import { rupees } from '@/format';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.payment;

// Money from a customer. The customer comes from the project. from is a payer's id.
export default function PaymentReceived() {
  const { from: asked } = useLocalSearchParams<{ from?: string }>();
  const { data: payers, failed, load } = useLoad(getPayers);
  const [chosen, setChosen] = useState(asked);
  const [amount, setAmount] = useState<number | null>(null);
  const [paidBy, setPaidBy] = useState<PaidBy>('upi');
  const [date, setDate] = useState(today());
  const saving = useSave();
  if (!payers || failed) return <Loading failed={failed} retry={load} />;

  const header = <TopBar title={words.title} />;
  const payer = payers.find((one) => one.id === chosen) ?? payers[0];
  if (!payer) {
    return (
      <Screen header={header}>
        <Nothing picture title={words.nobody} />
      </Screen>
    );
  }

  const save = () => amount && saving.run(() => savePayment({ payer, amount, paidBy, date }), (id) => router.replace(`/receipt/${id}`));

  return (
    <Screen header={header} footer={<SaveFooter saving={saving} title={words.save} missing={!amount && text.needAmount} onPress={save} />}>
      <LeaveGuard when={amount !== null && !saving.busy} />
      <Select
        label={text.project}
        options={payers.map(({ id, name, project }) => ({ value: id, title: project, note: name }))}
        value={payer.id}
        onChange={(id) => {
          setChosen(id);
          setAmount(null);
        }}
      />
      <FullAmount title={payer.name} note={payer.amount ? words.toCollect(rupees(payer.amount)) : words.nothingToCollect} onPress={payer.amount ? () => setAmount(payer.amount) : undefined} />
      <AmountInput label={text.amount} value={amount} onChange={setAmount} />
      <PaidByChoices label={words.how} value={paidBy} onChange={setPaidBy} />
      <DayPicker label={text.date} value={date} onChange={setDate} />
    </Screen>
  );
}
