import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { addExtra } from '@/api/extra';
import { AmountInput } from '@/components/AmountInput';
import { Field, type FieldRef } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { colors } from '@/theme';
import { showToast } from '@/toast';
import { useSave } from '@/useSave';

const words = text.extra;

export default function NewExtra() {
  const { project } = useLocalSearchParams<{ project: string }>();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const amountField = useRef<FieldRef>(null);
  const saving = useSave();
  const save = () =>
    saving.run(
      () => addExtra(project, { title: title.trim(), description: description.trim(), amount: amount ?? 0 }),
      () => {
        showToast(words.added);
        router.back();
      },
    );
  return (
    <Screen header={<TopBar title={words.add} />} footer={<SaveFooter saving={saving} title={words.save} missing={!title.trim() ? words.needTitle : !amount && words.needAmount} onMissing={title.trim() && !amount ? () => amountField.current?.focus() : undefined} onPress={save} />}>
      <LeaveGuard when={(title !== '' || amount !== null) && !saving.busy} />
      <Field label={words.what} placeholder={words.whatExample} value={title} onChangeText={setTitle} maxLength={150} />
      <AmountInput ref={amountField} label={words.price} value={amount} onChange={setAmount} />
      <Field label={text.noteOptional} value={description} onChangeText={setDescription} maxLength={1000} />
      <Text size="small" color={colors.muted}>
        {words.noChange}
      </Text>
    </Screen>
  );
}
