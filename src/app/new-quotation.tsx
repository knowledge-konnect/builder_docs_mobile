import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type Charge, costOf, type Discount, getQuotationForm, isChanged, type QuotationData, type QuotationForm, saveQuotation, type Stage, totalsOf, type Work } from '@/api/quotations';
import { AmountInput } from '@/components/AmountInput';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { DayField } from '@/components/DayField';
import { Field } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { IconButton } from '@/components/IconButton';
import { LeaveGuard } from '@/components/LeaveGuard';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { addDays } from '@/dates';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { PlusIcon, XIcon } from '@/icons';
import { states } from '@/states';
import { box, colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.newQuotation;
const usualRates = [0, 5, 18];
const taxOptions = [...usualRates.map((rate) => ({ value: rate, title: rate ? `${rate}%` : words.noGst })), { value: -1, title: words.otherTax }];
const discounts: Discount[] = ['None', 'Percentage', 'Fixed Amount'];
// Same lists as the website
const floorNames = ['Ground Floor Only', 'G+1', 'G+2', 'G+3', 'G+4', 'G+5'];
const areaUnits = ['Sq.ft', 'Sq.m', 'Sq.yd'];

const rounded = (amount: number) => Math.round(amount * 100) / 100;
// Digits and one dot
const toNumber = (typed: string) => Number(typed.replace(/[^\d.]/g, '')) || 0;
// A name that is not in the list any more is still shown
const withOld = (names: string[], now: string) => [...names, ...(now && !names.includes(now) ? [now] : [])].map((name) => ({ value: name, title: name }));

// A new quotation, or with edit the one with that id. With version, a changed copy of that accepted one. customer is a contact's id.
// Questions, materials and what is included are on the website, and stay as they are.
export default function NewQuotation() {
  const { customer, edit, version } = useLocalSearchParams<{ customer?: string; edit?: string; version?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getQuotationForm(version ?? edit, customer, !!version), [edit, customer, version]));
  if (!data || failed) return <Loading failed={failed} retry={load} title={edit ? words.edit : words.title} />;
  return <Form data={data} />;
}

function Form({ data }: { data: QuotationData }) {
  // What was there when the form opened. The customers can load again, after one is added.
  const [opened] = useState(data);
  const [typed, setForm] = useState(opened.form);
  const [open, setOpen] = useState<number>(); // the work that is open. items.length is a new one.
  const [otherTax, setOtherTax] = useState(opened.form.taxOn && !(usualRates.includes(opened.form.taxRate) && /gst/i.test(opened.form.taxName)));
  const newCustomer = useAdded(data.customers.map((one) => one.id));
  const saving = useSave();
  const drafting = useSave();
  const { row, types } = opened;
  const canDraft = !row || row.status === 'Draft';
  const isNew = !row || !!opened.versionOf;

  const form: QuotationForm = { ...typed, customerId: newCustomer.added ?? typed.customerId };
  const set = (change: Partial<QuotationForm>) => setForm({ ...form, ...change });
  const field = (name: 'project' | 'place' | 'city' | 'terms' | 'notes' | 'taxName') => ({ label: words[name], value: form[name], onChangeText: (value: string) => set({ [name]: value }) });
  const { items, charges, parts } = form;
  const totals = totalsOf(form);
  const percent = rounded(parts.reduce((sum, one) => sum + one.percent, 0));

  const wrongDiscount = totals.off > totals.before || (form.discountType === 'Percentage' && (form.discount ?? 0) > 100);
  const wrongValid = form.validUntil !== '' && form.validUntil < form.date;
  const needCharge = charges.some((one) => !!one.amount && !one.name.trim());
  const missing = !form.customerId
    ? words.needCustomer
    : !form.project.trim()
      ? words.needName
      : !form.typeId && !(row && !opened.form.typeId)
        ? words.needType
        : !items.some((one) => !one.note)
          ? words.needWork
          : needCharge
            ? words.needCharge
            : wrongDiscount
              ? words.wrongDiscount
              : form.taxOn && form.taxRate > 100
                ? words.wrongTax
                : form.taxOn && form.taxRate > 0 && !form.taxName.trim()
                  ? words.needTax
                  : !form.validUntil
                    ? words.needValid
                    : wrongValid
                      ? words.wrongValid
                      : parts.some((one) => one.percent > 0 && !one.name.trim())
                        ? words.needPart
                        : percent !== 100 && words.partsNot100(percent);

  const save = (draft: boolean) =>
    (draft ? drafting : saving).run(
      () => saveQuotation(form, opened, draft),
      (id) => {
        showToast(text.saved);
        if (!isNew) router.back();
        else router.replace(`/quotation/${id}`);
      },
    );
  const changePart = (at: number, change: Partial<Stage>) => set({ parts: parts.map((one, i) => (i === at ? { ...one, ...change } : one)) });
  const changeCharge = (at: number, change: Partial<Charge>) => set({ charges: charges.map((one, i) => (i === at ? { ...one, ...change } : one)) });
  const closeWork = (next: Work[]) => {
    set({ items: next });
    setOpen(undefined);
  };

  const workRow = (one: Work, i: number) => ({
    key: String(i),
    title: one.name,
    note: one.note ? words.note : [one.quantity, one.unit, '×', rupees(one.rate)].filter(Boolean).join(' '),
    right: one.note ? undefined : <Text size="strong">{rupees(costOf(one))}</Text>,
    onPress: () => setOpen(i),
  });
  const groups = form.sections.map((section, at) => ({ title: section.title, rows: items.map(workRow).filter((_, i) => items[i].section === at) })).filter((one) => one.rows.length > 0);
  const hasMore = !!row && (row.document_specifications.length > 0 || row.document_inclusions.length > 0 || row.document_exclusions.length > 0);

  return (
    <Screen
      header={<TopBar title={opened.versionOf ? text.quotation.newVersion : row ? words.edit : words.title} note={opened.number} />}
      footer={
        <View>
          <SaveFooter saving={{ busy: saving.busy, problem: saving.problem || drafting.problem }} title={words.save} missing={missing} onPress={() => !drafting.busy && save(false)} />
          {canDraft && form.customerId !== '' && !wrongDiscount && <Button title={words.saveDraft} kind="link" busy={drafting.busy} disabled={saving.busy} onPress={() => save(true)} />}
        </View>
      }
    >
      <LeaveGuard when={isChanged(form, opened) && !saving.busy && !drafting.busy} />
      <Group>
        <Select
          label={words.customer}
          placeholder={words.needCustomer}
          add={{
            title: words.addCustomer,
            onPress: (name) => {
              setForm(form);
              newCustomer.watch();
              router.push(`/new-person?type=customer&name=${encodeURIComponent(name)}`);
            },
          }}
          options={data.customers.map((one) => ({ value: one.id, title: one.name, note: one.phone }))}
          value={form.customerId}
          onChange={(customerId) => {
            newCustomer.stop();
            setForm({ ...form, customerId });
          }}
        />
        <Field {...field('project')} placeholder={words.example} autoCapitalize="words" />
        <Select label={words.type} placeholder={words.needType} options={types.map((one) => ({ value: one.id, title: one.name }))} value={form.typeId} onChange={(typeId) => set({ typeId })} />
      </Group>

      <Section title={words.work}>
        {groups.map(({ title, rows }, i) => (
          <View key={i} style={{ gap: space.xs }}>
            {form.sections.length > 1 && (
              <Text size="small" color={colors.muted}>
                {title}
              </Text>
            )}
            <List rows={rows} />
          </View>
        ))}
        <Button title={words.addWork} kind="outline" icon={PlusIcon} onPress={() => setOpen(items.length)} />
      </Section>

      <Group>
        <Choices
          label={words.gst}
          options={taxOptions}
          value={otherTax ? -1 : form.taxOn ? form.taxRate : 0}
          onChange={(rate) => {
            setOtherTax(rate < 0);
            set(rate < 0 ? { taxOn: true, taxRateId: null } : { taxOn: rate > 0, taxName: 'GST', taxRate: rate, taxRateId: null });
          }}
        />
        {otherTax && <Field {...field('taxName')} />}
        {otherTax && <NumberField label={words.taxRate} value={form.taxRate} onChange={(taxRate) => set({ taxRate: taxRate ?? 0, taxRateId: null })} />}
      </Group>

      <View style={styles.totals}>
        {(totals.off > 0 || totals.tax > 0 || totals.extra > 0) && (
          <>
            <Line name={words.work} amount={totals.work} />
            {totals.extra > 0 && <Line name={words.charges} amount={totals.extra} />}
            {totals.off > 0 && <Line name={words.discount} amount={-totals.off} />}
            {totals.tax > 0 && <Line name={`${form.taxName.replace(/\s*\d+(\.\d+)?\s*%\s*$/, '')} ${form.taxRate}%`} amount={totals.tax} />}
          </>
        )}
        <View style={styles.line}>
          <Text size="strong" style={{ flex: 1 }}>
            {words.total}
          </Text>
          <Text size="heading">{rupees(totals.total)}</Text>
        </View>
      </View>

      <Section title={words.plan}>
        <Group>
          {parts.map((part, i) => (
            <View key={i} style={styles.charge}>
              <View style={{ flex: 1 }}>
                <Field label={words.part} value={part.name} onChangeText={(name) => changePart(i, { name })} />
              </View>
              <View style={{ width: 84 }}>
                <NumberField label={words.percent} value={part.percent} onChange={(value) => changePart(i, { percent: Math.min(100, value ?? 0) })} />
              </View>
              {parts.length > 1 && <IconButton icon={XIcon} label={words.removePart(part.name)} color={colors.muted} onPress={() => set({ parts: parts.filter((_, at) => at !== i) })} />}
            </View>
          ))}
          <Button title={words.addPart} kind="link" icon={PlusIcon} onPress={() => set({ parts: [...parts, { name: '', percent: Math.max(0, rounded(100 - percent)) }] })} />
        </Group>
        {percent !== 100 && <Text color={colors.red}>{words.partsNot100(percent)}</Text>}
      </Section>

      <Section title={text.moreDetails}>
        <Group>
          <Fold title={words.charges} shows={totals.extra ? rupees(totals.extra) : undefined} wrong={needCharge}>
            {charges.map((charge, i) => (
              <View key={i} style={styles.charge}>
                <View style={{ flex: 1 }}>
                  <Field label={words.charge} placeholder={words.chargeExample} value={charge.name} onChangeText={(name) => changeCharge(i, { name })} error={charge.amount && !charge.name.trim() ? words.needCharge : undefined} />
                </View>
                <View style={{ width: 130 }}>
                  <AmountInput label={text.amount} value={charge.amount} onChange={(amount) => changeCharge(i, { amount })} />
                </View>
                <IconButton icon={XIcon} label={words.removePart(charge.name)} color={colors.muted} onPress={() => set({ charges: charges.filter((_, at) => at !== i) })} />
              </View>
            ))}
            <Button title={words.addCharge} kind="link" icon={PlusIcon} onPress={() => set({ charges: [...charges, { name: '', amount: null }] })} />
          </Fold>
          <Fold title={words.discount} shows={totals.off ? rupees(totals.off) : undefined} wrong={wrongDiscount}>
            <Choices options={discounts.map((value) => ({ value, title: words.discounts[value] }))} value={form.discountType} onChange={(discountType) => set({ discountType, discount: null })} />
            {form.discountType === 'Percentage' && <NumberField label={words.discountPercent} value={form.discount} onChange={(discount) => set({ discount })} error={wrongDiscount ? words.wrongDiscount : undefined} />}
            {form.discountType === 'Fixed Amount' && <AmountInput label={words.discountAmount} value={form.discount} onChange={(discount) => set({ discount })} />}
          </Fold>
          <Fold title={words.site} shows={[form.place, form.city, form.floors].filter(Boolean).join(', ')}>
            <Field {...field('place')} autoCapitalize="words" />
            <Field {...field('city')} autoCapitalize="words" />
            <Select label={words.state} placeholder={text.personForm.chooseState} options={withOld(states, form.state)} value={form.state} onChange={(state) => set({ state })} />
            <Select label={words.floors} placeholder={text.expense.choose} options={withOld(floorNames, form.floors)} value={form.floors} onChange={(floors) => set({ floors })} />
            <NumberField label={words.area} value={form.area ? Number(form.area) : null} onChange={(area) => set({ area: area ? String(area) : '' })} />
            {form.area !== '' && <Select label={words.areaUnit} options={withOld(areaUnits, form.areaUnit)} value={form.areaUnit} onChange={(areaUnit) => set({ areaUnit })} />}
          </Fold>
          <Fold title={words.dates} shows={form.validUntil ? `${words.valid} ${dayWithYear(form.validUntil)}` : undefined} wrong={wrongValid}>
            <DayField label={words.date} value={form.date} onChange={(date) => set({ date })} />
            <DayField label={words.valid} value={form.validUntil} onChange={(validUntil) => set({ validUntil })} quick={[15, 30, 60].map((days) => ({ title: words.inDays(days), day: addDays(form.date, days) }))} error={wrongValid ? words.wrongValid : undefined} />
          </Fold>
          <Fold title={words.terms} shows={words.termsCount(form.terms.split('\n').filter((one) => one.trim()).length)}>
            <Field {...field('terms')} hint={words.termsNote} multiline scrollEnabled={false} />
          </Fold>
          <Fold title={words.notes} shows={form.notes}>
            <Field {...field('notes')} multiline />
          </Fold>
        </Group>
      </Section>
      {hasMore && (
        <Text size="small" color={colors.muted}>
          {words.kept}
        </Text>
      )}

      <Sheet title={open === items.length ? words.addWork : words.changeWork} open={open !== undefined} close={() => setOpen(undefined)}>
        {open !== undefined && <WorkForm item={items[open]} section={form.sections.length - 1} save={(item) => closeWork([...items.slice(0, open), item, ...items.slice(open + 1)])} remove={() => closeWork(items.filter((_, i) => i !== open))} />}
      </Sheet>
    </Screen>
  );
}

const Line = ({ name, amount }: { name: string; amount: number }) => (
  <View style={styles.line}>
    <Text color={colors.muted} style={{ flex: 1 }}>
      {name}
    </Text>
    <Text>{amount < 0 ? `-${rupees(-amount)}` : rupees(amount)}</Text>
  </View>
);

// Keeps what was typed, like "12." on the way to 12.5
function NumberField({ label, value, onChange, error }: { label: string; value: number | null; onChange: (value: number | null) => void; error?: string }) {
  const [typed, setTyped] = useState(value ? String(value) : '');
  const shown = toNumber(typed) === (value ?? 0) ? typed : String(value);
  return (
    <Field
      label={label}
      value={shown}
      onChangeText={(next) => {
        setTyped(next);
        onChange(toNumber(next) || null);
      }}
      keyboardType="decimal-pad"
      error={error}
    />
  );
}

function WorkForm({ item, section, save, remove }: { item?: Work; section: number; save: (item: Work) => void; remove: () => void }) {
  const [name, setName] = useState(item?.name ?? '');
  const [quantity, setQuantity] = useState(item ? String(item.quantity) : '');
  const [unit, setUnit] = useState(item?.unit ?? '');
  const [rate, setRate] = useState(item ? String(item.rate) : '');
  const typed: Work = { ...(item ?? { section }), name: name.trim(), quantity: toNumber(quantity), unit: unit.trim(), rate: toNumber(rate), ...(item && unit.trim() !== item.unit && { unitId: null }) };
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Group>
        <Field label={item?.note ? words.note : words.name} value={name} onChangeText={setName} placeholder={words.nameExample} />
      </Group>
      {!item?.note && (
        <>
          <View style={styles.part}>
            <View style={{ flex: 1 }}>
              <Field label={words.quantity} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label={words.unit} value={unit} onChangeText={setUnit} placeholder={words.unitExample} autoCapitalize="none" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label={words.rate} value={rate} onChangeText={setRate} keyboardType="decimal-pad" />
            </View>
          </View>
          <View style={[styles.totals, styles.line]}>
            <Text style={{ flex: 1 }}>{text.amount}</Text>
            <Text size="heading">{rupees(costOf(typed))}</Text>
          </View>
        </>
      )}
      <Button title={text.done} disabled={!typed.name || (!item?.note && (!typed.quantity || !typed.rate))} onPress={() => save(typed)} />
      {item && <Button title={words.remove} kind="danger" onPress={remove} />}
    </View>
  );
}

const styles = StyleSheet.create({
  totals: { ...box, gap: space.xs, padding: 16, backgroundColor: colors.soft },
  line: { flexDirection: 'row', alignItems: 'center' },
  part: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s },
  charge: { flexDirection: 'row', alignItems: 'center' },
});
