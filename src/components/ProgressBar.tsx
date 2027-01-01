import { View } from 'react-native';
import { colors } from '@/theme';

export function ProgressBar({ percent }: { percent: number }) {
  return (
    <View style={{ height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.line }}>
      <View style={{ width: `${percent}%`, height: 8, borderRadius: 4, backgroundColor: colors.primary }} />
    </View>
  );
}
