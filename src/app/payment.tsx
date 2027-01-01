import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { type PaidBy, savePayment } from '@/api/money';
import { getProjects } from '@/api/projects';
import { AmountInput } from '@/components/AmountInput';
import { DayPicker } from '@/components/DayPicker';
import { FullAmount } from '@/components/FullAmount';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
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

// Money from a customer. The customer comes from the project.
export default function PaymentReceived() {
  const { project: asked } = useLocalSearchParams<{ project?: string }>();
  const { data: projects, failed, load } = useLoad(getProjects);
  const [chosen, setChosen] = useState(asked);
  const [amount, setAmount] = useState<number | null>(null);
  const [paidBy, setPaidBy] = useState<PaidBy>('upi');
  const [date, setDate] = useState(today());
  const saving = useSave();
  if (!projects || failed) return <Loading failed={failed} retry={load} />;

  const project = projects.find((one) => one.id === chosen) ?? projects[0];
  const save = () => amount && project && saving.run(() => savePayment({ projectId: project.id, amount, paidBy, date }), (id) => router.replace(`/receipt/${id}`));

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={!amount && text.needAmount} onPress={save} />}>
      <LeaveGuard when={amount !== null && !saving.busy} />
      <Select
        label={text.project}
        options={projects.map(({ id, name, customer }) => ({ value: id, title: name, note: customer }))}
        value={project?.id}
        onChange={(id) => {
          setChosen(id);
          setAmount(null);
        }}
      />
      {project && <FullAmount title={project.customer} note={project.toCollect ? words.toCollect(rupees(project.toCollect)) : words.nothingToCollect} onPress={project.toCollect ? () => setAmount(project.toCollect) : undefined} />}
      <AmountInput label={text.amount} value={amount} onChange={setAmount} />
      <PaidByChoices label={words.how} value={paidBy} onChange={setPaidBy} />
      <DayPicker label={text.date} value={date} onChange={setDate} />
    </Screen>
  );
}
