import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CheckIcon } from '@/icons';
import { colors, fonts, space } from '@/theme';

// Where the person is in a long form, under its title. ready says which steps are filled in, and canOpen which can be opened.
export function Steps({ titles, now, ready, canOpen, onChange }: { titles: readonly string[]; now: number; ready: (at: number) => boolean; canOpen: (at: number) => boolean; onChange: (at: number) => void }) {
  return (
    <View style={styles.row}>
      {titles.map((title, i) => {
        const on = i === now;
        const done = !on && ready(i);
        const open = canOpen(i);
        return (
          <Pressable key={title} accessibilityRole="button" accessibilityLabel={text.newQuotation.step(i + 1, title)} accessibilityState={{ selected: on, disabled: !open }} disabled={!open} onPress={() => onChange(i)} style={styles.step}>
            <View style={[styles.mark, on ? styles.on : done && styles.done]}>
              {done ? (
                <CheckIcon size={16} color={colors.white} weight="bold" />
              ) : (
                <Text size="small" color={on ? colors.navy : colors.white} maxFontSizeMultiplier={1.1} style={{ fontFamily: fonts.bold }}>
                  {String(i + 1)}
                </Text>
              )}
            </View>
            <Text size="small" color={on ? colors.white : colors.onNavy} numberOfLines={1} maxFontSizeMultiplier={1.1} style={on && { fontFamily: fonts.semibold }}>
              {title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: space.s, paddingBottom: space.s, backgroundColor: colors.navy },
  step: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
  mark: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, borderWidth: 1.5, borderColor: '#5B6B75' },
  on: { backgroundColor: colors.lightGold, borderColor: colors.lightGold },
  done: { backgroundColor: colors.green, borderColor: colors.green },
});
