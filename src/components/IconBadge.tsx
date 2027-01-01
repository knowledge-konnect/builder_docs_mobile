import { View } from 'react-native';
import type { Icon } from '@/icons';
import { colors, radius, status } from '@/theme';

const tones = {
  gold: { ink: colors.primaryText, fill: colors.lightGold, back: colors.soft },
  green: { ink: colors.green, fill: colors.green, back: status.good.back },
  red: { ink: colors.red, fill: colors.red, back: status.late.back },
  navy: { ink: colors.navy, fill: colors.lightGold, back: '#E9ECEE' },
};
export type BadgeTone = keyof typeof tones;

// A two-colour icon on a soft square, the same in every list. An arrow is bold, because it has no inside to colour.
export function IconBadge({ icon: Icon, tone = 'gold', size = 44, bold = false }: { icon: Icon; tone?: BadgeTone; size?: number; bold?: boolean }) {
  const { ink, fill, back } = tones[tone];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', borderRadius: radius.m, backgroundColor: back }}>
      <Icon size={size * 0.58} color={ink} weight={bold ? 'bold' : 'duotone'} duotoneColor={fill} duotoneOpacity={0.45} />
    </View>
  );
}
