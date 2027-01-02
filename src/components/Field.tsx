import { type ComponentRef, type Ref, type RefObject, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { inGroup, useInGroup } from '@/components/Group';
import { IconButton } from '@/components/IconButton';
import { maxGrow, Text } from '@/components/Text';
import { text } from '@/en';
import { EyeIcon, EyeSlashIcon, type Icon } from '@/icons';
import { colors, fonts, radius, space } from '@/theme';

export type FieldRef = ComponentRef<typeof TextInput>;

type Props = TextInputProps & { label: string; error?: string; hint?: string; password?: boolean; icon?: Icon; ref?: Ref<FieldRef>; next?: RefObject<FieldRef | null> };

// icon is only for the pages before the app opens. next is the field that the Next key on the keyboard opens
export function Field({ label, error, hint, password = false, icon: Icon, next, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(password);
  const joined = useInGroup();
  const borderColor = error ? colors.red : focused ? colors.primary : colors.fieldBorder;
  return (
    <View style={!joined && { gap: space.s }}>
      {!joined && <Text size="strong">{label}</Text>}
      <View style={joined ? [styles.joined, focused && inGroup.focused] : [styles.box, { borderColor }]}>
        {Icon && !joined && (
          <View style={{ paddingLeft: 14, pointerEvents: 'none' }}>
            <Icon size={22} color={colors.primaryText} />
          </View>
        )}
        <TextInput
          accessibilityLabel={label}
          maxFontSizeMultiplier={maxGrow}
          placeholderTextColor={colors.placeholder}
          {...(next && { returnKeyType: 'next' as const, submitBehavior: 'submit' as const, onSubmitEditing: () => next.current?.focus() })}
          {...props}
          secureTextEntry={hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, !!Icon && !joined && { paddingLeft: 10 }, joined ? [inGroup.input, props.multiline && styles.lines] : props.multiline && styles.tall]}
        />
        {joined && (
          <Text size="small" color={error ? colors.red : colors.muted} maxFontSizeMultiplier={1.15} numberOfLines={1} style={inGroup.name}>
            {label}
          </Text>
        )}
        {password && (
          <IconButton
            icon={hidden ? EyeIcon : EyeSlashIcon}
            label={hidden ? text.showPassword : text.hidePassword}
            color={colors.primaryText}
            onPress={() => setHidden(!hidden)}
          />
        )}
      </View>
      {(error ?? hint) && (
        <Text size="small" color={error ? colors.red : colors.muted} accessibilityLiveRegion="polite" style={joined && inGroup.error}>
          {error ?? hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: 56, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: radius.m, backgroundColor: colors.card },
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', paddingHorizontal: 16, fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  joined: { flexDirection: 'row', alignItems: 'center' },
  lines: { minHeight: 110, lineHeight: 24, textAlignVertical: 'top' },
  tall: { minHeight: 280, paddingVertical: space.m, lineHeight: 24, textAlignVertical: 'top' },
});
