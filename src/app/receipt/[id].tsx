import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { me } from '@/api/account';
import { getReceipt } from '@/api/money';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { openWhatsApp } from '@/contact';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { CheckCircleIcon, WhatsappLogoIcon } from '@/icons';
import { sharePdf } from '@/sharePdf';
import { colors, space } from '@/theme';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.receipt;

// Opens after a payment is saved, to share it
export default function ReceiptPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: receipt, failed, load } = useLoad(useCallback(() => getReceipt(id), [id]));
  const sending = useSave();
  if (!receipt || failed) return <Loading failed={failed} retry={load} />;
  const { customer, phone, project, amount, paidBy, date, left, extra } = receipt;
  const pending = extra ? words.extraWords(rupees(extra)) : left ? words.leftWords(rupees(left)) : words.allPaid;
  const company = me()?.company ?? '';
  const share = () => openWhatsApp(project ? words.message(customer, rupees(amount), project, fullDay(date), pending, company) : words.messageNoProject(customer, rupees(amount), fullDay(date), pending, company), phone);
  return (
    <Screen
      header={<TopBar title={words.title} />}
      footer={
        <View style={{ gap: space.s }}>
          <Button title={words.share} icon={WhatsappLogoIcon} kind="whatsapp" onPress={share} />
          {sending.problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
              {sending.problem}
            </Text>
          )}
          <Button title={text.quotation.share} kind="outline" busy={sending.busy} onPress={() => sending.run(() => sharePdf('receipts', id, `${words.pdf} ${customer}`), sending.stop, text.quotation.shareFailed)} />
          <Button title={text.done} kind="link" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
        </View>
      }
    >
      <View style={styles.top}>
        <CheckCircleIcon size={72} color={colors.green} weight="fill" />
        <Text size="hero">{rupees(amount)}</Text>
      </View>
      <Facts
        facts={[
          [words.from, customer],
          [text.project, project || text.noProject],
          [words.paidBy, text.paidBy[paidBy]],
          [text.date, fullDay(date)],
          extra ? [words.extra, rupees(extra)] : [words.left, rupees(left)],
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ top: { alignItems: 'center', gap: space.s, paddingVertical: space.m } });
