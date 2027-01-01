import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Guide } from '@/api/guide';
import { List } from '@/components/List';
import { ProgressBar } from '@/components/ProgressBar';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { BuildingsIcon, CaretRightIcon, CheckIcon } from '@/icons';
import { box, colors, space } from '@/theme';

const words = text.guide;
const steps = [
  { key: 'customer', href: '/new-person?type=customer' },
  { key: 'quotation', href: '/new-quotation' },
  { key: 'project', href: '/new-project' },
  { key: 'payment', href: '/payment' },
] as const satisfies { key: keyof Guide['done']; href: Href }[];

// The first steps of a new company, until they are done, and accepted quotations that wait for a project
export function StartGuide({ guide }: { guide: Guide }) {
  const next = steps.find(({ key }) => !guide.done[key]);
  const [accepted] = guide.readyForProject;
  const done = steps.filter(({ key }) => guide.done[key]).length;
  return (
    <>
      {guide.readyForProject.length > 0 && (
        <List rows={guide.readyForProject.map(({ quotationId, customerName }) => ({ key: quotationId, icon: BuildingsIcon, title: words.accepted(customerName ?? ''), note: words.create, noteColor: colors.primaryText, onPress: () => router.push(`/new-project?quotation=${quotationId}`) }))} />
      )}
      {next && (
        <Section title={words.title}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <View style={{ flex: 1 }}>
              <ProgressBar percent={(done / steps.length) * 100} />
            </View>
            <Text size="small">{words.done(done, steps.length)}</Text>
          </View>
          <View style={[box, { overflow: 'hidden' }]}>
            {steps.map(({ key, href }, i) => {
              const isDone = guide.done[key];
              const isNext = key === next.key;
              return (
                <Pressable key={key} accessibilityRole="button" accessibilityState={{ disabled: !isNext }} disabled={!isNext} onPress={() => router.push(key === 'project' && accepted ? `/new-project?quotation=${accepted.quotationId}` : href)} style={({ pressed }) => [styles.row, i > 0 && styles.line, (isNext || pressed) && { backgroundColor: colors.soft }]}>
                  <View style={[styles.mark, isDone ? { backgroundColor: colors.green } : isNext ? { backgroundColor: colors.primary } : styles.later]}>
                    {isDone ? <CheckIcon size={18} color={colors.white} weight="bold" /> : <Text size="strong" color={isNext ? colors.white : colors.muted}>{`${i + 1}`}</Text>}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text size="strong" color={isNext ? colors.text : colors.muted}>
                      {words[key].title}
                    </Text>
                    {isNext && (
                      <Text size="small" color={colors.muted}>
                        {words[key].note}
                      </Text>
                    )}
                  </View>
                  {isNext && <CaretRightIcon size={20} color={colors.muted} />}
                </Pressable>
              );
            })}
          </View>
        </Section>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s },
  line: { borderTopWidth: 1, borderColor: colors.line },
  mark: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  later: { borderWidth: 1.5, borderColor: colors.border },
});
