import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { colors, radius, space } from '@/theme';

// What is pending, and a button that fills it in
export function FullAmount({ title, note, onPress }: { title: string; note: string; onPress?: () => void }) {
  return (
    <View style={styles.box}>
      <View style={{ flex: 1 }}>
        <Text size="strong">{title}</Text>
        <Text size="small" color={colors.muted}>
          {note}
        </Text>
      </View>
      {onPress && <Button title={text.fullAmount} kind="small" onPress={onPress} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.m, paddingLeft: 16, borderRadius: radius.l, backgroundColor: colors.soft },
});
