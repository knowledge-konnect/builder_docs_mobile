import { type Ref, type RefObject, useState } from 'react';
import { Field, type FieldRef } from '@/components/Field';

// Digits and one dot
export const toNumber = (typed: string) => Number(typed.replace(/[^\d.]/g, '')) || 0;

// Keeps what was typed, like "12." on the way to 12.5
export function NumberField({ label, value, onChange, error, ref, next }: { ref?: Ref<FieldRef>; next?: RefObject<FieldRef | null>; label: string; value: number | null; onChange: (value: number | null) => void; error?: string }) {
  const [typed, setTyped] = useState(value ? String(value) : '');
  const shown = toNumber(typed) === (value ?? 0) ? typed : String(value);
  return (
    <Field
      ref={ref}
      next={next}
      label={label}
      value={shown}
      onChangeText={(next) => {
        setTyped(next);
        onChange(toNumber(next) || null);
      }}
      keyboardType="decimal-pad"
      error={error}
    />
  );
}
