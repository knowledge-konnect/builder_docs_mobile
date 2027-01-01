import { View } from 'react-native';
import { Text } from '@/components/Text';
import { box, colors, space } from '@/theme';

export function Nothing({ title }: { title: string }) {
  return (
    <View style={[box, { padding: space.l }]}>
      <Text color={colors.muted} style={{ textAlign: 'center' }}>
        {title}
      </Text>
    </View>
  );
}
