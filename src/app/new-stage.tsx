import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import type { StageStatus } from '@/api/projects';
import { addStage, type FullStage, getStages, removeStage, saveStage, type StageForm } from '@/api/stages';
import { Choices } from '@/components/Choices';
import { DayField } from '@/components/DayField';
import { Field } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { Menu } from '@/components/Menu';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { dayWithYear } from '@/format';
import { ProhibitIcon } from '@/icons';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.stage;
const statuses: StageStatus[] = ['pending', 'in_progress', 'completed', 'on_hold', 'skipped'];

// A new work stage of a project, or with edit the stage with that id
export default function NewStage() {
  const { project, edit } = useLocalSearchParams<{ project: string; edit?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getStages(project), [project]));
  const stage = data?.find((one) => one.id === edit);
  if (!data || failed || (edit && !stage)) return <Loading failed={failed || !!data} retry={load} title={edit ? words.edit : words.title} />;
  return <Form projectId={project} stages={data} stage={stage} />;
}

function Form({ projectId, stages, stage }: { projectId: string; stages: FullStage[]; stage?: FullStage }) {
  const [before] = useState<StageForm>(() => stage ?? { name: '', place: stages.length + 1, status: 'pending', percent: 0, start: '', end: '' });
  const [form, setForm] = useState(before);
  const [earlier, setEarlier] = useState<'yes' | 'no'>();
  const set = (change: Partial<StageForm>) => setForm({ ...form, ...change });
  const saving = useSave();

  const others = stages.filter((one) => one.id !== stage?.id);
  const begins = !!stage && before.status === 'pending' && (form.status === 'in_progress' || form.status === 'completed');
  const asksEarlier = begins && stages.some((one) => one.status === 'pending' && one.place < before.place);
  const partly = form.status === 'in_progress' || form.status === 'on_hold';
  const wrongPercent = partly && form.percent > 99;
  const wrongDates = form.start !== '' && form.end !== '' && form.end < form.start;
  const missing = !form.name.trim() ? words.needName : wrongPercent ? words.wrongPercent : wrongDates ? words.wrongDates : asksEarlier && !earlier && words.earlier;
  const done = (toast: string) => {
    showToast(toast);
    router.back();
  };
  const save = () =>
    saving.run(
      () => (stage ? saveStage(stage.id, before, form, asksEarlier && earlier === 'yes') : addStage(projectId, form)),
      () => done(text.saved),
    );

  return (
    <Screen
      header={
        <TopBar
          title={stage ? words.edit : words.title}
          note={stage?.name}
          right={stage && <Menu items={[{ title: words.remove, icon: ProhibitIcon, ask: { title: words.removeTitle(stage.name), note: words.removeNote, button: words.remove, run: () => removeStage(stage.id), done: () => done(words.removed) } }]} />}
        />
      }
      footer={<SaveFooter saving={saving} title={words.save} missing={missing} onPress={save} />}
    >
      <LeaveGuard when={JSON.stringify(form) !== JSON.stringify(before) && !saving.busy} />
      <Group>
        <Field label={words.name} placeholder={words.example} value={form.name} onChangeText={(name) => set({ name })} maxLength={200} autoCapitalize="sentences" />
        <Choices label={words.status} options={statuses.map((value) => ({ value, title: words.states[value] }))} value={form.status} onChange={(status) => set({ status, percent: form.percent > 99 ? 0 : form.percent })} />
        {asksEarlier && <Choices label={words.earlier} options={[{ value: 'yes', title: words.yes }, { value: 'no', title: words.no }]} value={earlier} onChange={setEarlier} />}
        {partly && <Field label={words.percent} value={form.percent ? String(form.percent) : ''} placeholder="0" onChangeText={(typed) => set({ percent: Number(typed.replace(/\D/g, '').slice(0, 3)) })} keyboardType="number-pad" error={wrongPercent ? words.wrongPercent : undefined} />}
        <Fold title={words.more} shows={form.start || form.end ? text.projectForm.dateRange(form.start && dayWithYear(form.start), form.end && dayWithYear(form.end)) : undefined} wrong={wrongDates}>
          <Select label={words.place} options={[words.first, ...others.map((one) => words.after(one.name))].map((title, i) => ({ value: String(i + 1), title }))} value={String(form.place)} onChange={(place) => set({ place: Number(place) })} />
          <DayField label={words.start} value={form.start} onChange={(start) => set({ start })} optional />
          <DayField label={words.end} value={form.end} onChange={(end) => set({ end })} error={wrongDates ? words.wrongDates : undefined} optional />
        </Fold>
      </Group>
    </Screen>
  );
}
