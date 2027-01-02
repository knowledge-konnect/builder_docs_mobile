import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { getInvoiceForm, type InvoiceData, type InvoiceForm, saveInvoice } from '@/api/invoices';
import { payerOption } from '@/api/money';
import { AmountInput } from '@/components/AmountInput';
import { Button } from '@/components/Button';
import { DayField, paidDays } from '@/components/DayField';
import { Facts } from '@/components/Facts';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { addDays } from '@/dates';
import { text } from '@/en';
import { rupees } from '@/format';
import { colors } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.invoice;

// An invoice for any amount, or with edit a draft. from is a payer's id.
export default function NewInvoice() {
  const { edit, from } = useLocalSearchParams<{ edit?: string; from?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getInvoiceForm(edit, from), [edit, from]));
  const title = edit ? words.edit : words.add;
  if (!data || failed) return <Loading failed={failed} retry={load} title={title} />;
  return <Form data={data} />;
}

function Form({ data }: { data: InvoiceData }) {
  const [opened] = useState(data);
  const { id, form: before, fixed, gst } = opened;
  const { payers } = data; // it can load again, after a customer is added
  const [typed, setForm] = useState(before);
  const newCustomer = useAdded(payers.flatMap((one) => one.contactId ?? []));
  const form = { ...typed, payerId: payers.find((one) => newCustomer.added && one.contactId === newCustomer.added)?.id ?? typed.payerId };
  const set = (change: Partial<InvoiceForm>) => setForm({ ...form, ...change });
  const amountField = useRef<FieldRef>(null);
  const saving = useSave();
  const drafting = useSave();
  const wrongDue = form.dueOn !== '' && form.dueOn < form.date;
  const wrongPlace = gst && !/^\d{2}$/.test(form.place);
  const missing = !form.amount ? text.needAmount : !form.payerId ? words.needCustomer : wrongDue ? words.wrongDue : wrongPlace && words.needPlace;
  const save = (draft: boolean) =>
    (draft ? drafting : saving).run(
      () => saveInvoice(form, { ...opened, payers }, draft),
      (saved) => {
        showToast(text.saved);
        if (id) router.back();
        else router.replace(`/invoice/${saved}`);
      },
    );
  return (
    <Screen
      header={<TopBar title={id ? words.edit : words.add} note={opened.number} />}
      footer={
        <View>
          <SaveFooter saving={{ busy: saving.busy, problem: saving.problem || drafting.problem }} title={words.make} missing={missing} onMissing={!form.amount ? () => amountField.current?.focus() : undefined} onPress={() => !drafting.busy && save(false)} />
          {!missing && <Button title={words.saveDraft} kind="link" busy={drafting.busy} disabled={saving.busy} onPress={() => save(true)} />}
        </View>
      }
    >
      <LeaveGuard when={JSON.stringify(form) !== JSON.stringify(before) && !saving.busy && !drafting.busy} />
      {fixed ? (
        <View style={{ gap: 8 }}>
          <Facts facts={[[text.amount, rupees(form.amount ?? 0)]]} />
          <Text size="small" color={colors.muted}>
            {words.amountFixed}
          </Text>
        </View>
      ) : (
        <AmountInput ref={amountField} label={text.amount} value={form.amount} onChange={(amount) => set({ amount })} />
      )}
      <Group>
        <Select
          label={words.from}
          placeholder={words.needCustomer}
          options={payers.map(payerOption)}
          value={form.payerId}
          onChange={(payerId) => {
            newCustomer.stop();
            set({ payerId });
          }}
          add={{
            title: text.payment.addCustomer,
            onPress: (name) => {
              setForm(form);
              newCustomer.watch();
              router.push(`/new-person?type=customer&name=${encodeURIComponent(name)}`);
            },
          }}
        />
        {!fixed && <Field label={words.work} placeholder={words.workExample} value={form.work} onChangeText={(work) => set({ work })} maxLength={300} />}
        <DayField label={words.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
        <DayField label={words.dueOn} value={form.dueOn} onChange={(dueOn) => set({ dueOn })} quick={[7, 15, 30].map((days) => ({ title: text.expense.days(days), day: addDays(form.date, days) }))} error={wrongDue ? words.wrongDue : undefined} optional />
        {gst && <Field label={words.place} value={form.place} onChangeText={(place) => set({ place: place.replace(/\D/g, '').slice(0, 2) })} keyboardType="number-pad" error={wrongPlace ? words.needPlace : undefined} />}
        <Fold title={words.notes} shows={form.notes}>
          <Field label={words.notes} value={form.notes} onChangeText={(notes) => set({ notes })} multiline />
        </Fold>
      </Group>
      <Text size="small" color={colors.muted}>
        {words.draftNote}
      </Text>
    </Screen>
  );
}
