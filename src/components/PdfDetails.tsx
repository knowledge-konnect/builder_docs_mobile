import { router } from 'expo-router';
import { useState } from 'react';
import type { PdfDetail } from '@/api/company';
import { IconButton } from '@/components/IconButton';
import { List } from '@/components/List';
import { text } from '@/en';
import { BuildingsIcon, XIcon } from '@/icons';
import { getSaved, save } from '@/saved';
import { colors } from '@/theme';

const words = text.pdfDetails;
const parts: Partial<Record<PdfDetail, string>> = { address: 'address', pay: 'pay', showPay: 'pay', sign: 'sign' };
const closedName = 'pdf-details-closed';

// What the company's quotations and invoices still miss, until it is added or the person closes this
export function PdfDetails({ missing }: { missing: PdfDetail[] }) {
  const [closed, setClosed] = useState(() => !!getSaved(closedName));
  if (closed || !missing.length) return null;
  const [first] = missing;
  return (
    <List
      rows={[
        {
          key: 'pdf',
          icon: BuildingsIcon,
          title: words.title,
          note: missing.length > 1 ? words.more(words.missing[first], missing.length - 1) : words.missing[first],
          onPress: () => router.push(parts[first] ? `/settings?show=${parts[first]}` : '/settings'),
          right: (
            <IconButton
              icon={XIcon}
              color={colors.muted}
              label={words.close}
              onPress={() => {
                save(closedName, true);
                setClosed(true);
              }}
            />
          ),
        },
      ]}
    />
  );
}
