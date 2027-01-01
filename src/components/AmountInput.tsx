import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Text } from '@/components/Text';
import { colors, fonts, radius, space } from '@/theme';

type Props = { label: string; value: number | null; onChange: (value: number | null) => void; autoFocus?: boolean };

// Rupee box: whole rupees only. Accepts digits only and shows 1,63,000. Empty gives null, not zero.
export function AmountInput({ label, value, onChange, autoFocus }: Props) {
  const [focused, setFocused] = useState(false);
  const type = (typed: string) => {
    const digits = typed.split('.')[0].replace(/\D/g, '').slice(0, 8);
    onChange(digits ? Number(digits) : null);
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
          value={value === null ? '' : value.toLocaleString('en-IN')}
          onChangeText={type}
          placeholder="0"
          placeholderTextColor={colors.placeholder}
          keyboardType="number-pad"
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
