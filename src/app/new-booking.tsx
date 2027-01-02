import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { advanceStage, type BookingData, type BookingForm, getBookingForm, getBuyerAddress, getFlats, type Part, priceOf, saveBooking } from '@/api/flats';
import { AmountInput } from '@/components/AmountInput';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { DayField, paidDays } from '@/components/DayField';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { PaidByChoices } from '@/components/PaidByChoices';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { Totals } from '@/components/Totals';
import { TopBar } from '@/components/TopBar';
import { addDays, today } from '@/dates';
import { type Draft, useKeepDraft, WithDraft } from '@/drafts';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.booking;
const stages = Object.keys(words.parts); // the website's list
const decimal = (typed: string) => typed.replace(/[^\d.]/g, '');

// A flat for a buyer, or with edit the booking with that id
export default function NewBooking() {
  const { project, flat, edit } = useLocalSearchParams<{ project?: string; flat?: string; edit?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getBookingForm(edit, project, flat), [edit, project, flat]));
  const title = edit ? words.edit : words.add;
  if (!data || failed) return <Loading failed={failed} retry={load} title={title} />;
  return (
    <WithDraft<BookingForm> name={`booking ${edit ?? 'new'}`} stamp={edit && JSON.stringify(data.form)} about={({ buyerId, projectId }) => [data.buyers.find((one) => one.id === buyerId)?.name, data.projects.find((one) => one.id === projectId)?.name].filter(Boolean).join(', ')}>
      {(draft) => <Form data={data} title={title} draft={draft} />}
    </WithDraft>
  );
}

function Form({ data, title, draft }: { draft: Draft<BookingForm>; data: BookingData; title: string }) {
  const [opened] = useState(data);
  const { form: before, saved } = opened;
  const { projects } = data; // it can load again, after a project is added
  const { start } = draft;
  const [typed, setForm] = useState(start ?? before);
  const [flats, setFlats] = useState(opened.flats);
  const addingFlats = useRef(false);
  const newProject = useAdded(projects.map((one) => one.id));
  const [open, setOpen] = useState<number>(); // the payment of the plan that is open. parts.length is a new one.
  const added = useAdded(data.buyers.map((one) => one.id));
  const saving = useSave();
  const drafting = useSave();
  const loading = useSave();
  const form: BookingForm = { ...typed, buyerId: added.added ?? typed.buyerId };
  const set = (change: Partial<BookingForm>) => setForm({ ...form, ...change });

  const changed = JSON.stringify(form) !== JSON.stringify(before);
  const clearDraft = useKeepDraft(draft, form, changed);
  const rateField = useRef<FieldRef>(null);

  const buyer = data.buyers.find((one) => one.id === form.buyerId);
  const free = flats.filter((one) => one.state !== 'booked' || one.id === before.flatId);
  const price = form.agreed ?? priceOf(Number(form.area) || 0, Number(form.rate) || 0);
  const planned = form.parts.reduce((sum, one) => sum + one.amount, form.advance ?? 0);
  // The address is asked only when this buyer has none
  const [known, setKnown] = useState<{ buyerId: string; address: string }>();
  useEffect(() => {
    if (!form.buyerId) return;
    let here = true;
    getBuyerAddress(form.buyerId).then((address) => here && setKnown({ buyerId: form.buyerId, address }), () => {});
    return () => {
      here = false;
    };
  }, [form.buyerId]);
  const savedAddress = saved ? before.address : known?.buyerId === form.buyerId ? known.address : undefined;
  const rest = Math.round((price - planned) * 100) / 100;
  const missing = !form.projectId
    ? words.chooseProject
    : !free.some((one) => one.id === form.flatId) && !loading.busy
      ? words.chooseFlat
      : !saved && !buyer
        ? words.chooseBuyer
        : buyer && !buyer.phone
          ? text.personForm.phoneFirst(buyer.name)
          : !(Number(form.area) > 0)
            ? words.needArea
            : !(Number(form.rate) > 0)
              ? words.needRate
              : !form.parts.length && !form.advance
                ? words.needPlan
                : rest < 0 && words.tooMuch;

  const save = (draft: boolean) =>
    (draft ? drafting : saving).run(
      () => saveBooking({ ...form, address: savedAddress || form.address }, { ...opened, projects, buyers: data.buyers }, flats, saved ? saved.state : draft ? 'Draft' : 'Confirmed'),
      ({ id, unpaid }) => {
        clearDraft();
        showToast(unpaid ? words.unpaid : text.saved, unpaid);
        if (saved) router.back();
        else router.replace(`/booking/${id}`);
      },
    );
  const chooseProject = (projectId: string) => {
    set({ projectId, flatId: '' });
    setFlats([]);
    loading.run(() => getFlats(projectId), (found) => {
      loading.stop();
      setFlats(found);
    }, text.loadFailed);
  };
  const madeProject = newProject.added;
  useEffect(() => {
    if (!madeProject) return;
    newProject.stop();
    chooseProject(madeProject);
  });
  // Back from the page that adds flats
  const loadFlats = () =>
    loading.run(() => getFlats(form.projectId), (found) => {
      loading.stop();
      setFlats(found);
    }, text.loadFailed);
  // A draft can be for another project than the form opened with
  useEffect(() => {
    if (start && start.projectId && start.projectId !== before.projectId) void loadFlats();
  }, []);
  useFocusEffect(() => {
    if (!addingFlats.current) return;
    addingFlats.current = false;
    void loadFlats();
  });
  const closePart = (parts: Part[]) => {
    set({ parts });
    setOpen(undefined);
  };

  return (
    <Screen
      header={<TopBar title={title} note={saved ? `${saved.buyer}, ${text.flats.flat(saved.flat)}` : undefined} />}
      footer={
        <View>
          <SaveFooter saving={{ busy: saving.busy, problem: saving.problem || drafting.problem || loading.problem }} title={saved ? words.saveEdit : words.save} missing={missing} onPress={() => !drafting.busy && save(false)} />
          {!saved && !missing && !form.advance && <Button title={words.saveDraft} kind="link" busy={drafting.busy} disabled={saving.busy} onPress={() => save(true)} />}
        </View>
      }
    >
      <LeaveGuard when={changed && !saving.busy && !drafting.busy} left={clearDraft} />
      <Group>
        {!saved && (
          <Select
            label={text.project}
            placeholder={words.chooseProject}
            options={projects.map((one) => ({ value: one.id, title: one.name }))}
            value={form.projectId}
            onChange={chooseProject}
            add={{
              title: text.addProject,
              onPress: () => {
                setForm(form);
                newProject.watch();
                router.push('/new-project?flats=1&then=back');
              },
            }}
          />
        )}
        <Select
          label={words.flat}
          placeholder={words.chooseFlat}
          options={free.map((one) => ({ value: one.id, title: one.number, note: [one.block, one.floor !== null && text.flats.floor(one.floor), one.share === 'landowner' ? text.flats.landowner : one.state === 'allocated' && text.flats.states.allocated].filter(Boolean).join(', ') }))}
          value={form.flatId}
          onChange={(flatId) => set({ flatId })}
        />
        {!saved && (
          <Select
            label={words.buyer}
            recent="customer"
            placeholder={words.chooseBuyer}
            options={data.buyers.map((one) => ({ value: one.id, title: one.name, note: one.phone }))}
            value={form.buyerId}
            onChange={(buyerId) => {
              added.stop();
              setForm({ ...form, buyerId });
            }}
            add={{
              title: words.addBuyer,
              onPress: (name) => {
                setForm(form);
                added.watch();
                router.push(`/new-person?type=customer&name=${encodeURIComponent(name)}`);
              },
            }}
          />
        )}
        {savedAddress === '' && <Field label={words.address} placeholder={words.addressExample} value={form.address} onChangeText={(address) => set({ address })} maxLength={500} />}
        <Field next={rateField} label={words.area} value={form.area} onChangeText={(area) => set({ area: decimal(area) })} keyboardType="decimal-pad" maxLength={10} />
        <Field ref={rateField} label={words.rate} value={form.rate} onChangeText={(rate) => set({ rate: decimal(rate) })} keyboardType="decimal-pad" maxLength={10} />
      </Group>
      {form.projectId !== '' && !loading.busy && !loading.problem && free.length === 0 && (
        <View style={{ gap: space.s }}>
          <Text color={colors.amber}>{words.noFlats}</Text>
          <Button
            title={words.addFlats}
            kind="outline"
            icon={PlusIcon}
            onPress={() => {
              addingFlats.current = true;
              router.push(`/new-flat?project=${form.projectId}`);
            }}
          />
        </View>
      )}

      {!saved && (
        <Section title={words.advance}>
          <Text size="small" color={colors.muted}>
            {words.advanceWhy}
          </Text>
          <Group>
            <AmountInput label={text.amount} value={form.advance} onChange={(advance) => set({ advance })} />
            {!!form.advance && <PaidByChoices label={text.payment.how} value={form.paidBy} onChange={(paidBy) => set({ paidBy })} />}
          </Group>
        </Section>
      )}

      <Section title={saved ? words.plan : words.restPlan}>
        <Text size="small" color={colors.muted}>
          {words.planNote}
        </Text>
        {form.parts.length > 0 && <List rows={form.parts.map((one, i) => ({ key: String(i), title: words.parts[one.stage] ?? one.stage, note: one.dueOn ? dayWithYear(one.dueOn) : undefined, right: <Text size="strong">{rupees(one.amount)}</Text>, onPress: () => setOpen(i) }))} />}
        <Button title={words.addPart} kind="outline" icon={PlusIcon} onPress={() => setOpen(form.parts.length)} />
      </Section>
      {price > 0 && <Totals lines={[...(form.advance ? [{ name: words.advance, amount: form.advance, color: colors.green }] : []), { name: form.advance ? words.plannedLater : words.planned, amount: planned - (form.advance ?? 0) }, ...(rest > 0 ? [{ name: words.notPlanned, amount: rest, color: colors.amber }] : []), { name: words.value, amount: price }]} />}
      {rest < 0 && price > 0 && <Text color={colors.red}>{words.tooMuch}</Text>}

      <Section title={text.moreDetails}>
        <Group>
          <DayField label={text.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
          <Fold title={words.agreed} shows={form.agreed ? rupees(form.agreed) : undefined}>
            <AmountInput label={words.agreed} value={form.agreed} onChange={(agreed) => set({ agreed })} />
          </Fold>
          <Fold title={words.more} shows={[form.bookingId, form.pan].filter(Boolean).join(', ')}>
            <Field label={words.pan} value={form.pan} onChangeText={(pan) => set({ pan: pan.toUpperCase() })} autoCapitalize="characters" autoCorrect={false} maxLength={20} />
            <Field label={words.bookingId} value={form.bookingId} onChangeText={(bookingId) => set({ bookingId })} autoCapitalize="characters" autoCorrect={false} maxLength={50} />
            <Field label={words.terms} value={form.note} onChangeText={(note) => set({ note })} multiline />
          </Fold>
        </Group>
      </Section>

      <Sheet title={words.part} open={open !== undefined} close={() => setOpen(undefined)}>
        {open !== undefined && (
          <PartForm
            part={form.parts[open]}
            next={stages.find((one) => !form.parts.some((part) => part.stage === one) && !(form.advance && one === advanceStage)) ?? stages[0]}
            rest={rest}
            save={(part) => closePart([...form.parts.slice(0, open), part, ...form.parts.slice(open + 1)])}
            remove={() => closePart(form.parts.filter((_, i) => i !== open))}
          />
        )}
      </Sheet>
    </Screen>
  );
}

function PartForm({ part, next, rest, save, remove }: { part?: Part; next: string; rest: number; save: (part: Part) => void; remove: () => void }) {
  const [now, setNow] = useState<Omit<Part, 'amount'> & { amount: number | null }>(part ?? { stage: next, amount: null, dueOn: '', state: 'Pending' });
  const set = (change: Partial<typeof now>) => setNow({ ...now, ...change });
  const names = [...stages, ...(stages.includes(now.stage) || !now.stage ? [] : [now.stage])];
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Group>
        <Select label={words.part} options={names.map((value) => ({ value, title: words.parts[value] ?? value }))} value={now.stage} onChange={(stage) => set({ stage })} />
        <AmountInput label={text.amount} value={now.amount} onChange={(amount) => set({ amount })} />
        <DayField label={words.due} value={now.dueOn} onChange={(dueOn) => set({ dueOn })} quick={[0, 1, 3, 6].map((months) => ({ title: months ? text.inMonths(months) : text.todayOnly, day: addDays(today(), 0, months) }))} optional />
        {part && <Choices label={words.partState} options={[...Object.keys(words.partStates), ...(words.partStates[now.state] ? [] : [now.state])].map((value) => ({ value, title: words.partStates[value] ?? value }))} value={now.state} onChange={(state) => set({ state })} />}
      </Group>
      {!part && rest > 0 && <Button title={`${words.notPlanned}: ${rupees(rest)}`} kind="link" onPress={() => set({ amount: rest })} />}
      <Button title={text.done} disabled={!now.amount || !now.stage} onPress={() => save({ ...now, amount: now.amount ?? 0 })} />
      {part && <Button title={words.removePart} kind="danger" onPress={remove} />}
    </View>
  );
}
