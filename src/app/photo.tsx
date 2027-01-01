import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { sendPhoto } from '@/api/photos';
import { getMyWork } from '@/api/projects';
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
import { CameraIcon, ImagesIcon } from '@/icons';
import { box, colors, radius, space } from '@/theme';
import { choosePhoto, takePhoto } from '@/takePhoto';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.photo;

// For the owner and for staff. Uses the project list without amounts.
export default function AddPhoto() {
  const { project: asked } = useLocalSearchParams<{ project?: string }>();
  const { data: projects, failed, load } = useLoad(getMyWork);
  const [chosen, setChosen] = useState(asked);
  const [stageChosen, setStage] = useState<string>();
  const [uri, setUri] = useState('');
  const [note, setNote] = useState('');
  const saving = useSave();
  if (!projects || failed) return <Loading failed={failed} retry={load} />;

  const project = projects.find((one) => one.id === chosen) ?? projects[0];
  const stage = stageChosen ?? project?.stage ?? words.other; // the work going on now
  // The work before this one, this one, the next one, and other
  const now = project?.stages.findIndex((one) => one.state === 'now') ?? 0;
  const near = project?.stages.slice(Math.max(0, now - 1), now + 2).map((one) => one.name) ?? [];

  const pick = async (get: () => Promise<string | undefined>) => setUri((await get()) ?? uri);
  const close = () => {
    showToast(words.sent);
    router.back();
  };
  const send = () => project && saving.run(() => sendPhoto({ projectId: project.id, stage, note: note.trim(), uri }), close, words.failed);

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.send} missing={!uri && words.need} onPress={send} />}>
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
          setChosen(id);
          setStage(undefined);
        }}
      />
      <Choices label={words.stage} options={[...near, words.other].map((name) => ({ value: name, title: name }))} value={stage} onChange={setStage} />
      <Field label={text.noteOptional} placeholder={words.noteExample} value={note} onChangeText={setNote} maxLength={200} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  take: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: space.s, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: radius.l, backgroundColor: colors.soft },
  picture: { ...box, overflow: 'hidden' },
});
