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
import { addDays, today } from '@/dates';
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

const dueOptions = [7, 15, 30].map((days) => ({ value: days, title: text.ask.days(days) }));

const getChoices = () => Promise.all([getProjects(), getSuppliers()]);

export default function AddExpense() {
  const { project: asked } = useLocalSearchParams<{ project?: string }>();
  const { data, failed, load } = useLoad(getChoices);
  const [chosen, setChosen] = useState(asked);
  const [amount, setAmount] = useState<number | null>(null);
  const [type, setType] = useState<ExpenseType>();
  const [paid, setPaid] = useState<'yes' | 'later'>('yes');
  const [supplierId, setSupplierId] = useState<string>();
  const [before, setBefore] = useState<string[]>(); // the suppliers there were when a new one was added
  const [days, setDays] = useState(15);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today());
  const saving = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} />;

  const [projects, suppliers] = data;
  const project = projects.find((one) => one.id === chosen) ?? projects[0];
  const later = paid === 'later';
  // A supplier added from here is chosen when this page is back
  const supplier = supplierId ?? (before && suppliers.find((one) => !before.includes(one.id))?.id);
  const addSupplier = () => {
    setBefore(suppliers.map((one) => one.id));
    setSupplierId(undefined);
    router.push('/new-person?type=supplier');
  };
  const missing = !project ? text.work.none : !amount ? text.needAmount : !type ? words.needType : later && !supplier && words.needSupplier;
  const close = () => {
    showToast(text.saved);
    router.back();
  };
  const save = () => amount && type && project && saving.run(() => saveExpense({ projectId: project.id, type, amount, date, note: note.trim(), bill: later && supplier ? { supplierId: supplier, dueOn: addDays(today(), days) } : undefined }), close);

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onPress={save} />}>
      <LeaveGuard when={(amount !== null || note !== '') && !saving.busy} />
      <AmountInput label={text.amount} value={amount} onChange={setAmount} />
      <Choices label={words.type} options={types} value={type} onChange={setType} />
      <Select label={text.project} options={projects.map(({ id, name }) => ({ value: id, title: name }))} value={project?.id} onChange={setChosen} />
      <Choices label={words.paid} options={paidOptions} value={paid} onChange={setPaid} />
      {later && <Select label={words.supplier} placeholder={words.choose} add={{ title: words.addSupplier, onPress: addSupplier }} options={suppliers.map(({ id, name, place }) => ({ value: id, title: name, note: place }))} value={supplier} onChange={setSupplierId} />}
      {later && <Choices label={words.when} options={dueOptions} value={days} onChange={setDays} />}
      <DayPicker label={text.date} value={date} onChange={setDate} />
      <Field label={text.noteOptional} placeholder={words.noteExample} value={note} onChangeText={setNote} maxLength={200} />
    </Screen>
  );
}
