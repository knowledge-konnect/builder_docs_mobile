import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { inGroup, useInGroup } from '@/components/Group';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { CaretDownIcon, CheckIcon, PlusIcon } from '@/icons';
import { keepRecent, recentOf } from '@/recent';
import { colors, radius, space } from '@/theme';

type Props = { label: string; placeholder?: string; options: { value: string; title: string; note?: string }[]; value?: string; onChange: (value: string) => void; add?: { title: string; onPress: (typed: string) => void }; recent?: string };

const long = 8; // more than this needs a search box
const few = 5; // all of them are on the screen anyway

// Pick one from a longer list, which opens from the bottom. add is for a name that is not in it yet, and gets what was typed.
// With nothing to pick, a tap opens the page to add one. recent names the list, to show what was chosen last on top.
export function Select({ label, placeholder = '', options, value, onChange, add, recent }: Props) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const joined = useInGroup();
  const chosen = options.find((one) => one.value === value);
  const search = typed.trim().toLowerCase();
  const found = search ? options.filter((one) => one.value !== '' && `${one.title} ${one.note ?? ''}`.toLowerCase().includes(search)) : options;
  // Also one that was added on its own page, and not what the form opened with
  const before = useRef(value);
  useEffect(() => {
    if (recent && value && value !== before.current) keepRecent(recent, value);
    before.current = value;
  }, [recent, value]);
  const last = recent && open && !search && options.length > few ? recentOf(recent).flatMap((id) => options.find((one) => one.value === id) ?? []) : [];
  const rest = found.filter((one) => !last.includes(one));
  const close = () => {
    setOpen(false);
    setTyped('');
  };
  const addNew = () => {
    close();
    add?.onPress(typed.trim());
  };
  return (
    <View style={!joined && { gap: space.s }}>
      {!joined && <Text size="strong">{label}</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${chosen?.title ?? placeholder}`}
        onPress={() => {
          Keyboard.dismiss();
          if (add && !options.some((one) => one.value !== '')) addNew();
          else setOpen(true);
        }}
        style={({ pressed }) => [joined ? inGroup.row : styles.field, joined && pressed && inGroup.focused]}
      >
        <View style={{ flex: 1 }}>
          {joined && (
            <Text size="small" color={colors.muted} numberOfLines={1}>
              {label}
            </Text>
          )}
          <Text color={chosen ? colors.text : colors.placeholder} numberOfLines={1}>
            {chosen?.title ?? placeholder}
          </Text>
        </View>
        <CaretDownIcon size={20} color={colors.muted} />
      </Pressable>
      <Sheet title={label} open={open} close={close}>
        {options.length > long && (
          <View style={{ paddingVertical: space.s }}>
            <Field label={text.search} placeholder={text.searchExample} value={typed} onChangeText={setTyped} autoCorrect={false} />
          </View>
        )}
        <ScrollView style={{ maxHeight: 400, flexShrink: 1 }} keyboardShouldPersistTaps="handled">
          {found.length === 0 && (
            <Text color={colors.muted} style={{ paddingVertical: space.m }}>
              {text.notFound(typed.trim())}
            </Text>
          )}
          {[...last, ...rest].map((one, i) => (
            <View key={one.value}>
              {last.length > 0 && (i === 0 || i === last.length) && (
                <Text size="small" color={colors.muted} style={styles.heading}>
                  {i === 0 ? text.recent : text.all}
                </Text>
              )}
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: one.value === value }}
                onPress={() => {
                  close();
                  onChange(one.value);
                }}
                style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.soft }]}
              >
                <View style={{ flex: 1 }}>
                  <Text size="strong">{one.title}</Text>
                  {one.note && (
                    <Text size="small" color={colors.muted}>
                      {one.note}
                    </Text>
                  )}
                </View>
                {one.value === value && <CheckIcon size={24} color={colors.primaryText} weight="bold" />}
              </Pressable>
            </View>
          ))}
        </ScrollView>
        {add && (
          <Button
            title={search && !found.some((one) => one.title.toLowerCase() === search) ? text.addTyped(typed.trim()) : add.title}
            kind="outline"
            icon={PlusIcon}
            onPress={addNew}
          />
        )}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { paddingTop: space.m, paddingBottom: space.xs },
  field: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.fieldBorder, borderRadius: radius.m, backgroundColor: colors.card },
  option: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: space.m, borderTopWidth: 1, borderColor: colors.line },
});
