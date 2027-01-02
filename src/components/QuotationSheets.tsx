import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { costOf, type Stage, type Work } from '@/api/quotations';
import { Button } from '@/components/Button';
import { Field, type FieldRef } from '@/components/Field';
import { Group } from '@/components/Group';
import { NumberField, toNumber } from '@/components/NumberField';
import { Chips } from '@/components/Points';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { UsualItems } from '@/components/UsualItems';
import { text } from '@/en';
import { rupees } from '@/format';
import { sectionNames, units } from '@/quotationLists';
import { keepItem } from '@/recent';
import { box, colors, space } from '@/theme';

// What opens from the bottom in the quotation form: one work, one section, one payment
const words = text.newQuotation;
const other = 'other';

export function WorkForm({ item, section: first, sections, save, remove }: { item?: Work; section: number; sections: string[]; save: (item: Work) => void; remove: () => void }) {
  const [name, setName] = useState(item?.name ?? '');
  const [quantity, setQuantity] = useState(item ? String(item.quantity) : '');
  const [unit, setUnit] = useState(item?.unit ?? '');
  const [typesUnit, setTypesUnit] = useState(unit !== '' && !units.includes(unit)); // a unit that is not in the list
  const [rate, setRate] = useState(item ? String(item.rate) : '');
  const [section, setSection] = useState(item?.section ?? first);
  const quantityField = useRef<FieldRef>(null);
  const rateField = useRef<FieldRef>(null);
  const typed: Work = { ...item, section, name: name.trim(), quantity: toNumber(quantity), unit: unit.trim(), rate: toNumber(rate), ...(item && unit.trim() !== item.unit && { unitId: null }) };
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <Group>
          <Field next={item?.note ? undefined : quantityField} label={item?.note ? words.note : words.name} value={name} onChangeText={setName} placeholder={words.nameExample} />
          {sections.length > 1 && <Select label={words.inSection} options={sections.map((title, i) => ({ value: String(i), title }))} value={String(section)} onChange={(at) => setSection(Number(at))} />}
          {!item?.note && (
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1 }}>
                <Field ref={quantityField} next={rateField} label={words.quantity} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
              </View>
              <View style={styles.beside}>
                <Field ref={rateField} label={words.rate} value={rate} onChangeText={setRate} keyboardType="decimal-pad" />
              </View>
            </View>
          )}
          {!item?.note && (
            <Select
              label={words.unit}
              placeholder={text.expense.choose}
              options={[...units.map((one) => ({ value: one, title: one })), { value: other, title: words.otherUnit }]}
              value={typesUnit ? other : unit}
              onChange={(next) => {
                setTypesUnit(next === other);
                setUnit(next === other ? '' : next);
              }}
            />
          )}
          {!item?.note && typesUnit && <Field label={words.otherUnit} value={unit} onChangeText={setUnit} placeholder={words.unitExample} autoCapitalize="none" />}
        </Group>
        {!item && (
          <UsualItems
            list="sold"
            typed={name}
            onPress={(one) => {
              setName(one.name);
              setUnit(one.unit);
              setTypesUnit(one.unit !== '' && !units.includes(one.unit));
              setRate(String(one.rate));
              quantityField.current?.focus();
            }}
          />
        )}
        {!item?.note && (
          <View style={styles.total}>
            <Text style={{ flex: 1 }}>{text.amount}</Text>
            <Text size="heading">{rupees(costOf(typed))}</Text>
          </View>
        )}
        <Button title={text.done} disabled={!typed.name || (!item?.note && (!typed.quantity || !typed.rate))} onPress={() => { if (!item?.note) keepItem('sold', typed); save(typed); }} />
        {item && <Button title={words.remove} kind="danger" onPress={remove} />}
      </View>
    </ScrollView>
  );
}

// works is how many would go with the section
export function SectionForm({ title, used, works, save, remove }: { title?: string; used: string[]; works: number; save: (title: string) => void; remove?: () => void }) {
  const [name, setName] = useState(title ?? '');
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <Group>
          <Field label={words.sectionName} value={name} onChangeText={setName} placeholder={words.sectionExample} autoCapitalize="words" />
        </Group>
        <View style={{ marginHorizontal: -16 }}>
          <Chips titles={sectionNames.filter((one) => one !== name && !used.includes(one))} onPress={save} />
        </View>
        <Button title={text.done} disabled={!name.trim()} onPress={() => save(name.trim())} />
        {remove && <Button title={words.removeSection(works)} kind="danger" onPress={remove} />}
      </View>
    </ScrollView>
  );
}

export function PartForm({ part, left, save, remove }: { part?: Stage; left: number; save: (part: Stage) => void; remove?: () => void }) {
  const [typed, setTyped] = useState<Stage>(part ?? { name: '', percent: left });
  return (
    <View style={styles.form}>
      <Group>
        <Field label={words.part} value={typed.name} onChangeText={(name) => setTyped({ ...typed, name })} placeholder={words.parts.half} />
        <NumberField label={words.percent} value={typed.percent} onChange={(percent) => setTyped({ ...typed, percent: Math.min(100, percent ?? 0) })} />
        <Field label={words.partNote} value={typed.notes ?? ''} onChangeText={(notes) => setTyped({ ...typed, notes })} />
      </Group>
      <Button title={text.done} disabled={!typed.name.trim()} onPress={() => save({ ...typed, name: typed.name.trim() })} />
      {remove && <Button title={words.remove} kind="danger" onPress={remove} />}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.l, paddingVertical: space.m },
  beside: { flex: 1, borderLeftWidth: 1, borderColor: colors.line },
  total: { ...box, flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: colors.soft },
});
