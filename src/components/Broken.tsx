import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { IconBadge } from '@/components/IconBadge';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { WarningCircleIcon } from '@/icons';
import { reportProblem } from '@/problems';
import { colors, space } from '@/theme';

// In place of a page that broke, so the app does not close
export function Broken({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => reportProblem(error), [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.l, padding: space.xl, backgroundColor: colors.page }}>
      <IconBadge icon={WarningCircleIcon} size={72} />
      <Text size="heading">{text.broken.title}</Text>
      <Text color={colors.muted} style={{ textAlign: 'center' }}>
        {text.broken.note}
      </Text>
      <Button title={text.tryAgain} onPress={() => void retry()} />
    </View>
  );
}
