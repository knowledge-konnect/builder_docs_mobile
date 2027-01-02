import { Image, View } from 'react-native';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { PlusIcon } from '@/icons';
import { box, colors, space } from '@/theme';

// A list with nothing in it. picture adds the logo, for a page that is otherwise empty. add is the button for what has to come first.
export function Nothing({ title, picture = false, add }: { title: string; picture?: boolean; add?: { title: string; onPress: () => void } }) {
  return (
    <View style={[box, { alignItems: 'center', gap: space.m, padding: space.l }]}>
      {picture && (
        <View style={{ padding: 28, borderRadius: 80, backgroundColor: colors.navy }}>
          <Image source={require('../../assets/logo.png')} style={{ width: 72, height: 72 }} />
        </View>
      )}
      <Text color={colors.muted} style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {add && <Button title={add.title} icon={PlusIcon} onPress={add.onPress} />}
    </View>
  );
}
