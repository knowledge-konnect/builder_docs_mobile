import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getProjectForm, type ProjectForm, type ProjectFormData, saveProject } from '@/api/projects';
import { AmountInput } from '@/components/AmountInput';
import { Choices } from '@/components/Choices';
import { DayField } from '@/components/DayField';
import { Field } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { type Draft, useKeepDraft, WithDraft } from '@/drafts';
import { text } from '@/en';
import { rupees, shortDay } from '@/format';
import { FileTextIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { tellAdded, useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.projectForm;
type Start = { quotation?: string; customer?: string; flats?: string; then?: 'back' };

// A new project, or with edit the project with that id. quotation is an accepted quotation, customer is a contact's id.
// flats is for a project that sells them. then goes back to the form that needed a project.
export default function NewProject() {
  const { edit, quotation, customer, flats, then } = useLocalSearchParams<Start & { edit?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getProjectForm(edit), [edit]));
  if (!data || failed) return <Loading failed={failed} retry={load} title={edit ? words.edit : words.title} />;
  return (
    <WithDraft<ProjectForm> name={`project ${edit ?? 'new'}`} stamp={edit && JSON.stringify(data.form)} about={(form) => form.name}>
      {(draft) => <Form data={data} start={{ quotation, customer, flats, then }} draft={draft} />}
    </WithDraft>
  );
}

const digits = (typed: string) => typed.replace(/\D/g, '').slice(0, 5);

// The same as on the website
function profitOf({ model, arrangement, amount, budget, sales, land }: ProjectForm) {
  if (budget === null) return null;
  if (model !== 'property_development') return amount === null ? null : amount - budget;
  if (sales === null || (arrangement === 'self' && land === null)) return null;
  return sales - budget - (arrangement === 'self' ? (land ?? 0) : 0);
}

function Form({ data, start, draft }: { data: ProjectFormData; start: Start; draft: Draft<ProjectForm> }) {
  // What was there when the form opened. The lists can load again, after a name is added.
  const [opened] = useState(data);
  const { types, models, customers, people, accepted } = data;
  const isNew = !opened.saved;
  const fill = (form: ProjectForm, id: string): ProjectForm => {
    const one = accepted.find((quotation) => quotation.id === id);
    if (!one) return { ...form, quotationId: '' };
    if (!isNew) return { ...form, quotationId: id, customerId: one.customerId || form.customerId };
    return { ...form, quotationId: id, customerId: one.customerId || form.customerId, name: one.name || form.name, place: one.place || form.place, typeId: one.typeId || form.typeId, amount: one.amount || form.amount };
  };
  const [first] = useState(() => fill({ ...opened.form, customerId: start.customer ?? opened.form.customerId, model: start.flats && models.includes('property_development') ? 'property_development' : opened.form.model }, start.quotation ?? opened.form.quotationId));
  const [typed, setForm] = useState(draft.start ?? first);
  const newCustomer = useAdded(customers.map((one) => one.id));
  const newLandowner = useAdded(people.map((one) => one.id));
  const saving = useSave();

  const form: ProjectForm = { ...typed, customerId: newCustomer.added ?? typed.customerId, landownerId: newLandowner.added ?? typed.landownerId };
  const set = (change: Partial<ProjectForm>) => setForm({ ...form, ...change });
  const changed = JSON.stringify(form) !== JSON.stringify(first);
  const clearDraft = useKeepDraft(draft, form, changed);
  const field = (name: 'name' | 'place' | 'notes' | 'jdaNumber' | 'jdaLink') => ({ label: words[name], value: form[name], onChangeText: (value: string) => set({ [name]: value }) });
  const addName = (type: 'customer' | 'landowner', watch: () => void) => (name: string) => {
    setForm(form);
    watch();
    router.push(`/new-person?type=${type}&name=${encodeURIComponent(name)}`);
  };

  const develops = form.model === 'property_development';
  const joint = develops && form.arrangement === 'joint_development';
  const supplies = form.model === 'material_supply';
  const profit = profitOf(form);
  const landownerFlats = Number(form.flats) - Number(form.builderFlats);
  const wrongDates = !!form.start && !!form.end && form.end < form.start;
  const wrongFlats = joint && form.flats !== '' && form.builderFlats !== '' && landownerFlats < 0;
  const wrongLink = joint && form.jdaLink.trim() !== '' && form.jdaLink !== opened.form.jdaLink && !/^https?:\/\/\S+\.\S+/i.test(form.jdaLink.trim());
  const needFlats = joint && (!Number(form.flats) || form.builderFlats === '' || !form.landownerId);
  const missing = !form.name.trim()
    ? words.needName
    : !form.typeId
      ? words.needCategory
      : !form.model
        ? words.needModel
        : wrongDates
          ? words.wrongDates
          : wrongFlats
            ? words.wrongFlats
            : needFlats
              ? words.needFlats
              : wrongLink && words.wrongLink;

  const save = () =>
    saving.run(
      () => saveProject(form, opened),
      (id) => {
        clearDraft();
        showToast(text.saved);
        tellAdded(id);
        if (isNew && !start.then) router.replace(`/project/${id}`);
        else router.back();
      },
    );
  const day = (value: string) => value && `${shortDay(value)} ${value.slice(0, 4)}`;
  // A quotation of another customer does not fit any more
  const fits = accepted.filter((one) => !form.customerId || one.customerId === form.customerId);
  const quotation = accepted.find((one) => one.id === form.quotationId);
  const linked = !isNew && opened.form.quotationId !== '';

  return (
    <Screen header={<TopBar title={isNew ? words.title : words.edit} note={isNew ? undefined : opened.form.name} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onPress={save} />}>
      <LeaveGuard when={changed && !saving.busy} left={clearDraft} />
      {isNew && !form.quotationId && fits.length > 0 && (
        <List rows={fits.slice(0, 3).map((one) => ({ key: one.id, icon: FileTextIcon, title: words.accepted(one.customer, one.number, rupees(one.amount)), note: words.useIt, noteColor: colors.primaryText, onPress: () => setForm(fill(form, one.id)) }))} />
      )}
      <Group>
        <Field {...field('name')} placeholder={words.example} autoCapitalize="words" />
        {/* Each buyer of a flat comes with a booking */}
        {(!develops || form.customerId !== '') && (
          <Select
            label={words.customer}
            recent="customer"
            placeholder={words.noCustomer}
            add={{ title: words.addCustomer, onPress: addName('customer', newCustomer.watch) }}
            options={[{ value: '', title: words.noCustomer }, ...customers.map((one) => ({ value: one.id, title: one.name, note: one.phone }))]}
            value={form.customerId}
            onChange={(customerId) => {
              newCustomer.stop();
              set({ customerId, quotationId: linked || quotation?.customerId === customerId ? form.quotationId : '' });
            }}
          />
        )}
        <Select label={words.category} placeholder={words.needCategory} options={types.map((one) => ({ value: one.id, title: one.name }))} value={form.typeId} onChange={(typeId) => set({ typeId })} />
        {(models.length > 1 || !form.model) && <Select label={words.model} placeholder={words.needModel} options={models.map((value) => ({ value, title: words.models[value] }))} value={form.model} onChange={(model) => set({ model: model as ProjectForm['model'] })} />}
        {develops && <Choices label={words.arrangement} options={(['self', 'joint_development'] as const).map((value) => ({ value, title: words.arrangements[value] }))} value={form.arrangement} onChange={(arrangement) => set({ arrangement })} />}
        {!develops && <AmountInput label={supplies ? words.orderValue : words.amount} value={form.amount} onChange={(amount) => set({ amount })} />}
      </Group>

      {joint && (
        <Section title={words.flats}>
          <Group>
            <Field label={words.allFlats} value={form.flats} onChangeText={(value) => set({ flats: digits(value) })} keyboardType="number-pad" />
            <Field label={words.builderFlats} value={form.builderFlats} onChangeText={(value) => set({ builderFlats: digits(value) })} keyboardType="number-pad" error={wrongFlats ? words.wrongFlats : undefined} hint={form.flats && form.builderFlats && !wrongFlats ? `${words.landownerFlats}: ${landownerFlats}` : undefined} />
            <Select
              label={words.landowner}
              placeholder={text.expense.choose}
              add={{ title: text.people.add, onPress: addName('landowner', newLandowner.watch) }}
              options={people.map((one) => ({ value: one.id, title: one.name, note: one.phone }))}
              value={form.landownerId}
              onChange={(landownerId) => {
                newLandowner.stop();
                set({ landownerId });
              }}
            />
            <Fold title={words.jda} shows={form.jdaNumber} wrong={wrongLink}>
              <Field {...field('jdaNumber')} />
              <Field {...field('jdaLink')} placeholder="https://" autoCapitalize="none" autoCorrect={false} keyboardType="url" error={wrongLink ? words.wrongLink : undefined} />
              <DayField label={words.jdaDate} value={form.jdaDate} onChange={(jdaDate) => set({ jdaDate })} optional />
            </Fold>
          </Group>
        </Section>
      )}

      <Section title={text.moreDetails}>
        <Group>
          <Fold title={words.dates} shows={form.start || form.end ? words.dateRange(day(form.start), day(form.end)) : undefined} wrong={wrongDates}>
            <DayField label={words.start} value={form.start} onChange={(value) => set({ start: value })} optional />
            <DayField label={words.end} value={form.end} onChange={(end) => set({ end })} error={wrongDates ? words.wrongDates : undefined} optional />
          </Fold>
          <Fold title={words.placeAndNotes} shows={form.place || form.notes}>
            <Field {...field('place')} autoCapitalize="words" />
            <Field {...field('notes')} multiline />
          </Fold>
          <Fold title={words.money} shows={profit !== null ? words.shortProfit(rupees(profit)) : form.budget !== null ? rupees(form.budget) : undefined}>
            <AmountInput label={supplies ? words.orderCost : words.budget} value={form.budget} onChange={(budget) => set({ budget })} />
            {(develops || supplies) && <AmountInput label={joint ? words.jointSales : supplies ? words.orderSales : words.sales} value={form.sales} onChange={(sales) => set({ sales })} />}
            {develops && !joint && <AmountInput label={words.land} value={form.land} onChange={(land) => set({ land })} />}
            {!supplies && (
              <Text color={profit === null ? colors.muted : profit < 0 ? colors.red : colors.green} style={styles.words}>
                {profit === null ? `${words.profit}: ${words.profitNote}` : `${words.profit}: ${rupees(profit)}`}
              </Text>
            )}
          </Fold>
          <Fold title={words.quotation} shows={quotation?.number}>
            {linked ? (
              <View style={styles.words}>
                <Text>{quotation?.number}</Text>
                <Text size="small" color={colors.muted}>
                  {words.linked}
                </Text>
              </View>
            ) : fits.length === 0 ? (
              <View style={styles.words}>
                <Text color={colors.muted}>{words.noQuotations}</Text>
              </View>
            ) : (
              <Select label={words.quotation} placeholder={words.noQuotation} options={[{ value: '', title: words.noQuotation }, ...fits.map((one) => ({ value: one.id, title: `${one.number}  ${rupees(one.amount)}`, note: one.name }))]} value={form.quotationId} onChange={(id) => setForm(fill(form, id))} />
            )}
          </Fold>
        </Group>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({ words: { gap: space.xs, paddingHorizontal: 16, paddingVertical: space.m } });
