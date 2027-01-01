import { router } from 'expo-router';
import { useState } from 'react';
import type { PaidBy } from '@/api/money';
import { getOfficeTypes, saveOffice } from '@/api/office';
import { AmountInput } from '@/components/AmountInput';
import { Choices } from '@/components/Choices';
import { DayPicker } from '@/components/DayPicker';
import { Field } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { PaidByChoices } from '@/components/PaidByChoices';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { today } from '@/dates';
import { text } from '@/en';
import { colors } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.office;
const paidOptions = [
  { value: 'yes', title: text.expense.yes },
  { value: 'later', title: text.expense.later },
] as const;

export default function NewOffice() {
  const { data, failed, load } = useLoad(getOfficeTypes);
  const [amount, setAmount] = useState<number | null>(null);
  const [typeName, setType] = useState<string>();
  const [paid, setPaid] = useState<'yes' | 'later'>('yes');
  const [paidBy, setPaidBy] = useState<PaidBy>('upi');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today());
  const saving = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.add} />;

  const types: { id?: string; name: string }[] = data.length ? data : [{ name: words.other }];
  const type = types.find((one) => one.name === typeName);
  const missing = !amount ? text.needAmount : !type && words.needWhat;
  const close = () => {
    showToast(text.saved);
    router.back();
  };
  const save = () => amount && type && saving.run(() => saveOffice({ type, amount, date, note: note.trim(), paidBy: paid === 'yes' ? paidBy : undefined }), close);

  return (
    <Screen header={<TopBar title={words.add} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onPress={save} />}>
      <LeaveGuard when={(amount !== null || note !== '') && !saving.busy} />
      <AmountInput label={text.amount} value={amount} onChange={setAmount} />
      <Select label={words.what} placeholder={words.choose} options={types.map(({ name }) => ({ value: name, title: name }))} value={typeName} onChange={setType} />
      <Choices label={words.isPaid} options={paidOptions} value={paid} onChange={setPaid} />
      {paid === 'yes' && <PaidByChoices label={words.how} value={paidBy} onChange={setPaidBy} />}
      <DayPicker label={text.date} value={date} onChange={setDate} />
      <Field label={text.noteOptional} value={note} onChangeText={setNote} maxLength={200} />
      <Text size="small" color={colors.muted}>
        {words.note}
      </Text>
    </Screen>
  );
}
