import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { addMoney, cancelMoney, changeMoney, getMoneyForm, type MoneyData, type MoneyForm } from '@/api/investors';
import { AmountInput } from '@/components/AmountInput';
import { DayField, paidDays } from '@/components/DayField';
import { Field, type FieldRef } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { Menu } from '@/components/Menu';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { MoneyHistory } from '@/components/MoneyHistory';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { ClockCounterClockwiseIcon, ProhibitIcon } from '@/icons';
import { colors } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.investors;

// Money from an investor for a project, or with edit the one with that id
export default function InvestorMoney() {
  const { project, investor, edit } = useLocalSearchParams<{ project: string; investor?: string; edit?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getMoneyForm(project, edit, investor), [project, edit, investor]));
  if (!data || failed) return <Loading failed={failed} retry={load} title={edit ? words.edit : words.add} />;
  return <Form projectId={project} data={data} id={edit} />;
}

function Form({ projectId, data, id }: { projectId: string; data: MoneyData; id?: string }) {
  const [before] = useState(data.form);
  const [typed, setForm] = useState(data.form);
  const added = useAdded(data.others.map((one) => one.id));
  const amountField = useRef<FieldRef>(null);
  const saving = useSave();
  const [showing, setShowing] = useState(false);
  const form: MoneyForm = { ...typed, investor: added.added ? `contact-${added.added}` : typed.investor };
  const set = (change: Partial<MoneyForm>) => setForm({ ...form, ...change });
  const changed = JSON.stringify(form) !== JSON.stringify(before);
  const done = (toast: string) => {
    showToast(toast);
    router.back();
  };
  const save = () =>
    saving.run(
      async () => (id ? changed && changeMoney(id, before, form) : addMoney(projectId, form, data.others)),
      () => done(text.saved),
    );
  const menu = id && <Menu items={[{ title: words.changes, icon: ClockCounterClockwiseIcon, onPress: () => setShowing(true) }, { title: words.cancel, icon: ProhibitIcon, ask: { title: words.cancel, note: words.cancelNote, button: words.cancel, reason: true, run: (reason) => cancelMoney(id, reason), done: () => done(words.cancelled) } }]} />;
  return (
    <Screen header={<TopBar title={id ? words.edit : words.add} note={id ? data.investors.find((one) => one.id === form.investor)?.name : undefined} right={menu} />} footer={<SaveFooter saving={saving} title={words.save} missing={!form.amount ? text.needAmount : !form.investor && words.needWho} onMissing={!form.amount ? () => amountField.current?.focus() : undefined} onPress={save} />}>
      <LeaveGuard when={changed && !saving.busy} />
      <Sheet title={words.changes} open={showing} close={() => setShowing(false)}>
        {showing && id && <MoneyHistory id={id} />}
      </Sheet>
      <AmountInput ref={amountField} label={text.amount} value={form.amount} onChange={(amount) => set({ amount })} />
      <Group>
        {!id && (
          <Select
            label={words.who}
            placeholder={words.needWho}
            options={[...data.investors.map((one) => ({ value: one.id, title: one.name })), ...data.others.map((one) => ({ value: `contact-${one.id}`, title: one.name, note: words.fresh }))]}
            value={form.investor}
            onChange={(investor) => {
              added.stop();
              setForm({ ...form, investor });
            }}
            add={{
              title: words.addNew,
              onPress: (name) => {
                setForm(form);
                added.watch();
                router.push(`/new-person?type=investor&name=${encodeURIComponent(name)}`);
              },
            }}
          />
        )}
        <DayField label={text.date} value={form.date} onChange={(date) => set({ date })} {...paidDays()} />
        <Fold title={words.more} shows={[form.number, form.note].filter(Boolean).join(', ')}>
          <Field label={words.number} placeholder={words.numberExample} value={form.number} onChangeText={(number) => set({ number })} autoCapitalize="characters" autoCorrect={false} maxLength={120} />
          <Field label={text.note} value={form.note} onChangeText={(note) => set({ note })} multiline maxLength={1000} />
        </Fold>
      </Group>
      <Text size="small" color={colors.muted}>
        {words.separate}
      </Text>
    </Screen>
  );
}
