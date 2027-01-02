import { View } from 'react-native';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { rupees } from '@/format';
import { colors, space } from '@/theme';

const words = text.budget;

// How much of a project's budget is spent
export function Budget({ budget, spent }: { budget: number; spent: number }) {
  const over = spent > budget;
  const color = over ? colors.red : colors.green;
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <Text color={colors.muted} style={{ flex: 1 }}>
          {words.title}
        </Text>
        <Text size="strong" color={color}>
          {over ? words.over(rupees(spent - budget)) : words.left(rupees(budget - spent))}
        </Text>
      </View>
      <ProgressBar percent={(spent / budget) * 100} color={over ? colors.red : colors.primary} />
      <Text size="small" color={colors.muted}>
        {words.used(Math.round((spent / budget) * 100), rupees(budget))}
      </Text>
    </View>
  );
}
