import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { type Charge, costOf, type Discount, getQuotationForm, isChanged, partAmounts, type QuotationData, type QuotationForm, saveQuotation, type Specification, type Stage, totalsOf, type Work } from '@/api/quotations';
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
import { NumberField } from '@/components/NumberField';
import { Pill } from '@/components/Pill';
import { Points } from '@/components/Points';
import { PartForm, SectionForm, WorkForm } from '@/components/QuotationSheets';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { Steps } from '@/components/Steps';
import { maxGrow, Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { addDays } from '@/dates';
import { type Draft, useKeepDraft, WithDraft } from '@/drafts';
import { text } from '@/en';
import { rupees, shortDay, wholeRupees } from '@/format';
import { CheckCircleIcon, FileTextIcon, PencilSimpleIcon, PlusIcon, XIcon } from '@/icons';
import { areaUnits, excluded, floorNames, included, materials } from '@/quotationLists';
import { sharePdf } from '@/sharePdf';
import { states } from '@/states';
import { box, colors, fonts, radius, space } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.newQuotation;
const usualRates = [0, 5, 18];
const taxOptions = [...usualRates.map((rate) => ({ value: rate, title: rate ? `${rate}%` : words.noGst })), { value: -1, title: words.otherTax }];
const discounts: Discount[] = ['None', 'Percentage', 'Fixed Amount'];
const last = words.steps.length - 1;

const rounded = (amount: number) => Math.round(amount * 100) / 100;
const linesIn = (typed: string) => typed.split('\n').filter((one) => one.trim()).length;
// A name that is not in the list any more is still shown
const withOld = (names: readonly string[], now: string) => [...names, ...(now && !names.includes(now) ? [now] : [])].map((name) => ({ value: name, title: name }));
const without = <T,>(list: T[], at: number) => list.filter((_, i) => i !== at);

// A new quotation, or with edit the one with that id. With version, a changed copy of that accepted one. customer is a contact's id.
// copy is a quotation to start from, for another customer.
// It asks the same as the website, in the same four steps.
export default function NewQuotation() {
  const { customer, edit, version, copy } = useLocalSearchParams<{ copy?: string; customer?: string; edit?: string; version?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getQuotationForm(version ?? edit, customer, !!version, copy), [edit, customer, version, copy]));
  if (!data || failed) return <Loading failed={failed} retry={load} title={edit ? words.edit : words.title} />;
  return (
    <WithDraft<Typed> name={`quotation ${edit ?? (version ? `version ${version}` : 'new')}`} stamp={edit && JSON.stringify(data.form)} about={({ form }) => [form.project, data.customers.find((one) => one.id === form.customerId)?.name].filter(Boolean).join(', ')}>
      {(draft) => <Form data={data} kept={draft} />}
    </WithDraft>
  );
}

// id and saved stop a second quotation, when the PDF was already opened and so a draft is on the server
type Saved = { form: QuotationForm; version: number };
type Typed = { form: QuotationForm; id: string; saved?: Saved };

type Open = { what: 'work' | 'section' | 'part'; at: number; section?: number }; // at the end of its list, it is a new one

function Form({ data, kept }: { data: QuotationData; kept: Draft<Typed> }) {
  // What was there when the form opened. The customers can load again, after one is added.
  const [opened] = useState(() => (kept.start ? { ...data, id: kept.start.id } : data));
  const [typed, setForm] = useState(kept.start?.form ?? opened.form);
  const [step, setStep] = useState(0);
  const [asked, setAsked] = useState(false); // Next was pressed while something was missing
  const [open, setOpen] = useState<Open>();
  const [draft, setDraft] = useState<Saved | undefined>(kept.start?.saved); // saved to see the PDF, with the form still open
  const [otherTax, setOtherTax] = useState(typed.taxOn && !(usualRates.includes(typed.taxRate) && /gst/i.test(typed.taxName)));
  const newCustomer = useAdded(data.customers.map((one) => one.id));
  const saving = useSave();
  const drafting = useSave();
  const sharing = useSave();
  const { row, types } = opened;
  const canDraft = !row || row.status === 'Draft';
  const isNew = !row || !!opened.versionOf;
  const busy = saving.busy || drafting.busy || sharing.busy;

  const form: QuotationForm = { ...typed, customerId: newCustomer.added ?? typed.customerId };
  const set = (change: Partial<QuotationForm>) => setForm({ ...form, ...change });
  const changed = isChanged(form, draft?.form ?? opened.form);
  const clearKept = useKeepDraft(kept, { form, id: opened.id, saved: draft }, changed);
  const field = (name: 'project' | 'place' | 'city' | 'terms' | 'notes' | 'taxName' | 'number' | 'privateNotes') => ({ label: words[name], value: form[name], onChangeText: (value: string) => set({ [name]: value }) });
  const { sections, items, charges, parts, specifications } = form;
  const totals = totalsOf(form);
  const percent = rounded(parts.reduce((sum, one) => sum + one.percent, 0));
  const amounts = partAmounts(parts, totals.total);
  const works = items.filter((one) => !one.note).length;
  // The first section shows from its first work on, because a small quotation does not need to know about sections
  const shownSections = sections.map((section, at) => ({ ...section, at, rows: items.map((item, i) => ({ item, i })).filter(({ item }) => item.section === at) })).filter((one) => sections.length > 1 || one.rows.length > 0);

  const wrongDiscount = totals.off > totals.before || (form.discountType === 'Percentage' && (form.discount ?? 0) > 100);
  const wrongValid = form.validUntil !== '' && form.validUntil < form.date;
  const needCharge = charges.some((one) => !!one.amount && !one.name.trim());
  // What each step still needs
  const missing = [
    !form.customerId ? words.needCustomer : !form.project.trim() ? words.needName : !form.typeId && !(row && !opened.form.typeId) ? words.needType : !form.validUntil ? words.needValid : wrongValid && words.wrongValid,
    !works ? words.needWork : needCharge ? words.needCharge : wrongDiscount ? words.wrongDiscount : form.taxOn && form.taxRate > 100 ? words.wrongTax : form.taxOn && form.taxRate > 0 && !form.taxName.trim() && words.needTax,
    parts.some((one) => one.percent > 0 && !one.name.trim()) ? words.needPart : percent !== 100 && words.partsNot100(percent),
    false,
  ];
  const needs = missing[step];

  const go = (to: number) => {
    setAsked(false);
    setStep(to);
  };
  const next = () => {
    if (needs) setAsked(true);
    else if (step < last) go(step + 1);
    else save();
  };
  const leave = ({ id }: { id: string }) => {
    clearKept();
    showToast(text.saved);
    if (!isNew) router.back();
    else router.replace(`/quotation/${id}`);
  };
  const save = () => saving.run(() => saveQuotation(form, opened, false, draft?.version), leave);
  const saveDraft = () => drafting.run(() => saveQuotation(form, opened, true, draft?.version), leave);
  // The server makes the PDF from what is saved
  const seePdf = () =>
    sharing.run(
      async () => {
        if (!draft || isChanged(form, draft.form)) {
          const { version } = await saveQuotation(form, opened, true, draft?.version);
          setDraft({ form, version });
        }
        return sharePdf('quotations', opened.id, `${text.quotation.title} ${form.project.trim()}`);
      },
      sharing.stop,
      words.pdfFailed,
    );
  const problem = saving.problem || drafting.problem || sharing.problem || (asked && needs) || '';

  const closeWith = (change: Partial<QuotationForm>) => {
    set(change);
    setOpen(undefined);
  };
  const saveSection = (at: number, title: string) => {
    // The first section has no work yet, so the new one takes its place
    if (at === sections.length && sections.length === 1 && !items.length) {
      set({ sections: [{ ...sections[0], title }] });
      setOpen({ what: 'work', at: 0, section: 0 });
    } else if (at === sections.length) {
      set({ sections: [...sections, { title }] });
      setOpen({ what: 'work', at: items.length, section: at });
    } else closeWith({ sections: sections.map((one, i) => (i === at ? { ...one, title } : one)) });
  };
  const removeSection = (at: number) => {
    const left = without(sections, at);
    closeWith({ sections: left.length ? left : [{ title: words.section }], items: items.filter((one) => one.section !== at).map((one) => (one.section > at ? { ...one, section: one.section - 1 } : one)) });
  };
  const changeCharge = (at: number, change: Partial<Charge>) => set({ charges: charges.map((one, i) => (i === at ? { ...one, ...change } : one)) });
  const changePart = (at: number, change: Partial<Stage>) => set({ parts: parts.map((one, i) => (i === at ? { ...one, ...change } : one)) });
  const changeSpecification = (at: number, change: Partial<Specification>) => set({ specifications: specifications.map((one, i) => (i === at ? { ...one, ...change } : one)) });

  const workRow = ({ item, i }: { item: Work; i: number }) => ({
    key: String(i),
    title: item.name,
    note: item.note ? words.note : [item.quantity, item.unit, '×', rupees(item.rate)].filter(Boolean).join(' '),
    right: item.note ? undefined : <Text size="strong">{rupees(costOf(item))}</Text>,
    onPress: () => setOpen({ what: 'work', at: i }),
  });

  const customerStep = () => (
    <>
      <Group>
        <Select
          label={words.customer}
          recent="customer"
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
      <Group>
        <Fold title={words.site} shows={[form.place, form.city, form.floors].filter(Boolean).join(', ')}>
          <Field {...field('place')} autoCapitalize="words" />
          <Field {...field('city')} autoCapitalize="words" />
          <Select label={words.state} placeholder={text.personForm.chooseState} options={withOld(states, form.state)} value={form.state} onChange={(state) => set({ state })} />
          <Select label={words.floors} placeholder={text.expense.choose} options={withOld(floorNames, form.floors)} value={form.floors} onChange={(floors) => set({ floors })} />
          <NumberField label={words.area} value={form.area ? Number(form.area) : null} onChange={(area) => set({ area: area ? String(area) : '' })} />
          {form.area !== '' && <Select label={words.areaUnit} options={withOld(areaUnits, form.areaUnit)} value={form.areaUnit} onChange={(areaUnit) => set({ areaUnit })} />}
        </Fold>
        <Fold title={words.dates} shows={form.validUntil ? words.until(shortDay(form.validUntil)) : undefined} wrong={wrongValid}>
          <Field {...field('number')} hint={row && !opened.versionOf ? undefined : words.numberNote} autoCapitalize="characters" autoCorrect={false} />
          <DayField label={words.date} value={form.date} onChange={(date) => set({ date })} />
          <DayField label={words.valid} value={form.validUntil} onChange={(validUntil) => set({ validUntil })} quick={[15, 30, 60].map((days) => ({ title: words.inDays(days), day: addDays(form.date, days) }))} error={wrongValid ? words.wrongValid : undefined} />
        </Fold>
      </Group>
      <Section title={words.materials}>
        <Text size="small" color={colors.muted}>
          {words.materialsNote}
        </Text>
        <Group>
          {materials.map(({ key: group, fields }) => {
            const filled = fields.filter(({ key }) => form.materials[key]?.trim()).length;
            return (
              <Fold key={group} title={words.materialGroups[group]} shows={filled ? words.filled(filled, fields.length) : undefined}>
                {fields.map((one) => {
                  const value = form.materials[one.key] ?? '';
                  const change = (name: string) => set({ materials: { ...form.materials, [one.key]: name } });
                  const label = words.materialNames[one.key];
                  return 'options' in one ? <Select key={one.key} label={label} placeholder={text.expense.choose} options={[...withOld(one.options, value), ...(value ? [{ value: '', title: words.notChosen }] : [])]} value={value || undefined} onChange={change} /> : <Field key={one.key} label={label} value={value} onChangeText={change} />;
                })}
              </Fold>
            );
          })}
        </Group>
      </Section>
    </>
  );

  const priceStep = () => (
    <>
      {shownSections.map(({ title, at, rows }) => (
        <View key={at} style={{ gap: space.xs }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${words.changeSection}: ${title}`} onPress={() => setOpen({ what: 'section', at })} style={({ pressed }) => [styles.section, pressed && { opacity: 0.6 }]}>
            <Text size="heading" style={{ flexShrink: 1 }}>
              {title || words.section}
            </Text>
            <PencilSimpleIcon size={18} color={colors.primaryText} />
            <Text size="strong" color={colors.muted} style={{ flex: 1, textAlign: 'right' }}>
              {rupees(rounded(rows.reduce((sum, { item }) => sum + (item.note ? 0 : costOf(item)), 0)))}
            </Text>
          </Pressable>
          {rows.length > 0 && <List rows={rows.map(workRow)} />}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <View style={{ flex: 1 }}>
          <Button title={words.addWork} kind="outline" icon={PlusIcon} onPress={() => setOpen({ what: 'work', at: items.length })} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={words.inSection} label={words.addSection} kind="outline" icon={PlusIcon} onPress={() => setOpen({ what: 'section', at: sections.length })} />
        </View>
      </View>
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
        <Fold title={words.charges} shows={totals.extra ? rupees(totals.extra) : undefined} wrong={needCharge}>
          {charges.map((charge, i) => (
            <View key={i} style={styles.line}>
              <View style={{ flex: 1 }}>
                <Field label={words.charge} placeholder={words.chargeExample} value={charge.name} onChangeText={(name) => changeCharge(i, { name })} error={charge.amount && !charge.name.trim() ? words.needCharge : undefined} />
              </View>
              <View style={{ width: 130 }}>
                <AmountInput label={text.amount} value={charge.amount} onChange={(amount) => changeCharge(i, { amount })} />
              </View>
              <IconButton icon={XIcon} label={words.removePart(charge.name)} color={colors.muted} onPress={() => set({ charges: without(charges, i) })} />
            </View>
          ))}
          <Button title={words.addCharge} kind="link" icon={PlusIcon} onPress={() => set({ charges: [...charges, { name: '', amount: null }] })} />
        </Fold>
        <Fold title={words.discount} shows={totals.off ? rupees(totals.off) : undefined} wrong={wrongDiscount}>
          <Choices options={discounts.map((value) => ({ value, title: words.discounts[value] }))} value={form.discountType} onChange={(discountType) => set({ discountType, discount: null })} />
          {form.discountType === 'Percentage' && <NumberField label={words.discountPercent} value={form.discount} onChange={(discount) => set({ discount })} error={wrongDiscount ? words.wrongDiscount : undefined} />}
          {form.discountType === 'Fixed Amount' && <AmountInput label={words.discountAmount} value={form.discount} onChange={(discount) => set({ discount })} />}
        </Fold>
      </Group>
      {totals.total !== totals.work && sums}
    </>
  );

  const paymentStep = () => (
    <>
      <View style={{ gap: space.s }}>
        <View style={styles.line}>
          <Text size="heading" accessibilityRole="header" style={{ flex: 1 }}>
            {words.plan}
          </Text>
          <Pill title={`${percent}%`} tone={percent === 100 ? 'good' : 'late'} />
        </View>
        <View style={[box, { overflow: 'hidden' }]}>
          {parts.map((part, i) => (
            <View key={i} style={[styles.part, i > 0 && { borderTopWidth: 1, borderColor: colors.line }]}>
              <Pressable accessibilityRole="button" accessibilityLabel={`${words.changePart}: ${part.name}`} onPress={() => setOpen({ what: 'part', at: i })} style={({ pressed }) => [styles.partName, pressed && { opacity: 0.6 }]}>
                <Text size="strong">{part.name || words.needPart}</Text>
                <Text size="small" color={colors.muted}>
                  {[rupees(amounts[i]), part.notes?.trim()].filter(Boolean).join(', ')}
                </Text>
              </Pressable>
              <PercentBox label={`${part.name} ${words.percent}`} value={part.percent} onChange={(value) => changePart(i, { percent: value })} />
            </View>
          ))}
        </View>
        {percent !== 100 && <Text color={colors.red}>{words.partsNot100(percent)}</Text>}
        <Button title={words.addPart} kind="outline" icon={PlusIcon} onPress={() => setOpen({ what: 'part', at: parts.length })} />
      </View>
      <Group>
        <Fold title={words.included} shows={shownPoints(linesIn(form.included))}>
          <Points label={words.included} hint={words.pointsNote} value={form.included} usual={included} onChange={(value) => set({ included: value })} />
        </Fold>
        <Fold title={words.excluded} shows={shownPoints(linesIn(form.excluded))}>
          <Points label={words.excluded} hint={words.pointsNote} value={form.excluded} usual={excluded} onChange={(value) => set({ excluded: value })} />
        </Fold>
        <Fold title={words.specifications} shows={shownPoints(specifications.length)}>
          {specifications.map((one, i) => (
            <View key={i}>
              <View style={styles.line}>
                <View style={{ flex: 1 }}>
                  <Field label={words.specification} placeholder={words.specificationExample} value={one.title} onChangeText={(title) => changeSpecification(i, { title })} />
                </View>
                <IconButton icon={XIcon} label={words.removePart(one.title)} color={colors.muted} onPress={() => set({ specifications: without(specifications, i) })} />
              </View>
              <Field label={words.details} value={one.description} onChangeText={(description) => changeSpecification(i, { description })} multiline scrollEnabled={false} />
            </View>
          ))}
          <Button title={words.addSpecification} kind="link" icon={PlusIcon} onPress={() => set({ specifications: [...specifications, { title: '', description: '' }] })} />
        </Fold>
        <Fold title={words.terms} shows={words.termsCount(linesIn(form.terms))}>
          <Field {...field('terms')} hint={words.termsNote} multiline scrollEnabled={false} />
        </Fold>
        <Fold title={words.notes} shows={form.notes}>
          <Field {...field('notes')} multiline />
        </Fold>
        <Fold title={words.privateNotes} shows={form.privateNotes}>
          <Field {...field('privateNotes')} hint={words.privateNote} multiline />
        </Fold>
      </Group>
    </>
  );

  const checkRow = (to: number, title: string, note: string) => ({ key: title + to, icon: CheckCircleIcon, tone: 'green' as const, title, note, right: <Text color={colors.primaryText} style={{ fontFamily: fonts.semibold }}>{words.change}</Text>, onPress: () => go(to) });
  const materialCount = Object.values(form.materials).filter((one) => one?.trim()).length;
  const checkStep = () => (
    <>
      <Section title={words.checkTitle}>
        <List
          rows={[
            checkRow(0, data.customers.find((one) => one.id === form.customerId)?.name ?? '', [form.project.trim(), types.find((one) => one.id === form.typeId)?.name].filter(Boolean).join(', ')),
            checkRow(1, words.works(works, new Set(items.map((one) => one.section)).size), shownSections.filter((one) => one.rows.length).map((one) => one.title).filter(Boolean).join(', ')),
            checkRow(2, words.payments(parts.filter((one) => one.percent > 0).length), words.planned),
            checkRow(2, words.onPdf, words.onPdfNote(materialCount + linesIn(form.included) + linesIn(form.excluded) + specifications.length + linesIn(form.terms))),
          ]}
        />
      </Section>
      {sums}
      {canDraft && (
        <View style={{ gap: space.xs }}>
          <Button title={words.seePdf} kind="outline" icon={FileTextIcon} busy={sharing.busy} disabled={saving.busy || drafting.busy} onPress={seePdf} />
          <Text size="small" color={colors.muted} style={{ textAlign: 'center' }}>
            {words.seePdfNote}
          </Text>
        </View>
      )}
    </>
  );

  const sums = (
    <View style={styles.totals}>
      <Line name={words.section} amount={totals.work} />
      {totals.extra > 0 && <Line name={words.charges} amount={totals.extra} />}
      {totals.off > 0 && <Line name={words.discount} amount={-totals.off} />}
      {totals.tax > 0 && <Line name={`${form.taxName.replace(/\s*\d+(\.\d+)?\s*%\s*$/, '')} ${form.taxRate}%`} amount={totals.tax} />}
      <View style={styles.line}>
        <Text size="strong" style={{ flex: 1 }}>
          {words.total}
        </Text>
        <Text size="heading">{rupees(totals.total)}</Text>
      </View>
    </View>
  );

  return (
    <>
      <LeaveGuard when={changed && !busy} left={clearKept} back={step > 0 && !busy ? () => go(step - 1) : undefined} />
      <Screen
        key={step} // each step starts at its top
        header={
          <>
            <TopBar title={opened.versionOf ? text.quotation.newVersion : row ? words.edit : words.title} note={opened.number} />
            <Steps titles={words.steps} now={step} ready={(at) => at < last && !missing[at] && (!!row || at < step)} canOpen={(at) => missing.slice(0, at).every((one) => !one)} onChange={go} />
          </>
        }
        footer={
          <View style={{ gap: space.s }}>
            {problem !== '' && (
              <Text color={colors.red} accessibilityLiveRegion="polite">
                {problem}
              </Text>
            )}
            <View style={styles.line}>
              <View style={{ flex: 1 }}>
                <Text size="small" color={colors.muted}>
                  {words.total}
                </Text>
                <Text size="heading" numberOfLines={1} adjustsFontSizeToFit>
                  {wholeRupees(totals.total)}
                </Text>
              </View>
              <View style={{ minWidth: 120 }}>
                <Button title={step < last ? words.next : words.save} busy={saving.busy} disabled={drafting.busy || sharing.busy} onPress={next} />
              </View>
            </View>
          </View>
        }
      >
        {[customerStep, priceStep, paymentStep, checkStep][step]()}
        {canDraft && form.customerId !== '' && !wrongDiscount && <Button title={words.saveDraft} kind="link" busy={drafting.busy} disabled={saving.busy || sharing.busy} onPress={saveDraft} />}
      </Screen>

      <Sheet title={open?.what === 'section' ? (open.at < sections.length ? words.changeSection : words.addSection) : open?.what === 'part' ? (open.at < parts.length ? words.changePart : words.addPart) : open && open.at < items.length ? words.changeWork : words.addWork} open={!!open} close={() => setOpen(undefined)}>
        {open?.what === 'work' && <WorkForm key={open.at} item={items[open.at]} section={open.section ?? sections.length - 1} sections={sections.map((one) => one.title || words.section)} save={(item) => closeWith({ items: [...items.slice(0, open.at), item, ...items.slice(open.at + 1)] })} remove={() => closeWith({ items: without(items, open.at) })} />}
        {open?.what === 'section' && (
          <SectionForm title={sections[open.at]?.title} used={sections.map((one) => one.title)} works={items.filter((one) => one.section === open.at).length} save={(title) => saveSection(open.at, title)} remove={open.at < sections.length ? () => removeSection(open.at) : undefined} />
        )}
        {open?.what === 'part' && <PartForm part={parts[open.at]} left={Math.max(0, rounded(100 - percent))} save={(part) => closeWith({ parts: [...parts.slice(0, open.at), part, ...parts.slice(open.at + 1)] })} remove={parts[open.at] && parts.length > 1 ? () => closeWith({ parts: without(parts, open.at) }) : undefined} />}
      </Sheet>
    </>
  );
}

const shownPoints = (many: number) => (many ? words.points(many) : undefined);

const Line = ({ name, amount }: { name: string; amount: number }) => (
  <View style={styles.line}>
    <Text color={colors.muted} style={{ flex: 1 }}>
      {name}
    </Text>
    <Text>{amount < 0 ? `-${rupees(-amount)}` : rupees(amount)}</Text>
  </View>
);

// The percent of one payment, typed in its row
function PercentBox({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const [typed, setTyped] = useState(value ? String(value) : '');
  const shown = Number(typed) === value ? typed : String(value);
  return (
    <View style={styles.percent}>
      <TextInput
        accessibilityLabel={label}
        value={shown}
        onChangeText={(next) => {
          const clean = next.replace(/[^\d.]/g, '');
          const number = Math.min(100, Number(clean) || 0);
          setTyped(clean);
          onChange(number);
        }}
        keyboardType="decimal-pad"
        selectTextOnFocus
        maxFontSizeMultiplier={maxGrow}
        style={styles.percentInput}
      />
      <Text color={colors.muted}>%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.s },
  totals: { ...box, gap: space.xs, padding: 16, backgroundColor: colors.soft },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  part: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s },
  partName: { flex: 1, minHeight: 48, justifyContent: 'center' },
  percent: { width: 92, height: 48, flexDirection: 'row', alignItems: 'center', paddingRight: space.m, borderWidth: 1, borderColor: colors.fieldBorder, borderRadius: radius.m },
  percentInput: { flex: 1, minWidth: 0, alignSelf: 'stretch', paddingLeft: space.m, paddingRight: 4, textAlign: 'right', fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
});
