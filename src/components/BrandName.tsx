import type { ComponentProps } from 'react';
import { Text } from '@/components/Text';
import { colors } from '@/theme';

// The name on navy, in two colours like the web app
export function BrandName(props: ComponentProps<typeof Text>) {
  return (
    <Text color={colors.white} {...props}>
      Builder<Text {...props} color={colors.lightGold}>Docs</Text>
    </Text>
  );
}
