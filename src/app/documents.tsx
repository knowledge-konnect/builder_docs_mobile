import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, View } from 'react-native';
import { addDocument, deleteDocument, type Document, getDocuments, shareDocument } from '@/api/documents';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Pill } from '@/components/Pill';
import { SaveFooter } from '@/components/SaveFooter';
import { ListScreen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { maxFile, type PickedFile } from '@/fileTypes';
import { dayWithYear } from '@/format';
import { EyeIcon, EyeSlashIcon, FileTextIcon, PlusIcon } from '@/icons';
import { pickFile } from '@/pickFile';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.documents;

// Drawings, permits and other papers of one project
export default function Documents() {
  const { project, name } = useLocalSearchParams<{ project: string; name: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => getDocuments(project), [project]), `documents ${project}`);
  const [chosen, setChosen] = useState<Document>();
  const [file, setFile] = useState<PickedFile>();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;

  const pick = async () => {
    const picked = await pickFile().catch(() => showToast(text.cannotOpen, true));
    if (picked && picked.size > maxFile) showToast(words.tooLarge, true);
    else if (picked) setFile(picked);
  };
  const changed = (toast: string) => {
    setChosen(undefined);
    setFile(undefined);
    showToast(toast);
    load();
  };
  return (
    <>
      <ListScreen
        pull={pull}
        header={<TopBar title={words.title} note={name} />}
        footer={<Button title={words.add} icon={PlusIcon} onPress={pick} />}
        empty={<Nothing picture title={words.none} />}
        rows={data.map((one) => ({
          key: one.id,
          title: one.name,
          note: dayWithYear(one.date),
          icon: FileTextIcon,
          onPress: () => setChosen(one),
          right: one.shared && <Pill title={text.customerSees} tone="good" />,
        }))}
      />
      <Sheet title={chosen?.name ?? ''} open={!!chosen} close={() => setChosen(undefined)}>
        {chosen && <Actions one={chosen} changed={changed} />}
      </Sheet>
      <Sheet title={file?.name ?? ''} open={!!file} close={() => setFile(undefined)}>
        {file && <NewFile project={project} file={file} saved={() => changed(words.added)} />}
      </Sheet>
    </>
  );
}

function NewFile({ project, file, saved }: { project: string; file: PickedFile; saved: () => void }) {
  const [who, setWho] = useState<'team' | 'customer'>('team');
  const saving = useSave();
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Choices
        label={words.who}
        options={[
          { value: 'team', title: text.onlyTeam },
          { value: 'customer', title: words.customerToo },
        ]}
        value={who}
        onChange={setWho}
      />
      <SaveFooter saving={saving} title={words.save} onPress={() => saving.run(() => addDocument(project, file, who === 'customer'), saved)} />
    </View>
  );
}

function Actions({ one, changed }: { one: Document; changed: (toast: string) => void }) {
  const sharing = useSave();
  const deleting = useSave();
  const problem = sharing.problem || deleting.problem;
  return (
    <View style={{ gap: space.m, paddingVertical: space.m }}>
      {problem !== '' && (
        <Text color={colors.red} accessibilityLiveRegion="polite">
          {problem}
        </Text>
      )}
      {one.url !== '' && <Button title={words.open} icon={FileTextIcon} onPress={() => Linking.openURL(one.url).catch(() => showToast(text.cannotOpen, true))} />}
      <Button
        title={one.shared ? text.hide : text.show}
        kind="outline"
        icon={one.shared ? EyeSlashIcon : EyeIcon}
        busy={sharing.busy}
        disabled={deleting.busy}
        onPress={() => sharing.run(() => shareDocument(one.id, !one.shared), () => changed(one.shared ? text.hidden : text.shown))}
      />
      <Button title={words.remove} kind="danger" busy={deleting.busy} disabled={sharing.busy} onPress={() => deleting.run(() => deleteDocument(one.id), () => changed(words.removed))} />
    </View>
  );
}
