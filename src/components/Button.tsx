import type { Icon } from '@/icons';
import { Pressable, StyleSheet } from 'react-native';
import { Dots } from '@/components/Dots';
import { Text } from '@/components/Text';
import { colors, radius, space } from '@/theme';

type Props = {
  title: string;
  label?: string; // for screen readers, when the title alone is not clear
  onPress: () => void;
  kind?: 'main' | 'outline' | 'small' | 'smallGreen' | 'smallMain' | 'link' | 'text' | 'danger' | 'whatsapp' | 'missing';
  icon?: Icon;
  disabled?: boolean;
  busy?: boolean;
};

const ink = { main: colors.white, outline: colors.text, small: colors.primaryText, smallGreen: colors.green, smallMain: colors.white, link: colors.primaryText, text: colors.primaryText, whatsapp: colors.white, danger: colors.red, missing: colors.text };

export function Button({ title, label = title, onPress, kind = 'main', icon: Icon, disabled = false, busy = false }: Props) {
  const color = disabled ? (kind === 'main' ? colors.text : colors.muted) : ink[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      onPress={() => onPress()}
      style={({ pressed }) => [styles.base, styles[kind], disabled && kind === 'main' && styles.off, pressed && styles.pressed]}
    >
      {busy ? <Dots color={color} /> : Icon && <Icon size={24} color={color} weight="bold" />}
      <Text size="strong" color={color} style={{ flexShrink: 1 }}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 56, paddingHorizontal: space.l, paddingVertical: space.s, borderRadius: radius.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s },
  main: { backgroundColor: colors.primary },
  outline: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.fieldBorder },
  whatsapp: { backgroundColor: colors.green },
  small: { minHeight: 48, paddingHorizontal: 16, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.card },
  smallGreen: { minHeight: 48, paddingHorizontal: space.xs, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card },
  smallMain: { minHeight: 48, paddingHorizontal: space.xs, backgroundColor: colors.primary },
  danger: { borderWidth: 1.5, borderColor: colors.red, backgroundColor: colors.card },
  link: { minHeight: 48 },
  text: { minHeight: 48, paddingHorizontal: 0 }, // beside a heading
  missing: { backgroundColor: colors.border }, // says what has to be filled in first
  off: { backgroundColor: colors.border },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
});
