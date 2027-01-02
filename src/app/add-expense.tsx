import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { changeExpense, type ExpenseForm, type ExpenseType, getExpense, getExpenseTypes, saveExpense } from '@/api/expenses';
import { getCompany } from '@/api/company';
import { getSuppliers, type Person } from '@/api/people';
import { getProjects, type Project } from '@/api/projects';
import { gstOf } from '@/billGst';
import { AmountInput } from '@/components/AmountInput';
import { Choices } from '@/components/Choices';
import { DayField, paidDays } from '@/components/DayField';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { TopBar } from '@/components/TopBar';
import { addDays, today } from '@/dates';
import { text } from '@/en';
import { rupees } from '@/format';
import { keepLastProject, lastProject } from '@/lastProject';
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
  return <Form projects={projects} suppliers={suppliers} types={types} first={first} id={edit} supplierName={expense?.supplier} />;
}

type Props = { projects: Project[]; suppliers: Person[]; types: ExpenseType[]; first: ExpenseForm; id?: string; supplierName?: string };

function Form({ projects, suppliers, types, first, id, supplierName }: Props) {
  const [before] = useState(first);
  const [typed, setForm] = useState(first);
  const newSupplier = useAdded(suppliers.map((one) => one.id));
  const newProject = useAdded(projects.map((one) => one.id));
  const form = { ...typed, supplierId: newSupplier.added ?? typed.supplierId, projectId: newProject.added ?? typed.projectId };
  const set = (change: Partial<ExpenseForm>) => setForm({ ...form, ...change });
  const amountField = useRef<FieldRef>(null);
  const saving = useSave();

  const gst = gstOf(form);
  const wrongGst = gst > 0 && gst >= (form.amount ?? 0);
  const wrongDue = form.bill && form.dueOn !== '' && form.dueOn < form.date;
  const missing = !form.projectId ? words.needProject : !form.amount ? text.needAmount : !form.type ? words.needType : form.bill && !form.supplierId && (!id || before.supplierId !== '') ? words.needSupplier : wrongDue ? words.wrongDue : wrongGst && words.wrongGst;
  // A category or supplier that is not in the list any more is still shown
  const names = [...types.map((one) => one.name), ...(form.type && !types.some((one) => one.name === form.type) ? [form.type] : [])];
  const people = [...suppliers, ...(form.supplierId && !suppliers.some((one) => one.id === form.supplierId) ? [{ id: form.supplierId, name: supplierName ?? '', place: '' }] : [])];

  const gstFields = (
    <>
      <Choices label={gst > 0 && form.gst !== 'other' ? `${words.gst}: ${rupees(gst)}` : words.gst} options={(['0', '5', '18', 'other'] as const).map((value) => ({ value, title: value === '0' ? text.invoice.noGst : value === 'other' ? words.gstOther : `${value}%` }))} value={form.gst} onChange={(value) => set({ gst: value })} />
      {form.gst === 'other' && <AmountInput label={words.gstAmount} value={form.gstTyped} onChange={(gstTyped) => set({ gstTyped })} />}
      {gst > 0 && <Choices label={words.claim} options={[{ value: 'yes', title: words.claimYes }, { value: 'no', title: words.claimNo }]} value={form.claim ? 'yes' : 'no'} onChange={(value) => set({ claim: value === 'yes' })} />}
    </>
  );

  const save = () =>
    saving.run(
      () => (id ? changeExpense(id, before, form, types) : saveExpense(form, types)),
      () => {
        keepLastProject(form.projectId);
        showToast(text.saved);
        router.back();
      },
    );

  return (
    <Screen header={<TopBar title={id ? words.edit : words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onMissing={missing === text.needAmount ? () => amountField.current?.focus() : undefined} onPress={save} />}>
      <LeaveGuard when={JSON.stringify({ ...form, projectId: '' }) !== JSON.stringify({ ...before, projectId: '' }) && !saving.busy} />
      <AmountInput ref={amountField} label={text.amount} value={form.amount} onChange={(amount) => set({ amount })} />
      <Group>
        {names.length <= 6 ? (
          <Choices label={words.type} options={names.map((name) => ({ value: name, title: name === 'Miscellaneous' ? text.paidBy.other : name }))} value={form.type} onChange={(type) => set({ type })} />
        ) : (
          <Select label={words.type} placeholder={words.choose} options={names.map((name) => ({ value: name, title: name }))} value={form.type} onChange={(type) => set({ type })} />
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
    </Screen>
  );
}
