import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { getBillingCustomers } from '@/api/people';
import { getCompany } from '@/api/company';
import { askForPayment, getPlan } from '@/api/plan';
import { getProject } from '@/api/projects';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Facts } from '@/components/Facts';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { openWhatsApp } from '@/contact';
import { addDays, today } from '@/dates';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { CheckCircleIcon, WhatsappLogoIcon } from '@/icons';
import { colors, space } from '@/theme';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.ask;
const choices = [3, 7, 15].map((days) => ({ value: days, title: words.days(days) }));

// Asks the customer for one payment of the plan, then offers to tell them on WhatsApp
export default function AskForPayment() {
  const { project: projectId, payment: paymentId } = useLocalSearchParams<{ project: string; payment: string }>();
  const { data, failed, load } = useLoad(useCallback(() => Promise.all([getProject(projectId), getPlan(projectId), getBillingCustomers(), getCompany()]), [projectId]));
  const [days, setDays] = useState(7);
  const [left, setLeft] = useState<number>(); // what they still have to pay, once it is asked
  const saving = useSave();
  const payment = data?.[1].stages.find((one) => one.id === paymentId);
  if (!data || !payment || failed) return <Loading failed={failed || (!!data && !payment)} retry={load} />;

  const [project, , customers, company] = data;
  const dueOn = addDays(today(), days);
  const phone = customers.find((one) => one.id === project.customerId)?.phone;
  const facts: [string, string][] = [
    [text.receipt.from, project.customer],
    [text.project, project.name],
    [text.projectPage.plan, payment.name],
  ];

  if (left !== undefined) {
    const message = words.message(project.customer, rupees(left), payment.name, project.name, fullDay(dueOn), company.name, company.upi_id);
    return (
      <Screen
        header={<TopBar title={words.done} />}
        footer={
          <View style={{ gap: space.s }}>
            {left > 0 && <Button title={words.share} kind="whatsapp" icon={WhatsappLogoIcon} onPress={() => openWhatsApp(message, phone)} />}
            <Button title={text.done} kind="link" onPress={() => router.back()} />
          </View>
        }
      >
        <View style={{ alignItems: 'center', gap: space.s }}>
          <CheckCircleIcon size={64} color={colors.green} weight="fill" />
          <Text size="hero">{rupees(left)}</Text>
          {left < payment.amount && <Text color={colors.muted}>{words.advance(rupees(payment.amount - left))}</Text>}
        </View>
        <Facts facts={left > 0 ? [...facts, [words.due, fullDay(dueOn)]] : facts} />
      </Screen>
    );
  }

  return (
    <Screen header={<TopBar title={words.title} />} footer={<SaveFooter saving={saving} title={words.button} onPress={() => saving.run(() => askForPayment(projectId, payment, dueOn), setLeft)} />}>
      <Text size="hero" style={{ textAlign: 'center' }}>
        {rupees(payment.amount)}
      </Text>
      <Facts facts={facts} />
      <Choices label={words.when} options={choices} value={days} onChange={setDays} />
      <Text size="small" color={colors.muted}>
        {words.note}
      </Text>
    </Screen>
  );
}
