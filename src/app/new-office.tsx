import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { changeOffice, getOfficeExpense, getOfficeTypes, type OfficeForm, type OfficeType, saveOffice } from '@/api/office';
import { AmountInput } from '@/components/AmountInput';
import { Choices } from '@/components/Choices';
import { DayField, paidDays } from '@/components/DayField';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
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
const empty = (): OfficeForm => ({ type: '', amount: null, date: today(), paid: true, paidBy: 'upi', paidOn: '', paidTo: '', number: '', note: '', more: '' });

// With edit, it changes the office expense with that id
export default function NewOffice() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => Promise.all([getOfficeTypes(), edit ? getOfficeExpense(edit) : undefined]), [edit]));
  if (!data || failed) return <Loading failed={failed} retry={load} title={edit ? words.edit : words.add} />;
  const [types, expense] = data;
  return <Form types={types.length ? types : [{ name: words.other }]} first={expense?.form ?? empty()} id={edit} />;
}

function Form({ types, first, id }: { types: OfficeType[]; first: OfficeForm; id?: string }) {
  const [before, setBefore] = useState(first);
  const [form, setForm] = useState(first);
  const [reason, setReason] = useState('');
  const set = (change: Partial<OfficeForm>) => setForm({ ...form, ...change });
  const amountField = useRef<FieldRef>(null);
  const saving = useSave();
  const changed = JSON.stringify(form) !== JSON.stringify(before);
  const needsReason = !!id && before.paid;
  const missing = !form.amount ? text.needAmount : !form.type ? words.needWhat : needsReason && changed && !reason.trim() && words.needReason;
  const names = [...types.map((one) => one.name), ...(form.type && !types.some((one) => one.name === form.type) ? [form.type] : [])];
  const save = (another = false) =>
    saving.run(
      async () => (id ? changed && changeOffice(id, before, form, types, reason.trim()) : saveOffice(form, types)),
      () => {
        showToast(another ? text.savedNext : text.saved);
        if (!another) return router.back();
        // What it was for, the day and how it was paid stay
        const fresh: OfficeForm = { ...form, amount: null, paidTo: '', number: '', note: '', more: '' };
        setBefore(fresh);
        setForm(fresh);
        saving.stop();
        amountField.current?.focus();
      },
    );

  return (
    <Screen header={<TopBar title={id ? words.edit : words.add} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onMissing={!form.amount ? () => amountField.current?.focus() : undefined} onPress={() => save()} another={id ? undefined : () => save(true)} />}>
      <LeaveGuard when={changed && !saving.busy} />
      <AmountInput ref={amountField} label={text.amount} value={form.amount} onChange={(amount) => set({ amount })} />
      <Group>
        <Select label={words.what} recent="office type" placeholder={words.choose} options={names.map((name) => ({ value: name, title: name }))} value={form.type} onChange={(type) => set({ type })} />
        <Choices label={words.isPaid} options={[{ value: 'yes', title: words.paid }, { value: 'no', title: words.unpaid }]} value={form.paid ? 'yes' : 'no'} onChange={(value) => set({ paid: value === 'yes' })} />
        {form.paid && <PaidByChoices label={words.how} value={form.paidBy} onChange={(paidBy) => set({ paidBy })} />}
        <DayField label={text.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
        <Field label={text.note} value={form.note} onChangeText={(note) => set({ note })} maxLength={200} />
        <Fold title={words.more} shows={[form.paidTo, form.number, form.more].filter(Boolean).join(', ')}>
          <Field label={words.paidTo} placeholder={words.paidToExample} value={form.paidTo} onChangeText={(paidTo) => set({ paidTo })} autoCapitalize="words" maxLength={200} />
          <Field label={words.number} value={form.number} onChangeText={(number) => set({ number })} autoCapitalize="characters" autoCorrect={false} maxLength={120} />
          {form.paid && <DayField label={words.paidOn} value={form.paidOn || form.date} onChange={(paidOn) => set({ paidOn })} {...paidDays()} />}
          <Field label={words.notes} value={form.more} onChangeText={(more) => set({ more })} multiline maxLength={1000} />
        </Fold>
      </Group>
      {needsReason && changed && (
        <Group>
          <Field label={words.reason} placeholder={text.reasonExample} value={reason} onChangeText={setReason} maxLength={200} />
        </Group>
      )}
      <Text size="small" color={colors.muted}>
        {words.note}
      </Text>
    </Screen>
  );
}
