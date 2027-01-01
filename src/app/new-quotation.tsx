import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getCompany } from '@/api/company';
import { getCustomers } from '@/api/people';
import { getTypes } from '@/api/projects';
import { addQuotation, type Item, type Part } from '@/api/quotations';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Field } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { LeaveGuard } from '@/components/LeaveGuard';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { PlusIcon, XIcon } from '@/icons';
import { newId } from '@/newId';
import { box, colors, space } from '@/theme';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.newQuotation;
const gstRates = [0, 5, 18].map((rate) => ({ value: rate, title: rate ? `${rate}%` : words.noGst }));
const validDays = [15, 30, 60].map((days) => ({ value: days, title: words.days(days) }));
const firstParts: Part[] = [
  { name: words.parts.advance, percent: 30 },
  { name: words.parts.half, percent: 40 },
  { name: words.parts.end, percent: 30 },
];

const rounded = (amount: number) => Math.round(amount * 100) / 100;
const costOf = ({ quantity, rate }: Item) => rounded(quantity * rate);

// The website keeps its standard terms as text. Empty when the company has not saved any.
function readTerms(saved?: string | null): string[] {
  try {
    const terms: unknown = JSON.parse(saved ?? '[]');
    return Array.isArray(terms) ? terms.map((one) => String(one?.text ?? '')).filter(Boolean) : [];
  } catch {
    return [];
  }
}

// A simple quotation. The website has more: discount, specifications and standard sections.
export default function NewQuotation() {
  const { customer } = useLocalSearchParams<{ customer?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => Promise.all([getCustomers(), getTypes(), getCompany()]), []));
  const [id] = useState(newId);
  const [contactId, setContactId] = useState(customer);
  const [project, setProject] = useState('');
  const [typeId, setTypeId] = useState<string>();
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState<number>(); // the work that is open. items.length is a new one.
  const [gst, setGst] = useState(0);
  const [parts, setParts] = useState(firstParts);
  const [days, setDays] = useState(30);
  const saving = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} />;

  const [customers, types, company] = data;
  const contact = customers.find((one) => one.id === contactId);
  const type = types.find((one) => one.id === typeId);
  const subtotal = rounded(items.reduce((sum, one) => sum + costOf(one), 0));
  const tax = rounded((subtotal * gst) / 100);
  const percent = rounded(parts.reduce((sum, one) => sum + one.percent, 0));
  const missing = !contact ? text.newProject.needCustomer : !project.trim() ? text.newProject.needName : !type ? text.newProject.needType : !items.length ? words.needWork : parts.some((one) => !one.name.trim()) ? words.needPart : percent !== 100 && words.partsNot100(percent);
  const changePart = (at: number, change: Partial<Part>) => setParts(parts.map((one, i) => (i === at ? { ...one, ...change } : one)));

  const save = () =>
    contact &&
    type &&
    saving.run(
      () => addQuotation({ id, customer: contact, project: project.trim(), type, items, gst, parts: parts.filter((one) => one.percent > 0), terms: readTerms(company.default_terms), days }),
      () => router.replace(`/quotation/${id}`),
    );

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onPress={save} />}>
      <LeaveGuard when={(project !== '' || items.length > 0) && !saving.busy} />
      {customers.length ? (
        <Select label={text.newProject.customer} placeholder={text.newProject.needCustomer} options={customers.map((one) => ({ value: one.id, title: one.name, note: one.phone }))} value={contactId} onChange={setContactId} />
      ) : (
        <Button title={text.newProject.addCustomer} kind="outline" onPress={() => router.replace('/new-person?type=customer&then=quotation')} />
      )}
      <Field label={text.newProject.name} value={project} onChangeText={setProject} placeholder={text.newProject.example} autoCapitalize="words" />
      <Select label={text.newProject.type} placeholder={text.newProject.needType} options={types.map((one) => ({ value: one.id, title: one.name }))} value={typeId} onChange={setTypeId} />

      <Section title={words.work}>
        {items.length > 0 && <List rows={items.map((one, i) => ({ key: String(i), title: one.name, note: [one.quantity, one.unit, '×', rupees(one.rate)].filter(Boolean).join(' '), right: <Text size="strong">{rupees(costOf(one))}</Text>, onPress: () => setOpen(i) }))} />}
        <Button title={words.addWork} kind="outline" icon={PlusIcon} onPress={() => setOpen(items.length)} />
      </Section>

      <Choices label={words.gst} options={gstRates} value={gst} onChange={setGst} />
      <View style={styles.total}>
        <Text size="strong" style={{ flex: 1 }}>
          {words.total}
        </Text>
        <Text size="heading">{rupees(rounded(subtotal + tax))}</Text>
      </View>

      <Section title={words.plan}>
        <View style={{ gap: space.m }}>
          {parts.map((part, i) => (
            <View key={i} style={styles.part}>
              <View style={{ flex: 1 }}>
                <Field label={words.part} value={part.name} onChangeText={(name) => changePart(i, { name })} />
              </View>
              <View style={{ width: 76 }}>
                <Field label={words.percent} value={part.percent ? String(part.percent) : ''} onChangeText={(typed) => changePart(i, { percent: Math.min(100, Number(typed.replace(/\D/g, ''))) })} keyboardType="number-pad" />
              </View>
              {parts.length > 1 && <IconButton icon={XIcon} label={words.removePart(part.name)} color={colors.muted} onPress={() => setParts(parts.filter((_, at) => at !== i))} />}
            </View>
          ))}
          {percent !== 100 && <Text color={colors.red}>{words.partsNot100(percent)}</Text>}
          <Button title={words.addPart} kind="outline" icon={PlusIcon} onPress={() => setParts([...parts, { name: '', percent: Math.max(0, 100 - percent) }])} />
        </View>
      </Section>

      <Choices label={words.valid} options={validDays} value={days} onChange={setDays} />

      <Sheet title={open === items.length ? words.addWork : words.changeWork} open={open !== undefined} close={() => setOpen(undefined)}>
        {open !== undefined && (
          <WorkForm
            item={items[open]}
            save={(item) => {
              setItems([...items.slice(0, open), item, ...items.slice(open + 1)]);
              setOpen(undefined);
            }}
            remove={() => {
              setItems(items.filter((_, i) => i !== open));
              setOpen(undefined);
            }}
          />
        )}
      </Sheet>
    </Screen>
  );
}

// Digits and one dot
const toNumber = (typed: string) => Number(typed.replace(/[^\d.]/g, '')) || 0;

function WorkForm({ item, save, remove }: { item?: Item; save: (item: Item) => void; remove: () => void }) {
  const [name, setName] = useState(item?.name ?? '');
  const [quantity, setQuantity] = useState(item ? String(item.quantity) : '');
  const [unit, setUnit] = useState(item?.unit ?? '');
  const [rate, setRate] = useState(item ? String(item.rate) : '');
  const typed: Item = { name: name.trim(), quantity: toNumber(quantity), unit: unit.trim(), rate: toNumber(rate) };
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Field label={words.name} value={name} onChangeText={setName} placeholder={words.nameExample} />
      <View style={styles.part}>
        <View style={{ flex: 1 }}>
          <Field label={words.quantity} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={words.unit} value={unit} onChangeText={setUnit} placeholder={words.unitExample} autoCapitalize="none" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={words.rate} value={rate} onChangeText={setRate} keyboardType="decimal-pad" />
        </View>
      </View>
      <View style={styles.total}>
        <Text style={{ flex: 1 }}>{text.amount}</Text>
        <Text size="heading">{rupees(costOf(typed))}</Text>
      </View>
      <Button title={text.done} disabled={!typed.name || !typed.quantity || !typed.rate} onPress={() => save(typed)} />
      {item && <Button title={words.remove} kind="danger" onPress={remove} />}
    </View>
  );
}

const styles = StyleSheet.create({
  total: { ...box, flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: colors.soft },
  part: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s },
});
