import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { getPhotos } from '@/api/photos';
import { getPlan } from '@/api/plan';
import { getProject } from '@/api/projects';
import { Button } from '@/components/Button';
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
import { ClockCounterClockwiseIcon } from '@/icons';
import { box, colors, space } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.projectPage;

export default function ProjectPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => Promise.all([getProject(id), getPhotos(id), getPlan(id).catch(() => ({ stages: [], nextSteps: [] }))]), [id]), `project ${id}`, false);
  if (!data || failed) return <Loading failed={failed} retry={load} />;
  const [project, photos, plan] = data;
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

      <Button title={words.history} kind="small" icon={ClockCounterClockwiseIcon} onPress={() => router.push(`/history?project=${id}&name=${encodeURIComponent(project.name)}`)} />

      {plan.nextSteps.length > 0 && <NextSteps steps={plan.nextSteps} projectId={id} reload={load} />}
      {plan.stages.length > 0 && <PaymentPlan payments={plan.stages} projectId={id} />}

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
          {photos.map((photo) => (
            <PhotoRow key={photo.id} photo={photo} title={photo.note || photo.stage} />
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
