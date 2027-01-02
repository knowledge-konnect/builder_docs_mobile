import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { InvoiceItem } from '@/api/invoices';
import { AmountInput } from '@/components/AmountInput';
import { Button } from '@/components/Button';
import { Field, type FieldRef } from '@/components/Field';
import { Group } from '@/components/Group';
import { NumberField } from '@/components/NumberField';
import { Select } from '@/components/Select';
import { Totals } from '@/components/Totals';
import { UsualItems } from '@/components/UsualItems';
import { text } from '@/en';
import { gstRates, invoiceUnits } from '@/quotationLists';
import { keepItem } from '@/recent';
import { colors, space } from '@/theme';

const words = text.invoice;
const form = text.newQuotation;

// One line of an invoice, which opens from the bottom
export function InvoiceItemForm({ item, gst, save, remove }: { item: InvoiceItem; gst: boolean; save: (item: InvoiceItem) => void; remove?: () => void }) {
  const [now, setNow] = useState(item);
  const set = (change: Partial<InvoiceItem>) => setNow({ ...now, ...change });
  const isNew = !item.name.trim() && !item.rate;
  const quantityField = useRef<FieldRef>(null);
  const rateField = useRef<FieldRef>(null);
  const units = [...invoiceUnits, ...(now.unit && !invoiceUnits.includes(now.unit) ? [now.unit] : [])];
  const rates = [...gstRates, ...(gstRates.includes(now.gst) ? [] : [now.gst])];
  const before = now.quantity * (now.rate ?? 0);
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View style={{ gap: space.l, paddingVertical: space.m }}>
        <Group>
          <Field next={quantityField} label={words.work} placeholder={words.workExample} value={now.name} onChangeText={(name) => set({ name })} maxLength={300} />
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1 }}>
              <NumberField ref={quantityField} next={rateField} label={form.quantity} value={now.quantity} onChange={(quantity) => set({ quantity: quantity ?? 0 })} />
            </View>
            <View style={styles.beside}>
              <AmountInput ref={rateField} label={form.rate} value={now.rate} onChange={(rate) => set({ rate })} />
            </View>
          </View>
          <Select label={form.unit} options={units.map((one) => ({ value: one, title: one === 'nos' ? 'Nos' : one }))} value={now.unit} onChange={(unit) => set({ unit })} />
          {gst && <Select label={words.gst} options={rates.map((one) => ({ value: String(one), title: `${one}%` }))} value={String(now.gst)} onChange={(rate) => set({ gst: Number(rate) })} />}
          {gst && <Field label={words.hsn} hint={words.hsnNote} value={now.hsn} onChangeText={(hsn) => set({ hsn: hsn.replace(/\D/g, '').slice(0, 8) })} keyboardType="number-pad" />}
        </Group>
        {isNew && <UsualItems list="sold" typed={now.name} onPress={({ name, unit, rate }) => { set({ name, unit, rate }); quantityField.current?.focus(); }} />}
        <Totals lines={[{ name: gst ? words.beforeGst : text.amount, amount: Math.round(before * 100) / 100 }]} />
        <Button title={text.done} disabled={!now.name.trim() || before <= 0} onPress={() => { keepItem('sold', { name: now.name.trim(), unit: now.unit, rate: now.rate ?? 0 }); save({ ...now, name: now.name.trim() }); }} />
        {remove && <Button title={form.remove} kind="danger" onPress={remove} />}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({ beside: { flex: 1, borderLeftWidth: 1, borderColor: colors.line } });
