import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Calendar } from '@/components/Calendar';
import { inGroup } from '@/components/Group';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { addDays, today } from '@/dates';
import { text } from '@/en';
import { dayWithYear } from '@/format';
import { CaretDownIcon } from '@/icons';
import { colors, space } from '@/theme';

type Props = { label: string; value: string; onChange: (day: string) => void; quick?: { title: string; day: string }[]; first?: string; last?: string; placeholder?: string; error?: string; optional?: boolean };

// The days a payment or expense is mostly saved for
export const paidDays = () => ({ quick: [{ title: text.todayOnly, day: today() }, { title: text.yesterday, day: addDays(today(), -1) }], first: addDays(today(), 0, -36), last: today() });

// One day, in a row of a Group. quick are the days most people choose. An optional one can be emptied again.
export function DayField({ label, value, onChange, quick = [], first = addDays(today(), 0, -120), last = addDays(today(), 0, 120), placeholder = text.noDate, error, optional = false }: Props) {
  const [open, setOpen] = useState(false);
  const shown = value ? (value === today() ? text.todayOnly : dayWithYear(value)) : placeholder;
  const choose = (day: string) => {
    onChange(day);
    setOpen(false);
  };
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        style={({ pressed }) => [inGroup.row, pressed && inGroup.focused]}
      >
        <View style={{ flex: 1 }}>
          <Text size="small" color={error ? colors.red : colors.muted}>
            {label}
          </Text>
          <Text color={value ? colors.text : colors.placeholder}>{shown}</Text>
        </View>
        <CaretDownIcon size={20} color={colors.muted} />
      </Pressable>
      {error && (
        <Text size="small" color={colors.red} accessibilityLiveRegion="polite" style={inGroup.error}>
          {error}
        </Text>
      )}
      <Sheet title={label} open={open} close={() => setOpen(false)}>
        {quick.length > 0 && (
          <View style={styles.quick}>
            {quick.map(({ title, day }) => (
              <Button key={title} title={title} kind="small" onPress={() => choose(day)} />
            ))}
          </View>
        )}
        {/* An old day outside the usual range is still shown in its own month */}
        <Calendar value={value} first={value && value < first ? value : first} last={value > last ? value : last} onChange={choose} />
        {optional && value !== '' && <Button title={text.clear} kind="link" onPress={() => choose('')} />}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({ quick: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, paddingVertical: space.s } });
