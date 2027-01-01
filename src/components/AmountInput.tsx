import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Text } from '@/components/Text';
import { colors, fonts, radius, space } from '@/theme';

type Props = { label: string; value: number | null; onChange: (value: number | null) => void; autoFocus?: boolean };

const grouped = (rupees: string) => Number(rupees).toLocaleString('en-IN');

// "2,45,600.5" gives ["245600", "5"]. Without a point the second part is missing.
function partsOf(typed: string): [rupees: string, paise?: string] {
  const [first, ...rest] = typed.split('.');
  const rupees = first.replace(/\D/g, '').slice(0, 8);
  return rest.length ? [rupees || '0', rest.join('').replace(/\D/g, '').slice(0, 2)] : [rupees];
}

const amountOf = ([rupees, paise]: ReturnType<typeof partsOf>) => (rupees ? Number(`${rupees}.${paise || 0}`) : null);
const shown = (value: number | null) => (value === null ? '' : value.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }));

// Rupee box: shows 1,63,000 or 1,63,000.50. Empty gives null, not zero.
export function AmountInput({ label, value, onChange, autoFocus }: Props) {
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState('');
  const parts = partsOf(typed);
  // What was typed stays as it is, like "500." on the way to 500.50. A value set from outside, like Full amount, replaces it.
  const words = amountOf(parts) !== value ? shown(value) : parts[0] && [grouped(parts[0]), parts[1]].filter((part) => part !== undefined).join('.');
  const type = (next: string) => {
    setTyped(next);
    onChange(amountOf(partsOf(next)));
  };
  return (
    <View style={{ gap: space.s }}>
      <Text size="strong">{label}</Text>
      <View style={[styles.box, focused && { borderColor: colors.primary }]}>
        <Text size="hero" color={colors.muted}>
          ₹
        </Text>
        <TextInput
          accessibilityLabel={label}
          maxFontSizeMultiplier={1.15}
          value={words}
          onChangeText={type}
          placeholder="0"
          placeholderTextColor={colors.placeholder}
          keyboardType="decimal-pad"
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: 16, borderWidth: 1.5, borderColor: colors.fieldBorder, borderRadius: radius.m, backgroundColor: colors.card },
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', fontFamily: fonts.heading, fontSize: 30, color: colors.text },
});
