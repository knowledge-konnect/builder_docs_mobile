import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { getToPay, type PaidBy, paySupplier } from '@/api/money';
import { AmountInput } from '@/components/AmountInput';
import { Field, type FieldRef } from '@/components/Field';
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
import { dueWords, rupees } from '@/format';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.paySupplier;

export default function PaySupplier() {
  const { bill: asked } = useLocalSearchParams<{ bill?: string }>();
  const { data: bills, failed, load } = useLoad(getToPay);
  const [chosen, setChosen] = useState(asked);
  const [amount, setAmount] = useState<number | null>(null);
  const [paidBy, setPaidBy] = useState<PaidBy>('upi');
  const [cheque, setCheque] = useState('');
  const [date, setDate] = useState(today());
  const amountField = useRef<FieldRef>(null);
  const saving = useSave();
  if (!bills || failed) return <Loading failed={failed} retry={load} />;

  const header = <TopBar title={words.title} />;
  const bill = bills.find((one) => one.id === chosen) ?? bills[0];
  if (!bill) {
    return (
      <Screen header={header}>
        <Nothing picture title={words.nothing} add={{ title: words.addBill, onPress: () => router.push('/add-expense?bill=1') }} />
      </Screen>
    );
  }

  const missing = !amount ? text.needAmount : amount > bill.amount && words.tooMuch;
  const close = () => {
    showToast(text.saved);
    router.back();
  };
  const save = () => amount && saving.run(() => paySupplier({ billId: bill.id, amount, paidBy, date, reference: paidBy === 'cheque' ? cheque.trim() : '' }), close);

  return (
    <Screen header={header} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onMissing={!amount ? () => amountField.current?.focus() : undefined} onPress={save} />}>
      <LeaveGuard when={amount !== null && !saving.busy} />
      <Select
        label={words.bill}
        options={bills.map(({ id, name, amount: toPay, project }) => ({ value: id, title: name, note: `${rupees(toPay)}, ${project}` }))}
        value={bill.id}
        onChange={(id) => {
          setChosen(id);
          setAmount(null);
        }}
      />
      <FullAmount title={`${words.toPay} ${rupees(bill.amount)}`} note={dueWords(bill.dueOn).words} onPress={() => setAmount(bill.amount)} />
      <AmountInput ref={amountField} label={text.amount} value={amount} onChange={setAmount} />
      <PaidByChoices label={words.how} value={paidBy} onChange={setPaidBy} />
      {paidBy === 'cheque' && <Field label={text.chequeNumber} value={cheque} onChangeText={setCheque} keyboardType="number-pad" maxLength={100} />}
      <DayPicker label={text.date} value={date} onChange={setDate} />
    </Screen>
  );
}
