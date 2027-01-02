import { type Ref, type RefObject, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { FieldRef } from '@/components/Field';
import { inGroup, useInGroup } from '@/components/Group';
import { Text } from '@/components/Text';
import { colors, fonts, radius, space } from '@/theme';

type Props = { label: string; value: number | null; onChange: (value: number | null) => void; autoFocus?: boolean; ref?: Ref<FieldRef>; next?: RefObject<FieldRef | null> };

const grouped = (rupees: string) => Number(rupees).toLocaleString('en-IN');

// "2,45,600.5" gives ["245600", "5"]. Without a point the second part is missing.
function partsOf(typed: string): [rupees: string, paise?: string] {
  const [first, ...rest] = typed.split('.');
  const rupees = first.replace(/\D/g, '').slice(0, 11);
  return rest.length ? [rupees || '0', rest.join('').replace(/\D/g, '').slice(0, 2)] : [rupees];
}

const amountOf = ([rupees, paise]: ReturnType<typeof partsOf>) => (rupees ? Number(`${rupees}.${paise || 0}`) : null);
const shown = (value: number | null) => (value === null ? '' : value.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }));

// Rupee box: shows 1,63,000 or 1,63,000.50. Empty gives null, not zero.
export function AmountInput({ label, value, onChange, autoFocus, ref, next }: Props) {
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState('');
  const joined = useInGroup();
  const parts = partsOf(typed);
  // What was typed stays as it is, like "500." on the way to 500.50. A value set from outside, like Full amount, replaces it.
  const words = amountOf(parts) !== value ? shown(value) : parts[0] && [grouped(parts[0]), parts[1]].filter((part) => part !== undefined).join('.');
  const type = (next: string) => {
    setTyped(next);
    onChange(amountOf(partsOf(next)));
  };
  return (
    <View style={!joined && { gap: space.s }}>
      {!joined && <Text size="strong">{label}</Text>}
      <View style={joined ? [styles.joined, focused && inGroup.focused] : [styles.box, focused && { borderColor: colors.primary }]}>
        <Text size={joined ? 'body' : 'hero'} color={colors.muted} style={joined && styles.sign}>
          ₹
        </Text>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          maxFontSizeMultiplier={1.15}
          value={words}
          onChangeText={type}
          placeholder="0"
          placeholderTextColor={colors.placeholder}
          keyboardType="decimal-pad"
          {...(next && { returnKeyType: 'next' as const, submitBehavior: 'submit' as const, onSubmitEditing: () => next.current?.focus() })}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={joined ? [inGroup.input, styles.small] : styles.input}
        />
        {joined && (
          <Text size="small" color={colors.muted} maxFontSizeMultiplier={1.15} numberOfLines={1} style={inGroup.name}>
            {label}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.fieldBorder, borderRadius: radius.m, backgroundColor: colors.card },
  joined: { flexDirection: 'row' },
  sign: { position: 'absolute', left: 16, bottom: 8 },
  small: { flex: 1, minWidth: 0, paddingLeft: 32, fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', fontFamily: fonts.heading, fontSize: 30, color: colors.text },
});
