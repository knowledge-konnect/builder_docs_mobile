import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { isStaff } from '@/api/account';
import { sendPhoto } from '@/api/photos';
import { getMyWork, stageNow } from '@/api/projects';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Field } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { SitePicture } from '@/components/SitePicture';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { lastProject, keepLastProject } from '@/lastProject';
import { newId } from '@/newId';
import { CameraIcon, ImagesIcon, XIcon } from '@/icons';
import { box, colors, radius, space } from '@/theme';
import { choosePhotos, takePhoto } from '@/takePhoto';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.photo;
const other = 'other';
const most = 10;

// For the owner and for staff. Uses the project list without amounts.
export default function AddPhoto() {
  const { project: asked } = useLocalSearchParams<{ project?: string }>();
  const { data: projects, failed, load } = useLoad(getMyWork, 'work'); // it has no amounts, so the last answer also serves without internet
  const [chosen, setChosen] = useState(asked);
  const [stageChosen, setStage] = useState<string>();
  const [photos, setPhotos] = useState<{ id: string; uri: string }[]>([]); // the same photo sent again keeps its id
  const [now, setNow] = useState(0); // the one that is being sent
  const [note, setNote] = useState('');
  const saving = useSave();
  const newProject = useAdded(projects?.map((one) => one.id) ?? []);
  if (!projects || failed) return <Loading failed={failed} retry={load} />;

  const project = projects.find((one) => one.id === (newProject.added ?? chosen ?? lastProject())) ?? projects[0];
  const stages = project?.stages ?? [];
  const stageId = stageChosen ?? stageNow(stages)?.id ?? other; // the work going on now
  const stage = stages.find((one) => one.id === stageId)?.name ?? words.other;
  // The work before this one, this one, the next one, and other
  const going = stages.findIndex((one) => one.state !== 'done');
  const near = stages.slice(Math.max(0, going - 1), going + 2);

  const add = (uris: (string | undefined)[]) => setPhotos((list) => [...list, ...uris.filter((uri) => uri !== undefined).map((uri) => ({ id: newId(), uri }))].slice(0, most));
  const take = async () => add([await takePhoto()]);
  const choose = async () => add(await choosePhotos(most - photos.length));
  // One after the other. What is sent leaves the list, so trying again sends only the rest.
  const sendAll = async () => {
    const count = { sent: 0, kept: 0 };
    for (const [i, { id, uri }] of photos.entries()) {
      setNow(i + 1);
      count[await sendPhoto({ id, projectId: project!.id, project: project!.name, stageId: stageId === other ? undefined : stageId, stage, note: note.trim(), uri })] += 1;
      setPhotos((list) => list.filter((one) => one.id !== id));
    }
    return count;
  };
  const close = ({ sent, kept }: { sent: number; kept: number }) => {
    keepLastProject(project!.id);
    showToast(kept ? words.kept(kept) : words.sent(sent));
    router.back();
  };
  const send = () => project && saving.run(sendAll, close, words.failed);

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={saving.busy && photos.length > 0 ? words.sending(now, now - 1 + photos.length) : words.send(photos.length)} missing={!project ? text.expense.needProject : !photos.length && !saving.busy && words.need} onPress={send} />}>
      <LeaveGuard when={photos.length > 0 && !saving.busy} />
      {photos.length > 0 || saving.busy ? (
        <View style={{ gap: space.s }}>
          <View style={styles.grid}>
            {photos.map((photo) => (
              <View key={photo.id} style={photos.length === 1 ? { width: '100%' } : styles.half}>
                <View style={styles.picture}>
                  <SitePicture photo={{ uri: photo.uri, stage, project: project?.name ?? '' }} />
                </View>
                {!saving.busy && (
                  <View style={styles.remove}>
                    <IconButton icon={XIcon} color={colors.white} label={words.remove} onPress={() => setPhotos(photos.filter((one) => one.id !== photo.id))} />
                  </View>
                )}
              </View>
            ))}
          </View>
          {photos.length < most && !saving.busy && (
            <View style={{ flexDirection: 'row', gap: space.m }}>
              <View style={{ flex: 1 }}>
                <Button title={words.camera} kind="small" icon={CameraIcon} onPress={take} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title={words.pictures} kind="small" icon={ImagesIcon} onPress={choose} />
              </View>
            </View>
          )}
        </View>
      ) : (
        <View style={{ gap: space.m }}>
          <Pressable accessibilityRole="button" onPress={take} style={({ pressed }) => [styles.take, pressed && { opacity: 0.7 }]}>
            <CameraIcon size={52} color={colors.primaryText} />
            <Text size="heading" color={colors.primaryText}>
              {words.take}
            </Text>
          </Pressable>
          <Button title={words.gallery} icon={ImagesIcon} kind="outline" onPress={choose} />
          <Text size="small" color={colors.muted} style={{ textAlign: 'center' }}>
            {words.full(most)}
          </Text>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.m },
  half: { width: '48%' },
  remove: { position: 'absolute', top: 6, right: 6, borderRadius: 24, backgroundColor: 'rgba(30, 42, 50, 0.65)', transform: [{ scale: 0.8 }] },
});
