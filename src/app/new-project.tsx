import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { getCustomers } from '@/api/people';
import { addProject, getAccepted, getTypes } from '@/api/projects';
import { AmountInput } from '@/components/AmountInput';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { Field } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.newProject;

// quotation is an accepted quotation: the customer and the amount come from it. customer is a contact's id.
export default function NewProject() {
  const { quotation: quotationId, customer } = useLocalSearchParams<{ quotation?: string; customer?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => Promise.all([getCustomers(), getTypes(), quotationId ? getAccepted(quotationId) : undefined]), [quotationId]));
  const [typedName, setName] = useState<string>();
  const [typedPlace, setPlace] = useState<string>();
  const [contactId, setContactId] = useState(customer);
  const [chosenType, setType] = useState<string>();
  const [amount, setAmount] = useState<number | null>(null);
  const saving = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} />;

  const [customers, types, accepted] = data;
  const name = typedName ?? accepted?.name ?? '';
  const place = typedPlace ?? accepted?.place ?? '';
  const type = types.find((one) => one.id === (chosenType ?? accepted?.typeId)) ?? types.find((one) => !chosenType && one.name === accepted?.type);
  const missing = !name.trim() ? words.needName : !accepted && !contactId ? words.needCustomer : !type ? words.needType : false;

  const save = () =>
    type &&
    saving.run(
      () => addProject({ name: name.trim(), place: place.trim(), typeId: type.id, type: type.name, amount: accepted ? accepted.amount : amount, contactId: accepted ? undefined : contactId, quotationId: accepted?.id }),
      (id) => router.replace(`/project/${id}`),
    );

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onPress={save} />}>
      <LeaveGuard when={(!!typedName || amount !== null) && !saving.busy} />
      {accepted && <Facts facts={[[words.customer, accepted.customer], [text.projectPage.contract, rupees(accepted.amount)]]} />}
      <Field label={words.name} value={name} onChangeText={setName} placeholder={words.example} autoCapitalize="words" />
      {!accepted &&
        (customers.length ? (
          <Select label={words.customer} placeholder={words.needCustomer} options={customers.map((one) => ({ value: one.id, title: one.name, note: one.phone }))} value={contactId} onChange={setContactId} />
        ) : (
          <Button title={words.addCustomer} kind="outline" onPress={() => router.replace('/new-person?type=customer&then=project')} />
        ))}
      <Select label={words.type} placeholder={words.needType} options={types.map((one) => ({ value: one.id, title: one.name }))} value={type?.id} onChange={setType} />
      {!accepted && <AmountInput label={words.amount} value={amount} onChange={setAmount} />}
      <Field label={words.place} value={place} onChangeText={setPlace} autoCapitalize="words" />
    </Screen>
  );
}
