import type { ComponentProps } from 'react';
import { Text } from '@/components/Text';
import { colors } from '@/theme';

// The name on navy, in the same two colours as on the website
export function BrandName(props: ComponentProps<typeof Text>) {
  return (
    <Text color={colors.white} {...props}>
      Builder<Text {...props} color={colors.nameGold}>Docs</Text>
    </Text>
  );
}
