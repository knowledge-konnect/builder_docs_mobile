import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import type { Payment } from '@/api/plan';
import { Button } from '@/components/Button';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { rupees } from '@/format';
import { box, colors, space, status } from '@/theme';

const words = text.projectPage;
const tones = { not_asked: 'plain', draft: 'plain', asked: 'soon', part_paid: 'soon', paid: 'good', asked_elsewhere: 'plain' } as const;

// The payments the customer agreed to in the quotation
export function PaymentPlan({ payments, projectId }: { payments: Payment[]; projectId: string }) {
  return (
    <Section title={words.plan}>
      <View style={box}>
        {payments.map(({ id, name, amount, status: state }, i) => (
          <View key={id} style={[styles.row, i > 0 && styles.line]}>
            <View style={{ flex: 1 }}>
              <Text size="strong">{name}</Text>
              <Text size="small" color={status[tones[state]].text}>
                {words.planState[state]}
              </Text>
            </View>
            <Text size="strong">{rupees(amount)}</Text>
            {state === 'not_asked' && amount > 0 && <Button title={words.ask} label={`${words.ask}: ${name}`} kind="small" onPress={() => router.push(`/ask?project=${projectId}&payment=${id}`)} />}
          </View>
        ))}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s },
  line: { borderTopWidth: 1, borderColor: colors.line },
});
