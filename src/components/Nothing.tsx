import { View } from 'react-native';
import { Builder } from '@/components/Builder';
import { Text } from '@/components/Text';
import { box, colors, space } from '@/theme';

// A list with nothing in it. picture adds the builder, for a page that is otherwise empty.
export function Nothing({ title, picture = false }: { title: string; picture?: boolean }) {
  return (
    <View style={[box, { alignItems: 'center', gap: space.m, padding: space.l }]}>
      {picture && (
        <View style={{ padding: space.m, borderRadius: 80, backgroundColor: colors.navy }}>
          <Builder size={104} />
        </View>
      )}
      <Text color={colors.muted} style={{ textAlign: 'center' }}>
        {title}
      </Text>
    </View>
  );
}
