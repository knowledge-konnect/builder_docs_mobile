import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { isStaff } from '@/api/account';
import { sendPhoto } from '@/api/photos';
import { getMyWork, stageNow } from '@/api/projects';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Field } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { SitePicture } from '@/components/SitePicture';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { newId } from '@/newId';
import { CameraIcon, ImagesIcon } from '@/icons';
import { box, colors, radius, space } from '@/theme';
import { choosePhoto, takePhoto } from '@/takePhoto';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.photo;
const other = 'other';

// For the owner and for staff. Uses the project list without amounts.
export default function AddPhoto() {
  const { project: asked } = useLocalSearchParams<{ project?: string }>();
  const { data: projects, failed, load } = useLoad(getMyWork);
  const [chosen, setChosen] = useState(asked);
  const [stageChosen, setStage] = useState<string>();
  const [id] = useState(newId); // the same photo sent again keeps its id
  const [uri, setUri] = useState('');
  const [note, setNote] = useState('');
  const saving = useSave();
  const newProject = useAdded(projects?.map((one) => one.id) ?? []);
  if (!projects || failed) return <Loading failed={failed} retry={load} />;

  const project = projects.find((one) => one.id === (newProject.added ?? chosen)) ?? projects[0];
  const stages = project?.stages ?? [];
  const stageId = stageChosen ?? stageNow(stages)?.id ?? other; // the work going on now
  const stage = stages.find((one) => one.id === stageId)?.name ?? words.other;
  // The work before this one, this one, the next one, and other
  const now = stages.findIndex((one) => one.state !== 'done');
  const near = stages.slice(Math.max(0, now - 1), now + 2);

  const pick = async (get: () => Promise<string | undefined>) => setUri((await get()) ?? uri);
  const close = (result: 'sent' | 'kept') => {
    showToast(words[result]);
    router.back();
  };
  const send = () => project && saving.run(() => sendPhoto({ id, projectId: project.id, project: project.name, stageId: stageId === other ? undefined : stageId, stage, note: note.trim(), uri }), close, words.failed);

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.send} missing={!project ? text.expense.needProject : !uri && words.need} onPress={send} />}>
      <LeaveGuard when={uri !== '' && !saving.busy} />
      {uri ? (
        <View style={{ gap: space.s }}>
          <View style={styles.picture}>
            <SitePicture photo={{ uri, stage, project: project?.name ?? '' }} />
          </View>
          <Button title={words.again} kind="link" icon={CameraIcon} onPress={() => pick(takePhoto)} />
        </View>
      ) : (
        <View style={{ gap: space.m }}>
          <Pressable accessibilityRole="button" onPress={() => pick(takePhoto)} style={({ pressed }) => [styles.take, pressed && { opacity: 0.7 }]}>
            <CameraIcon size={52} color={colors.primaryText} />
            <Text size="heading" color={colors.primaryText}>
              {words.take}
            </Text>
          </Pressable>
          <Button title={words.gallery} icon={ImagesIcon} kind="outline" onPress={() => pick(choosePhoto)} />
        </View>
      )}
      <Select
        label={text.project}
        options={projects.map(({ id, name, place }) => ({ value: id, title: name, note: place }))}
        value={project?.id}
        onChange={(id) => {
          newProject.stop();
          setChosen(id);
          setStage(undefined);
        }}
        placeholder={text.work.none}
        add={
          isStaff() // the office adds projects
            ? undefined
            : {
                title: text.addProject,
                onPress: () => {
                  newProject.watch();
                  setStage(undefined);
                  router.push('/new-project?then=back');
                },
              }
        }
      />
      <Choices label={words.stage} options={[...near.map((one) => ({ value: one.id, title: one.name })), { value: other, title: words.other }]} value={stageId} onChange={setStage} />
      <Field label={text.noteOptional} placeholder={words.noteExample} value={note} onChangeText={setNote} maxLength={200} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  take: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: space.s, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: radius.l, backgroundColor: colors.soft },
  picture: { ...box, overflow: 'hidden' },
});
