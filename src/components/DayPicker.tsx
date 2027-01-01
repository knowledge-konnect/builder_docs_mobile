import { useState } from 'react';
import { Keyboard } from 'react-native';
import { Calendar } from '@/components/Calendar';
import { Choices } from '@/components/Choices';
import { Sheet } from '@/components/Sheet';
import { addDays, today } from '@/dates';
import { text } from '@/en';
import { shortDay } from '@/format';

// Today, yesterday or an earlier day, up to a year back
export function DayPicker({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const first = addDays(today(), 0, -12);
  const yesterday = addDays(today(), -1);
  const quick = [today(), yesterday];
  const options = [
    { value: today(), title: text.todayOnly },
    { value: yesterday, title: text.yesterday },
    { value: 'other', title: quick.includes(value) ? text.otherDay : shortDay(value) },
  ];
  return (
    <>
      <Choices
        label={label}
        options={options}
        value={quick.includes(value) ? value : 'other'}
        onChange={(chosen) => {
          Keyboard.dismiss();
          if (chosen === 'other') setOpen(true);
          else onChange(chosen);
        }}
      />
      <Sheet title={label} open={open} close={() => setOpen(false)}>
        <Calendar
          value={value}
          first={first}
          last={today()}
          onChange={(chosen) => {
            onChange(chosen);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}
