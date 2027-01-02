import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { changePayment, getPayers, getReceipt, type Payer, payerOption, type PaymentForm, savePayment } from '@/api/money';
import { AmountInput } from '@/components/AmountInput';
import { DayField, paidDays } from '@/components/DayField';
import { Field, type FieldRef } from '@/components/Field';
import { FullAmount } from '@/components/FullAmount';
import { Fold, Group } from '@/components/Group';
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
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.payment;

// Money from a customer. from is a payer's id, or a project's with the id of the customer. With edit, it changes the payment with that id.
export default function PaymentReceived() {
  const { from = '', customer, edit } = useLocalSearchParams<{ from?: string; customer?: string; edit?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => Promise.all([getPayers(), edit ? getReceipt(edit) : undefined]), [edit]));
  const title = edit ? words.edit : words.title;
  if (!data || failed) return <Loading failed={failed} retry={load} title={title} />;
  const [payers, receipt] = data;
  // With more than one buyer in a project, the person has to choose who paid
  const near = payers.filter((one) => one.id === from || (one.projectId === from && (!customer || one.customerId === customer)));
  const payerId = from ? (near.length === 1 ? near[0].id : '') : (payers[0]?.id ?? '');
  return <Form payers={payers} first={receipt?.form ?? { payerId, amount: null, paidBy: 'upi', date: today(), reference: '', note: '', number: '' }} id={edit} />;
}

function Form({ payers, first, id }: { payers: Payer[]; first: PaymentForm; id?: string }) {
  const [before] = useState(first);
  const [typed, setForm] = useState(first);
  const newCustomer = useAdded(payers.flatMap((one) => one.contactId ?? []));
  const form = { ...typed, payerId: payers.find((one) => newCustomer.added && one.contactId === newCustomer.added)?.id ?? typed.payerId };
  const set = (change: Partial<PaymentForm>) => setForm({ ...form, ...change });
  const amountField = useRef<FieldRef>(null);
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
    <Screen header={<TopBar title={id ? words.edit : words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={!form.amount ? text.needAmount : !id && !payer && words.needFrom} onMissing={!form.amount ? () => amountField.current?.focus() : undefined} onPress={save} />}>
      <LeaveGuard when={JSON.stringify({ ...form, payerId: '' }) !== JSON.stringify({ ...before, payerId: '' }) && !saving.busy} />
      <AmountInput ref={amountField} label={text.amount} value={form.amount} onChange={(amount) => set({ amount })} />
      {!id && payer && <FullAmount title={payer.name} note={payer.amount ? words.toCollect(rupees(payer.amount)) : words.nothingToCollect} onPress={payer.amount ? () => set({ amount: payer.amount }) : undefined} />}
      <Group>
        <Select
          label={words.from}
          placeholder={words.needFrom}
          recent="payer"
          options={payers.map(payerOption)}
          value={form.payerId}
          onChange={(payerId) => {
            newCustomer.stop();
            set({ payerId, ...(!id && { amount: null }) });
          }}
          add={{
            title: words.addCustomer,
            onPress: (name) => {
              setForm(form);
              newCustomer.watch();
              router.push(`/new-person?type=customer&name=${encodeURIComponent(name)}`);
            },
          }}
        />
        <PaidByChoices label={words.how} value={form.paidBy} onChange={(paidBy) => set({ paidBy })} />
        {form.paidBy === 'cheque' && <Field label={text.chequeNumber} value={form.reference} onChangeText={(reference) => set({ reference })} autoCapitalize="characters" autoCorrect={false} keyboardType="number-pad" maxLength={100} />}
        <DayField label={text.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
        <Fold title={words.more} shows={[form.paidBy !== 'cheque' && form.reference, form.note].filter(Boolean).join(', ')}>
          {form.paidBy !== 'cheque' && <Field label={words.reference} placeholder={words.referenceExample} value={form.reference} onChangeText={(reference) => set({ reference })} autoCapitalize="characters" autoCorrect={false} maxLength={100} />}
          <Field label={text.note} value={form.note} onChangeText={(note) => set({ note })} maxLength={500} />
          <Field label={words.number} placeholder={words.numberNote} value={form.number} onChangeText={(number) => set({ number })} autoCapitalize="characters" autoCorrect={false} maxLength={50} />
        </Fold>
      </Group>
    </Screen>
  );
}
