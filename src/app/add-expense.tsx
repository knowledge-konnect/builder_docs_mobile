import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { changeExpense, type ExpenseForm, type ExpenseType, findSameBill, getExpense, getExpenseTypes, getUsual, type SameBill, saveExpense } from '@/api/expenses';
import { getCompany } from '@/api/company';
import { addBillPhoto } from '@/api/documents';
import { getSuppliers, type Person } from '@/api/people';
import { getProjects, type Project } from '@/api/projects';
import { gstOf } from '@/billGst';
import { AmountInput } from '@/components/AmountInput';
import { BillPhotos } from '@/components/BillPhotos';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { DayField, paidDays } from '@/components/DayField';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { addDays, today } from '@/dates';
import { type Draft, useKeepDraft, WithDraft } from '@/drafts';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { isThere } from '@/keepFile';
import { keepLastProject, lastProject } from '@/lastProject';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.expense;
const dueDays = () => [7, 15, 30].map((days) => ({ title: words.days(days), day: addDays(today(), days) }));

// An expense of a project, for now or to pay a supplier later. With edit, it changes the expense with that id.
// From a purchase order it starts as the supplier's bill, with what is not billed yet. With bill, as a supplier's bill too.
export default function AddExpense() {
  const { project = '', edit, order, supplier = '', amount, note = '', bill } = useLocalSearchParams<{ project?: string; edit?: string; order?: string; bill?: string; supplier?: string; amount?: string; note?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => Promise.all([getProjects(), getSuppliers(), getExpenseTypes(), getCompany(), edit ? getExpense(edit, project) : undefined]), [edit, project]));
  if (!data || failed) return <Loading failed={failed} retry={load} title={edit ? words.edit : words.title} />;
  const [projects, suppliers, types, company, expense] = data;
  const projectId = [project, lastProject()].find((id) => projects.some((one) => one.id === id)) ?? projects[0]?.id ?? '';
  const first = expense?.form ?? { projectId, type: order && types.some((one) => one.name === 'Materials') ? 'Materials' : '', amount: Number(amount) || null, date: today(), bill: !!order || !!bill, paid: true, supplierId: supplier, dueOn: order || bill ? addDays(today(), 15) : '', paidTo: '', number: '', note, gst: '0' as const, gstTyped: null, claim: !!company.gst_number, orderId: order };
  return (
    <WithDraft<Typed> name={`expense ${edit ?? 'new'}`} stamp={expense && JSON.stringify(expense.form)} about={({ form }) => [form.amount && rupees(form.amount), form.type, form.note].filter(Boolean).join(', ')}>
      {(draft) => <Form projects={projects} suppliers={suppliers} types={types} first={first} id={edit} supplierName={expense?.supplier} draft={draft} />}
    </WithDraft>
  );
}

type Typed = { form: ExpenseForm; photos: string[] };
type Props = { draft: Draft<Typed>;  projects: Project[]; suppliers: Person[]; types: ExpenseType[]; first: ExpenseForm; id?: string; supplierName?: string };

function Form({ projects, suppliers, types, first, id, supplierName, draft }: Props) {
  const { start } = draft;
  const [before, setBefore] = useState(first);
  const [typed, setForm] = useState(start?.form ?? first);
  const [photos, setPhotos] = useState(() => (start?.photos ?? []).filter(isThere));
  const lost = photos.length < (start?.photos.length ?? 0);
  useEffect(() => {
    if (start && lost) showToast(text.billPhoto.lost, true);
    // only when the form opens
  }, []);
  const [same, setSame] = useState<SameBill>();
  const newSupplier = useAdded(suppliers.map((one) => one.id));
  const newProject = useAdded(projects.map((one) => one.id));
  const form = { ...typed, supplierId: newSupplier.added ?? typed.supplierId, projectId: newProject.added ?? typed.projectId };
  const set = (change: Partial<ExpenseForm>) => setForm({ ...form, ...change });
  const amountField = useRef<FieldRef>(null);
  const saving = useSave();
  const changed = JSON.stringify({ ...form, projectId: '' }) !== JSON.stringify({ ...before, projectId: '' }) || photos.length > 0;
  const clearDraft = useKeepDraft(draft, { form, photos }, changed);

  // A new bill starts with what this supplier's last one was for, and its GST. What the person chose stays.
  const filled = useRef({ type: '', gst: '0' as ExpenseForm['gst'], chosen: !!start });
  const { bill, supplierId } = form;
  useEffect(() => {
    if (id || !bill || !supplierId || filled.current.chosen) return;
    let here = true;
    getUsual(supplierId).then(
      (usual) => {
        if (!here || !usual) return;
        const last = filled.current;
        const type = types.some((one) => one.name === usual.type) ? usual.type : '';
        setForm((now) => ({ ...now, ...(type && (!now.type || now.type === last.type) && { type }), ...(usual.gst && !last.chosen && { gst: usual.gst }) }));
        filled.current = { ...last, type: type || last.type };
      },
      () => {}, // the form works without it
    );
    return () => {
      here = false;
    };
  }, [id, bill, supplierId, types]);

  const gst = gstOf(form);
  const wrongGst = gst > 0 && gst >= (form.amount ?? 0);
  const wrongDue = form.bill && form.dueOn !== '' && form.dueOn < form.date;
  const missing = !form.projectId ? words.needProject : !form.amount ? text.needAmount : !form.type ? words.needType : form.bill && !form.supplierId && (!id || before.supplierId !== '') ? words.needSupplier : wrongDue ? words.wrongDue : wrongGst && words.wrongGst;
  // A category or supplier that is not in the list any more is still shown
  const names = [...types.map((one) => one.name), ...(form.type && !types.some((one) => one.name === form.type) ? [form.type] : [])];
  const people = [...suppliers, ...(form.supplierId && !suppliers.some((one) => one.id === form.supplierId) ? [{ id: form.supplierId, name: supplierName ?? '', place: '' }] : [])];

  const gstFields = (
    <>
      <Choices label={gst > 0 && form.gst !== 'other' ? `${words.gst}: ${rupees(gst)}` : words.gst} options={(['0', '5', '18', 'other'] as const).map((value) => ({ value, title: value === '0' ? text.invoice.noGst : value === 'other' ? words.gstOther : `${value}%` }))} value={form.gst} onChange={(value) => { filled.current.chosen = true; set({ gst: value }); }} />
      {form.gst === 'other' && <AmountInput label={words.gstAmount} value={form.gstTyped} onChange={(gstTyped) => set({ gstTyped })} />}
      {gst > 0 && <Choices label={words.claim} options={[{ value: 'yes', title: words.claimYes }, { value: 'no', title: words.claimNo }]} value={form.claim ? 'yes' : 'no'} onChange={(value) => set({ claim: value === 'yes' })} />}
    </>
  );

  const supplierNow = form.bill ? (people.find((one) => one.id === form.supplierId)?.name ?? '') : form.paidTo;
  const sameAsBefore = !!id && form.number === before.number && form.supplierId === before.supplierId && form.paidTo === before.paidTo;
  // sure: the person saw the warning about the same bill. another: opens the form again for the next one.
  const [next, setNext] = useState(false);
  const save = (another = false, sure = false) => {
    setNext(another);
    saving.run(
      async () => {
        const found = sure || sameAsBefore ? undefined : await findSameBill(form, supplierNow, id);
        if (found) return { found };
        if (id) await changeExpense(id, before, form, types);
        const saved = id ?? (await saveExpense(form, types));
        clearDraft(another); // it is saved, whatever happens with the photos
        try {
          for (const uri of photos) await addBillPhoto(form.projectId, saved, uri);
        } catch {
          return { saved, noPhoto: true };
        }
        return { saved };
      },
      ({ found, saved, noPhoto }) => {
        if (found) {
          saving.stop();
          return setSame(found);
        }
        keepLastProject(form.projectId);
        if (noPhoto) {
          showToast(text.billPhoto.notSent, true);
          return router.replace(`/expense/${saved}?project=${form.projectId}`);
        }
        showToast(another ? text.savedNext : text.saved);
        if (!another) return router.back();
        // The project, what it was for and the day stay
        const fresh: ExpenseForm = { ...form, amount: null, supplierId: '', paidTo: '', number: '', note: '', gst: '0', gstTyped: null };
        newSupplier.stop();
        newProject.stop();
        filled.current = { type: '', gst: '0', chosen: false };
        setBefore(fresh);
        setForm(fresh);
        setPhotos([]);
        saving.stop();
        amountField.current?.focus();
      },
    );
  };

  return (
    <Screen header={<TopBar title={id ? words.edit : words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onMissing={missing === text.needAmount ? () => amountField.current?.focus() : undefined} onPress={() => save()} another={id || form.orderId ? undefined : () => save(true)} />}>
      <LeaveGuard when={changed && !saving.busy} left={clearDraft} />
      <AmountInput ref={amountField} label={text.amount} value={form.amount} onChange={(amount) => set({ amount })} />
      <Group>
        {names.length <= 6 ? (
          <Choices label={words.type} options={names.map((name) => ({ value: name, title: name === 'Miscellaneous' ? text.paidBy.other : name }))} value={form.type} onChange={(type) => set({ type })} />
        ) : (
          <Select label={words.type} recent="type" placeholder={words.choose} options={names.map((name) => ({ value: name, title: name }))} value={form.type} onChange={(type) => set({ type })} />
        )}
        {/* A project that is cancelled is not in the list */}
        <Select
          label={text.project}
          placeholder={words.needProject}
          options={projects.map(({ id: value, name }) => ({ value, title: name }))}
          value={form.projectId}
          onChange={(projectId) => {
            newProject.stop();
            set({ projectId, orderId: undefined });
          }}
          add={{
            title: text.addProject,
            onPress: () => {
              setForm(form);
              newProject.watch();
              router.push('/new-project?then=back');
            },
          }}
        />
        {id ? (
          !before.bill && <Choices label={words.paid} options={[{ value: 'yes', title: words.yes }, { value: 'no', title: words.notPaid }]} value={form.paid ? 'yes' : 'no'} onChange={(value) => set({ paid: value === 'yes' })} />
        ) : (
          <Choices label={words.paid} options={[{ value: 'yes', title: words.yes }, { value: 'later', title: words.later }]} value={form.bill ? 'later' : 'yes'} onChange={(value) => set({ bill: value === 'later', dueOn: value === 'later' ? form.dueOn || addDays(today(), 15) : '' })} />
        )}
        {form.bill && (
          <Select
            label={words.supplier}
            recent="supplier"
            placeholder={words.choose}
            add={{
              title: words.addSupplier,
              onPress: (name) => {
                setForm(form);
                newSupplier.watch();
                router.push(`/new-person?type=supplier&name=${encodeURIComponent(name)}`);
              },
            }}
            options={people.map(({ id: value, name, place }) => ({ value, title: name, note: place }))}
            value={form.supplierId}
            onChange={(supplierId) => {
              newSupplier.stop();
              setForm({ ...form, supplierId });
            }}
          />
        )}
        {form.bill && gstFields}
        {form.bill && <DayField label={words.due} value={form.dueOn} onChange={(dueOn) => set({ dueOn })} quick={dueDays()} error={wrongDue ? words.wrongDue : undefined} optional />}
        <DayField label={text.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
        <Field label={text.note} placeholder={words.noteExample} value={form.note} onChangeText={(note) => set({ note })} maxLength={200} />
        <Fold title={form.bill ? words.number : `${words.number}, ${words.paidTo.toLowerCase()}, GST`} shows={[form.number, !form.bill && form.paidTo, !form.bill && gst > 0 && `GST ${rupees(gst)}`].filter(Boolean).join(', ')}>
          <Field label={words.number} value={form.number} onChangeText={(number) => set({ number })} autoCapitalize="characters" autoCorrect={false} maxLength={100} />
          {!form.bill && <Field label={words.paidTo} value={form.paidTo} onChangeText={(paidTo) => set({ paidTo })} autoCapitalize="words" maxLength={200} />}
          {!form.bill && gstFields}
        </Fold>
      </Group>
      {!id && (
        <Section title={text.billPhoto.title}>
          <BillPhotos pictures={photos.map((uri) => ({ key: uri, uri }))} add={(uris) => setPhotos((list) => [...list, ...uris])} remove={(uri) => setPhotos((list) => list.filter((one) => one !== uri))} />
        </Section>
      )}
      <Sheet title={words.same} open={!!same} close={() => setSame(undefined)}>
        {same && (
          <View style={{ gap: space.m, paddingTop: space.s }}>
            <Text>{words.sameBill(same.supplier, same.number)}</Text>
            <Text color={colors.muted}>{[rupees(same.amount), dayWithYear(same.date), same.project].filter(Boolean).join(', ')}</Text>
            <Button
              title={words.seeSame}
              onPress={() => {
                setSame(undefined);
                router.push(`/expense/${same.id}?project=${same.projectId}`);
              }}
            />
            <Button
              title={words.saveSame}
              kind="outline"
              onPress={() => {
                setSame(undefined);
                save(next, true);
              }}
            />
          </View>
        )}
      </Sheet>
    </Screen>
  );
}
