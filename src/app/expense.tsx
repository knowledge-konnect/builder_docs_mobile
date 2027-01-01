import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { type ExpenseType, expenseTypes, saveExpense } from '@/api/expenses';
import { getSuppliers } from '@/api/people';
import { getProjects } from '@/api/projects';
import { AmountInput } from '@/components/AmountInput';
import { Choices } from '@/components/Choices';
import { DayPicker } from '@/components/DayPicker';
import { Field } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { TopBar } from '@/components/TopBar';
import { today } from '@/dates';
import { text } from '@/en';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.expense;
const types = expenseTypes.map((value) => ({ value, title: words.types[value] }));
const paidOptions = [
  { value: 'yes', title: words.yes },
  { value: 'later', title: words.later },
] as const;

const getChoices = () => Promise.all([getProjects(), getSuppliers()]);

export default function AddExpense() {
  const { project: asked } = useLocalSearchParams<{ project?: string }>();
  const { data, failed, load } = useLoad(getChoices);
  const [chosen, setChosen] = useState(asked);
  const [amount, setAmount] = useState<number | null>(null);
  const [type, setType] = useState<ExpenseType>();
  const [paid, setPaid] = useState<'yes' | 'later'>('yes');
  const [supplierId, setSupplierId] = useState<string>();
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today());
  const saving = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} />;

  const [projects, suppliers] = data;
  const project = projects.find((one) => one.id === chosen) ?? projects[0];
  const later = paid === 'later';
  const missing = !project ? text.work.none : !amount ? text.needAmount : !type ? words.needType : later && !supplierId && words.needSupplier;
  const close = () => {
    showToast(text.saved);
    router.back();
  };
  const save = () => amount && type && project && saving.run(() => saveExpense({ projectId: project.id, type, amount, date, note: note.trim(), supplierId: later ? supplierId : undefined }), close);

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onPress={save} />}>
      <LeaveGuard when={(amount !== null || note !== '') && !saving.busy} />
      <AmountInput label={text.amount} value={amount} onChange={setAmount} />
      <Choices label={words.type} options={types} value={type} onChange={setType} />
      <Select label={text.project} options={projects.map(({ id, name }) => ({ value: id, title: name }))} value={project?.id} onChange={setChosen} />
      <Choices label={words.paid} options={paidOptions} value={paid} onChange={setPaid} />
      {later && <Select label={words.supplier} placeholder={suppliers.length ? words.choose : text.people.none} options={suppliers.map(({ id, name, place }) => ({ value: id, title: name, note: place }))} value={supplierId} onChange={setSupplierId} />}
      <DayPicker label={text.date} value={date} onChange={setDate} />
      <Field label={text.noteOptional} placeholder={words.noteExample} value={note} onChangeText={setNote} maxLength={200} />
    </Screen>
  );
}
