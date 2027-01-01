import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getPhotos, type Photo, sharePhoto } from '@/api/photos';
import { getPlan } from '@/api/plan';
import { getProject } from '@/api/projects';
import { Button } from '@/components/Button';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { NextSteps } from '@/components/NextSteps';
import { Nothing } from '@/components/Nothing';
import { PaymentPlan } from '@/components/PaymentPlan';
import { PhotoRow } from '@/components/PhotoRow';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { StageList } from '@/components/StageList';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { ClockCounterClockwiseIcon, FileTextIcon, HandshakeIcon, WhatsappLogoIcon } from '@/icons';
import { box, colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useSave } from '@/useSave';
import { useLoad } from '@/useLoad';

const words = text.projectPage;

export default function ProjectPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => Promise.all([getProject(id), getPhotos(id), getPlan(id).catch(() => ({ stages: [], nextSteps: [] }))]), [id]), `project ${id}`, false);
  const sharing = useSave();
  const [sharedId, setSharedId] = useState('');
  if (!data || failed) return <Loading failed={failed} retry={load} />;
  const [project, photos, plan] = data;
  const share = (photo: Photo) => {
    setSharedId(photo.id);
    sharing.run(
      () => sharePhoto(photo.id, !photo.shared),
      () => {
        sharing.stop();
        showToast(photo.shared ? text.hidden : text.shown);
        load();
      },
    );
  };
  const name = encodeURIComponent(project.name);
  return (
    <Screen
      pull={pull}
      header={<TopBar title={project.name} note={[project.customer, project.place].filter(Boolean).join(', ')} />}
      footer={
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Button title={words.addExpense} kind="outline" onPress={() => router.push(`/expense?project=${id}`)} />
          </View>
          {project.customerId !== '' && (
            <View style={{ flex: 1 }}>
              <Button title={words.addPayment} onPress={() => router.push(`/payment?from=${id}`)} />
            </View>
          )}
        </View>
      }
    >
      <View style={styles.money}>
        <Money title={words.contract} amount={project.contract} />
        <Money title={words.toCollect} amount={project.toCollect} color={colors.amber} />
        <Money title={words.received} amount={project.received} color={colors.green} />
        <Money title={words.spent} amount={project.spent} />
      </View>

      {plan.nextSteps.length > 0 && <NextSteps steps={plan.nextSteps} projectId={id} reload={load} />}
      {plan.stages.length > 0 && <PaymentPlan payments={plan.stages} projectId={id} />}

      <List
        rows={[
          ...(project.customerId ? [{ key: 'weekly', title: text.weekly.title, note: words.weeklyNote, icon: WhatsappLogoIcon, onPress: () => router.push(`/weekly?project=${id}`) }] : []),
          ...(project.customerId ? [{ key: 'extra', title: text.extra.title, note: words.extraNote, icon: HandshakeIcon, onPress: () => router.push(`/extra?project=${id}`) }] : []),
          { key: 'documents', title: text.documents.title, note: words.documentsNote, icon: FileTextIcon, onPress: () => router.push(`/documents?project=${id}&name=${name}`) },
          { key: 'history', title: words.history, note: words.historyNote, icon: ClockCounterClockwiseIcon, onPress: () => router.push(`/history?project=${id}&name=${name}`) },
        ]}
      />

      <Section title={words.stages}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <ProgressBar percent={project.percent} />
          </View>
          <Text size="small">{text.percentDone(project.percent)}</Text>
        </View>
        {project.stages.length > 0 && <StageList stages={project.stages} />}
      </Section>

      <Section title={words.photos} link={words.addPhoto} onLink={() => router.push(`/photo?project=${id}`)}>
        <View style={{ gap: space.m }}>
          {photos.length === 0 && <Nothing title={words.noPhotos} />}
          {sharing.problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite">
              {sharing.problem}
            </Text>
          )}
          {photos.map((photo) => (
            <PhotoRow key={photo.id} photo={photo} title={photo.note || photo.stage} busy={sharing.busy && sharedId === photo.id} onShare={() => share(photo)} />
          ))}
        </View>
      </Section>
    </Screen>
  );
}

function Money({ title, amount, color }: { title: string; amount: number; color?: string }) {
  return (
    <View style={{ width: '50%' }}>
      <Text size="small" color={colors.muted}>
        {title}
      </Text>
      <Text size="heading" color={color}>
        {rupees(amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  money: { ...box, flexDirection: 'row', flexWrap: 'wrap', rowGap: space.m, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
});
