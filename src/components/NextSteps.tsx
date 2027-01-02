import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { finishProject, type Plan, setWork, startFurther, type Step } from '@/api/plan';
import { Button } from '@/components/Button';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { dueWords, rupees } from '@/format';
import { box, colors, radius, space, status } from '@/theme';
import { useSave } from '@/useSave';

const words = text.projectPage.step;

// What to do next on a project: one thing for money and one for work
export function NextSteps({ steps, projectId, reload }: { steps: Plan['nextSteps']; projectId: string; reload: () => Promise<void> }) {
  const saving = useSave();
  const [further, setFurther] = useState<string>();
  // The button stays busy until the new steps are here
  const save = (work: () => Promise<void>) => saving.run(() => work().then(reload), saving.stop);

  function show(step: Step): { title: string; note?: string; late?: boolean; button: string; onPress: () => void } {
    switch (step.kind) {
      case 'collect':
        return { title: words.collect(rupees(step.amount)), note: [step.stageName, step.dueDate && dueWords(step.dueDate.slice(0, 10)).words].filter(Boolean).join(', '), late: step.overdue, button: words.collectButton, onPress: () => router.push(`/payment?from=${projectId}`) };
      case 'ask_payment':
        return { title: words.ask(rupees(step.amount)), note: step.stageName, button: words.askButton, onPress: () => router.push(`/ask?project=${projectId}&payment=${step.paymentStageId}`) };
      case 'start_work': {
        const later = step.laterStages?.find((one) => one.id === further);
        return { title: words.start(later?.name ?? step.stageName), note: later && words.earlier, button: words.startButton, onPress: () => save(() => (later ? startFurther(later.id) : setWork(step.stageId, 'in_progress'))) };
      }
      case 'finish_work':
        return { title: words.finish(step.stageName), button: words.finishButton, onPress: () => save(() => setWork(step.stageId, 'completed')) };
      case 'close_project':
        return { title: words.close, button: words.closeButton, onPress: () => save(() => finishProject(projectId)) };
    }
  }

  return (
    <Section title={text.projectPage.next}>
      <View style={styles.list}>
        {steps.map((step) => {
          const { title, note, late, button, onPress } = show(step);
          const saves = step.kind !== 'collect' && step.kind !== 'ask_payment';
          return (
            <View key={step.kind} style={styles.step}>
              <View>
                <Text size="strong">{title}</Text>
                {note && (
                  <Text size="small" color={late ? status.late.text : colors.muted}>
                    {note}
                  </Text>
                )}
              </View>
              {step.kind === 'start_work' && !!step.laterStages?.length && <Select label={words.further} placeholder={words.choose} options={[{ id: step.stageId, name: step.stageName }, ...step.laterStages].map(({ id, name }) => ({ value: id, title: name }))} value={further} onChange={setFurther} />}
              <Button title={button} kind={saves ? 'small' : 'smallMain'} busy={saves && saving.busy} onPress={onPress} />
            </View>
          );
        })}
      </View>
      {saving.problem !== '' && (
        <Text color={colors.red} accessibilityLiveRegion="polite">
          {saving.problem}
        </Text>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m },
  step: { ...box, gap: space.m, padding: 16, backgroundColor: '#FFFFFF', borderColor: colors.lightGold, borderRadius: radius.l },
});
