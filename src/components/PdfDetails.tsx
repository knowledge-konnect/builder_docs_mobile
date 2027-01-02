import { router } from 'expo-router';
import { useState } from 'react';
import type { PdfDetail } from '@/api/company';
import { Button } from '@/components/Button';
import { List } from '@/components/List';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { getSaved, save } from '@/saved';
import { colors } from '@/theme';

const words = text.pdfDetails;
const parts: Partial<Record<PdfDetail, string>> = { address: 'address', pay: 'pay', showPay: 'pay', sign: 'sign' };
const closedName = 'pdf-details-closed';

// What the company's quotations and invoices still miss, until it is added or the person closes this
export function PdfDetails({ missing }: { missing: PdfDetail[] }) {
  const [closed, setClosed] = useState(() => !!getSaved(closedName));
  if (closed || !missing.length) return null;
  return (
    <Section title={words.title}>
      <Text size="small" color={colors.muted}>
        {words.note}
      </Text>
      <List rows={missing.map((one) => ({ key: one, title: words.missing[one], onPress: () => router.push(parts[one] ? `/settings?show=${parts[one]}` : '/settings') }))} />
      <Button
        title={words.close}
        kind="link"
        onPress={() => {
          save(closedName, true);
          setClosed(true);
        }}
      />
    </Section>
  );
}
