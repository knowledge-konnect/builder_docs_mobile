import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { getInvoiceForm, type InvoiceData, type InvoiceForm, type InvoiceItem, invoiceSums, newItem, saveInvoice } from '@/api/invoices';
import { payerOption } from '@/api/money';
import { AmountInput } from '@/components/AmountInput';
import type { Discount } from '@/api/quotations';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { DayField, paidDays } from '@/components/DayField';
import { Facts } from '@/components/Facts';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { InvoiceItemForm } from '@/components/InvoiceItemForm';
import { LeaveGuard } from '@/components/LeaveGuard';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { NumberField } from '@/components/NumberField';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { Totals } from '@/components/Totals';
import { addDays } from '@/dates';
import { type Draft, useKeepDraft, WithDraft } from '@/drafts';
import { text } from '@/en';
import { rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { gstCodes } from '@/states';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.invoice;
const mixed = -1;
const discounts: Discount[] = ['None', 'Percentage', 'Fixed Amount'];
const places = Object.entries(gstCodes).map(([title, value]) => ({ value, title }));

// An invoice for one amount or for several works, with or without GST. With edit, a draft. from is a payer's id.
export default function NewInvoice() {
  const { edit, from } = useLocalSearchParams<{ edit?: string; from?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getInvoiceForm(edit, from), [edit, from]));
  const title = edit ? words.edit : words.add;
  if (!data || failed) return <Loading failed={failed} retry={load} title={title} />;
  return (
    <WithDraft<InvoiceForm> name={`invoice ${edit ?? 'new'}`} stamp={edit && JSON.stringify(data.form)} about={({ items }) => items.map((one) => one.name || (one.rate ? rupees(one.rate) : '')).filter(Boolean).join(', ')}>
      {(draft) => <Form data={data} draft={draft} />}
    </WithDraft>
  );
}

function Form({ data, draft }: { data: InvoiceData; draft: Draft<InvoiceForm> }) {
  const [opened] = useState(data);
  const { id, form: before, fixed, companyState, usualGst } = opened;
  const { payers } = data; // it can load again, after a customer is added
  const [typed, setForm] = useState(draft.start ?? before);
  const newCustomer = useAdded(payers.flatMap((one) => one.contactId ?? []));
  const form = { ...typed, payerId: payers.find((one) => newCustomer.added && one.contactId === newCustomer.added)?.id ?? typed.payerId };
  const set = (change: Partial<InvoiceForm>) => setForm({ ...form, ...change });
  const changed = JSON.stringify(form) !== JSON.stringify(before);
  const clearDraft = useKeepDraft(draft, form, changed);
  const amountField = useRef<FieldRef>(null);
  const saving = useSave();
  const drafting = useSave();
  const wrongDue = form.dueOn !== '' && form.dueOn < form.date;
  const { items, gst } = form;
  const [first] = items;
  // A quick invoice asks one amount. More work, a quantity or different GST rates open the list.
  const [listed, setListed] = useState(items.length > 1 || first?.quantity !== 1);
  const [open, setOpen] = useState<number>(); // the work that is open. items.length is a new one.
  const blank = items.length === 1 && !first.name.trim() && !first.rate; // nothing typed yet
  const addWork = () => setOpen(blank ? 0 : items.length);
  const rates = new Set(items.map((one) => one.gst));
  const [isMixed, setMixed] = useState(rates.size > 1 || (gst && ![0, 5, 18].includes(first?.gst)));
  const list = listed || (gst && isMixed);
  const sums = invoiceSums(form, companyState);
  const wrongDiscount = sums.off > sums.work;
  const setItems = (next: InvoiceItem[]) => {
    set({ items: next });
    setOpen(undefined);
  };
  const noAmount = !fixed && !items.some((one) => one.quantity * (one.rate ?? 0) > 0);
  const missing = noAmount ? text.needAmount : !payers.some((one) => one.id === form.payerId) ? words.needCustomer : wrongDue ? words.wrongDue : fixed ? false : items.length > 1 && items.some((one) => !one.name.trim()) ? words.needNames : wrongDiscount ? text.newQuotation.wrongDiscount : gst && !/^\d{2}$/.test(form.place) && words.needPlace;
  const save = (draft: boolean) =>
    (draft ? drafting : saving).run(
      () => saveInvoice(form, { ...opened, payers }, draft),
      (saved) => {
        clearDraft();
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
          <SaveFooter saving={{ busy: saving.busy, problem: saving.problem || drafting.problem }} title={words.make} missing={missing} onMissing={noAmount ? (list ? addWork : () => amountField.current?.focus()) : undefined} onPress={() => !drafting.busy && save(false)} />
          {!missing && <Button title={words.saveDraft} kind="link" busy={drafting.busy} disabled={saving.busy} onPress={() => save(true)} />}
        </View>
      }
    >
      <LeaveGuard when={changed && !saving.busy && !drafting.busy} left={clearDraft} />
      {fixed ? (
        <View style={{ gap: 8 }}>
          <Facts facts={[[text.amount, rupees(opened.total)]]} />
          <Text size="small" color={colors.muted}>
            {words.amountFixed}
          </Text>
        </View>
      ) : list ? (
        <Section title={words.works}>
          <List
            rows={(blank ? [] : items).map((one, i) => ({
              key: String(i),
              title: one.name || words.work,
              note: [[one.quantity, one.unit, '×', rupees(one.rate ?? 0)].filter(Boolean).join(' '), gst && `GST ${one.gst}%`].filter(Boolean).join(', '),
              right: <Text size="strong">{rupees(sums.lines[i].total)}</Text>,
              onPress: () => setOpen(i),
            }))}
          />
          <Button title={text.newQuotation.addWork} kind="outline" icon={PlusIcon} onPress={addWork} />
        </Section>
      ) : (
        <AmountInput ref={amountField} label={gst ? words.beforeGst : text.amount} value={first.rate} onChange={(rate) => set({ items: [{ ...first, rate }] })} />
      )}
      <Group>
        <Select
          label={words.from}
          recent="payer"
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
        {!fixed && !list && <Field label={words.work} placeholder={words.workExample} value={first.name} onChangeText={(name) => set({ items: [{ ...first, name }] })} maxLength={300} />}
        {!fixed && !list && <Button title={words.addMore} kind="link" icon={PlusIcon} onPress={() => { setListed(true); if (blank) addWork(); }} />}
        {!fixed && companyState === '' && !gst && <Button title={words.addGst} kind="link" onPress={() => router.push('/settings')} />}
        {!fixed && (companyState !== '' || gst) && (
          <Choices
            label={words.gst}
            options={[{ value: 0, title: words.noGst }, { value: 5, title: '5%' }, { value: 18, title: '18%' }, { value: mixed, title: words.mixed }]}
            value={!gst ? 0 : isMixed ? mixed : first.gst}
            onChange={(rate) => {
              setMixed(rate === mixed);
              set({ gst: rate !== 0, ...(rate > 0 && { items: items.map((one) => ({ ...one, gst: rate })) }) });
            }}
          />
        )}
        <DayField label={words.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
        <DayField label={words.dueOn} value={form.dueOn} onChange={(dueOn) => set({ dueOn })} quick={[7, 15, 30].map((days) => ({ title: text.expense.days(days), day: addDays(form.date, days) }))} error={wrongDue ? words.wrongDue : undefined} optional />
        {!fixed && gst && (
          <Fold title={words.gstDetails} shows={places.find((one) => one.value === form.place)?.title ?? form.place} wrong={!form.place}>
            <Select label={words.placeName} placeholder={words.needPlace} options={places.some((one) => one.value === form.place) || !form.place ? places : [...places, { value: form.place, title: form.place }]} value={form.place} onChange={(place) => set({ place })} />
            {!list && <Field label={words.hsn} hint={words.hsnNote} value={first.hsn} onChangeText={(hsn) => set({ items: [{ ...first, hsn: hsn.replace(/\D/g, '').slice(0, 8) }] })} keyboardType="number-pad" />}
          </Fold>
        )}
        {!fixed && (
          <Fold title={text.newQuotation.discount} shows={sums.off ? rupees(sums.off) : undefined} wrong={wrongDiscount}>
            <Choices options={discounts.map((value) => ({ value, title: text.newQuotation.discounts[value] }))} value={form.discountType} onChange={(discountType) => set({ discountType, discount: null })} />
            {form.discountType === 'Percentage' && <NumberField label={text.newQuotation.discountPercent} value={form.discount} onChange={(discount) => set({ discount })} error={wrongDiscount ? text.newQuotation.wrongDiscount : undefined} />}
            {form.discountType === 'Fixed Amount' && <AmountInput label={text.newQuotation.discountAmount} value={form.discount} onChange={(discount) => set({ discount })} />}
          </Fold>
        )}
        <Fold title={words.notes} shows={form.notes}>
          <Field label={words.notes} value={form.notes} onChangeText={(notes) => set({ notes })} multiline />
        </Fold>
      </Group>
      {!fixed && !noAmount && (sums.taxes.length > 0 || sums.off > 0 || list) && (
        <Totals lines={[...(sums.off ? [{ name: text.newQuotation.discount, amount: -sums.off }] : []), ...(sums.taxes.length ? [{ name: words.beforeGst, amount: sums.before }, ...sums.taxes] : []), { name: text.newQuotation.total, amount: sums.total }]} />
      )}
      <Text size="small" color={colors.muted} style={{ paddingHorizontal: space.xs }}>
        {words.draftNote}
      </Text>
      <Sheet title={blank || open === items.length ? text.newQuotation.addWork : text.newQuotation.changeWork} open={open !== undefined} close={() => setOpen(undefined)}>
        {open !== undefined && (
          <InvoiceItemForm
            key={open}
            item={items[open] ?? newItem(items.at(-1)?.gst ?? usualGst, items.at(-1)?.hsn)}
            gst={gst}
            save={(item) => setItems([...items.slice(0, open), item, ...items.slice(open + 1)])}
            remove={items.length > 1 && open < items.length ? () => setItems(items.filter((_, i) => i !== open)) : undefined}
          />
        )}
      </Sheet>
    </Screen>
  );
}
