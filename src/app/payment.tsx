import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { changePayment, getPayers, getReceipt, type Payer, type PaymentForm, savePayment } from '@/api/money';
import { AmountInput } from '@/components/AmountInput';
import { DayField, paidDays } from '@/components/DayField';
import { Field } from '@/components/Field';
import { FullAmount } from '@/components/FullAmount';
import { Fold, Group } from '@/components/Group';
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
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.payment;

// Money from a customer. from is a payer's id. With edit, it changes the payment with that id.
export default function PaymentReceived() {
  const { from = '', edit } = useLocalSearchParams<{ from?: string; edit?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => Promise.all([getPayers(), edit ? getReceipt(edit) : undefined]), [edit]));
  const title = edit ? words.edit : words.title;
  if (!data || failed) return <Loading failed={failed} retry={load} title={title} />;
  const [payers, receipt] = data;
  if (!payers.length) {
    return (
      <Screen header={<TopBar title={title} />}>
        <Nothing picture title={words.nobody} />
      </Screen>
    );
  }
  const payerId = payers.some((one) => one.id === from) ? from : payers[0].id;
  return <Form payers={payers} first={receipt?.form ?? { payerId, amount: null, paidBy: 'upi', date: today(), reference: '', note: '', number: '' }} id={edit} />;
}

function Form({ payers, first, id }: { payers: Payer[]; first: PaymentForm; id?: string }) {
  const [before] = useState(first);
  const [form, setForm] = useState(first);
  const set = (change: Partial<PaymentForm>) => setForm({ ...form, ...change });
  const saving = useSave();
  const payer = payers.find((one) => one.id === form.payerId);
  const save = () => {
    if (!payer) return;
    if (!id) return saving.run(() => savePayment(form, payer), (saved) => router.replace(`/receipt/${saved}`));
    saving.run(
      () => changePayment(id, before, form, payers),
      () => {
        showToast(text.saved);
        router.back();
      },
    );
  };

  return (
    <Screen header={<TopBar title={id ? words.edit : words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={!form.amount && text.needAmount} onPress={save} />}>
      <LeaveGuard when={JSON.stringify({ ...form, payerId: '' }) !== JSON.stringify({ ...before, payerId: '' }) && !saving.busy} />
      <AmountInput label={text.amount} value={form.amount} onChange={(amount) => set({ amount })} />
      {!id && payer && <FullAmount title={payer.name} note={payer.amount ? words.toCollect(rupees(payer.amount)) : words.nothingToCollect} onPress={payer.amount ? () => set({ amount: payer.amount }) : undefined} />}
      <Group>
        <Select label={words.from} options={payers.map(({ id: value, name, project, projectId }) => (projectId ? { value, title: project, note: name } : { value, title: name, note: project }))} value={form.payerId} onChange={(payerId) => set({ payerId, ...(!id && { amount: null }) })} />
        <PaidByChoices label={words.how} value={form.paidBy} onChange={(paidBy) => set({ paidBy })} />
        <DayField label={text.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
        <Fold title={words.more} shows={[form.reference, form.note].filter(Boolean).join(', ')}>
          <Field label={words.reference} placeholder={words.referenceExample} value={form.reference} onChangeText={(reference) => set({ reference })} autoCapitalize="characters" autoCorrect={false} maxLength={100} />
          <Field label={text.note} value={form.note} onChangeText={(note) => set({ note })} maxLength={500} />
          <Field label={words.number} placeholder={words.numberNote} value={form.number} onChangeText={(number) => set({ number })} autoCapitalize="characters" autoCorrect={false} maxLength={50} />
        </Fold>
      </Group>
    </Screen>
  );
}
