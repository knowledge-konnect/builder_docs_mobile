import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { getCompany } from '@/api/company';
import { getGuide } from '@/api/guide';
import { acceptQuotation, getQuotation } from '@/api/quotations';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { quotationPage } from '@/quotationPdf';
import { sharePdf } from '@/sharePdf';
import { colors, space } from '@/theme';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.quotation;

export default function QuotationPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => Promise.all([getQuotation(id), getCompany(), getGuide().catch(() => undefined)]), [id]));
  const sharing = useSave();
  const saving = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} />;

  const [one, company, guide] = data;
  const waits = one.status === 'Generated' || one.status === 'Sent'; // for the customer's answer
  const needsProject = one.status === 'Accepted' && guide?.readyForProject.some(({ quotationId }) => quotationId === id);
  const openProject = () => router.push(`/new-project?quotation=${id}`);
  const problem = sharing.problem || saving.problem;

  return (
    <Screen
      pull={pull}
      header={<TopBar title={one.project || one.number} note={[one.customer, one.number].filter(Boolean).join(', ')} />}
      footer={
        one.status === 'Draft' ? undefined : (
          <View style={{ gap: space.s }}>
            {problem !== '' && (
              <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
                {problem}
              </Text>
            )}
            <Button title={words.share} kind={needsProject ? 'outline' : 'main'} busy={sharing.busy} onPress={() => sharing.run(() => sharePdf(quotationPage(one, company), `${text.pdf.title} ${one.number}`), sharing.stop, words.shareFailed)} />
            {waits && <Button title={words.yes} kind="outline" busy={saving.busy} onPress={() => saving.run(() => acceptQuotation(id).then(load), () => (saving.stop(), openProject()))} />}
            {needsProject && <Button title={words.project} onPress={openProject} />}
          </View>
        )
      }
    >
      <View style={{ alignItems: 'center', gap: space.s }}>
        <Text size="hero">{rupees(one.amount)}</Text>
        <View>
          <Pill title={text.quotationStatus[one.status]} tone={one.status === 'Accepted' ? 'good' : waits ? 'soon' : 'plain'} />
        </View>
        {one.status === 'Draft' && <Text color={colors.muted}>{words.website}</Text>}
      </View>
      <Section title={text.newQuotation.work}>
        <List rows={one.items.map((item, i) => ({ key: String(i), title: item.name, note: item.note ? undefined : [item.quantity, item.unit, '×', rupees(item.rate)].filter(Boolean).join(' '), right: item.note ? undefined : <Text size="strong">{rupees(item.amount)}</Text> }))} />
      </Section>
      <Facts
        facts={[
          ...one.charges.map((charge): [string, string] => [charge.name, rupees(charge.amount)]),
          ...(one.discount ? [[text.pdf.discount, `-${rupees(one.discount)}`] as [string, string]] : []),
          ...(one.tax ? [[one.taxName, rupees(one.tax)] as [string, string]] : []),
          [text.newQuotation.total, rupees(one.amount)],
          ...(one.validUntil ? [[words.valid, fullDay(one.validUntil)] as [string, string]] : []),
        ]}
      />
      {one.parts.length > 0 && (
        <Section title={text.projectPage.plan}>
          <List rows={one.parts.map((part, i) => ({ key: String(i), title: part.name, note: `${part.percent}%`, right: <Text size="strong">{rupees(part.amount)}</Text> }))} />
        </Section>
      )}
    </Screen>
  );
}
