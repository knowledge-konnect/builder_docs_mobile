import { type ReactElement, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { IconButton } from '@/components/IconButton';
import { Nothing } from '@/components/Nothing';
import { maxGrow, Text } from '@/components/Text';
import { text } from '@/en';
import { MagnifyingGlassIcon, XIcon } from '@/icons';
import { colors, fonts, radius, space } from '@/theme';

const words = text.find;
const long = 8; // a shorter list needs no search

// Search and filters for a list. words gives what can be searched, and filters are shown only when something fits them.
// bar goes above the list. empty is for a search that finds nothing.
export function useFind<T>(list: T[], { words: wordsOf, hint, filters = [] }: { words: (one: T) => string; hint: string; filters?: { title: string; is: (one: T) => boolean }[] }) {
  const [typed, setTyped] = useState('');
  const [filter, setFilter] = useState('');
  const needed = list.length > long;
  const parts = typed.toLowerCase().split(/\s+/).filter(Boolean);
  const choices = filters.map((one) => ({ ...one, many: list.filter(one.is).length })).filter((one) => one.many > 0);
  const chosen = choices.find((one) => one.title === filter);
  const on = needed && (parts.length > 0 || !!chosen);
  const found = on
    ? list.filter((one) => {
        const all = wordsOf(one).toLowerCase();
        return (!chosen || chosen.is(one)) && parts.every((part) => all.includes(part));
      })
    : list;

  const chip = (title: string, value: string, many?: number) => (
    <Pressable key={title} accessibilityRole="radio" accessibilityState={{ checked: (chosen?.title ?? '') === value }} onPress={() => setFilter(value)} style={[styles.chip, (chosen?.title ?? '') === value && styles.on]}>
      <Text size="small" color={(chosen?.title ?? '') === value ? colors.white : colors.text} style={{ fontFamily: fonts.semibold }}>
        {many ? `${title} ${many}` : title}
      </Text>
    </Pressable>
  );
  const bar: ReactElement | null = needed ? (
    <View style={{ gap: space.s }}>
      <View style={styles.box}>
        <MagnifyingGlassIcon size={20} color={colors.muted} />
        <TextInput accessibilityLabel={text.search} placeholder={hint} placeholderTextColor={colors.placeholder} maxFontSizeMultiplier={maxGrow} value={typed} onChangeText={setTyped} autoCorrect={false} returnKeyType="search" style={styles.input} />
        {typed !== '' && <IconButton icon={XIcon} color={colors.muted} label={words.clear} onPress={() => setTyped('')} />}
      </View>
      {choices.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup" style={styles.chips} contentContainerStyle={{ gap: space.s, paddingHorizontal: space.l }}>
          {chip(words.all, '')}
          {choices.map((one) => chip(one.title, one.title, one.many))}
        </ScrollView>
      )}
    </View>
  ) : null;
  return { found, on, bar, empty: <Nothing title={words.nothing} /> };
}

const styles = StyleSheet.create({
  box: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingLeft: 14, borderWidth: 1, borderColor: colors.fieldBorder, borderRadius: radius.m, backgroundColor: colors.card },
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  chips: { flexGrow: 0, marginHorizontal: -space.l }, // to the edges of the phone
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 22, backgroundColor: colors.card },
  on: { borderColor: colors.navy, backgroundColor: colors.navy },
});
