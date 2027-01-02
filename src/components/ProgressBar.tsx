import { View } from 'react-native';
import { colors } from '@/theme';

export function ProgressBar({ percent, color = colors.primary }: { percent: number; color?: string }) {
  return (
    <View style={{ height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.line }}>
      <View style={{ width: `${Math.min(100, percent)}%`, height: 8, borderRadius: 4, backgroundColor: color }} />
    </View>
  );
}
