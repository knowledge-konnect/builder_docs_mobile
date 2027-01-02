import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { addFlats, changeFlat, type Flat, type FlatForm, getFlats, numbersOf, removeFlat } from '@/api/flats';
import { getProjects } from '@/api/projects';
import { Choices } from '@/components/Choices';
import { Field } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { Menu } from '@/components/Menu';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { ProhibitIcon } from '@/icons';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.flats;

const getAll = (project: string) => Promise.all([getFlats(project), getProjects()]);

// Flats of a project, more than one at a time. With edit, it changes the flat with that id.
export default function NewFlat() {
  const { project, edit } = useLocalSearchParams<{ project: string; edit?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getAll(project), [project]));
  const flat = data?.[0].find((one) => one.id === edit);
  if (!data || failed || (edit && !flat)) return <Loading failed={failed || !!data} retry={load} title={edit ? words.edit : words.add} />;
  return <Form projectId={project} flat={flat} joint={!!data[1].find((one) => one.id === project)?.joint} last={data[0].at(-1)} />;
}

function Form({ projectId, flat, joint, last }: { projectId: string; flat?: Flat; joint: boolean; last?: Flat }) {
  const [before] = useState<FlatForm>(() => ({ numbers: flat?.number ?? '', floor: String(flat?.floor ?? ''), block: flat?.block ?? last?.block ?? '', share: flat?.share ?? 'builder', state: flat?.state === 'allocated' ? 'allocated' : 'available' }));
  const [form, setForm] = useState(before);
  const set = (change: Partial<FlatForm>) => setForm((old) => ({ ...old, ...change }));
  const saving = useSave();
  const numbers = numbersOf(form.numbers);
  const wrongFloor = form.floor !== '' && !/^-?\d+$/.test(form.floor);
  const done = (toast: string) => {
    showToast(toast);
    router.back();
  };
  const save = () =>
    saving.run(
      () => (flat ? changeFlat(projectId, flat.id, before, form) : addFlats(projectId, form, (saved) => set({ numbers: numbers.slice(numbers.indexOf(saved) + 1).join(', ') }))),
      () => done(text.saved),
    );
  const menu = flat && flat.state === 'available' && <Menu items={[{ title: words.remove, icon: ProhibitIcon, ask: { title: words.removeTitle(flat.number), note: words.removeNote, button: words.remove, run: () => removeFlat(projectId, flat.id), done: () => done(words.removed) } }]} />;
  return (
    <Screen header={<TopBar title={flat ? words.edit : words.add} right={menu} />} footer={<SaveFooter saving={saving} title={flat ? words.saveOne : words.save(numbers.length)} missing={numbers.length === 0 ? words.needNumber : wrongFloor && words.wrongFloor} onPress={save} />}>
      <LeaveGuard when={JSON.stringify(form) !== JSON.stringify(before) && !saving.busy} />
      <Group>
        <Field label={flat ? words.number : words.numbers} hint={flat ? undefined : words.numbersNote} value={form.numbers} onChangeText={(typed) => set({ numbers: typed })} autoCapitalize="characters" autoCorrect={false} />
        <Field label={words.floorLabel} hint={words.floorNote} value={form.floor} onChangeText={(floor) => set({ floor: floor.trim() })} error={wrongFloor ? words.wrongFloor : undefined} keyboardType="numbers-and-punctuation" maxLength={3} />
        {joint && <Choices label={words.share} options={(['builder', 'landowner'] as const).map((value) => ({ value, title: words.shares[value] }))} value={form.share} onChange={(share) => set({ share })} />}
        <Fold title={words.block} shows={[form.block, form.share === 'builder' && form.state === 'allocated' && words.keeps.allocated].filter(Boolean).join(', ')}>
          <Field label={words.block} value={form.block} onChangeText={(block) => set({ block })} autoCapitalize="characters" autoCorrect={false} />
          {form.share === 'builder' && <Choices label={words.keep} options={(['available', 'allocated'] as const).map((value) => ({ value, title: words.keeps[value] }))} value={form.state} onChange={(state) => set({ state })} />}
        </Fold>
      </Group>
    </Screen>
  );
}
