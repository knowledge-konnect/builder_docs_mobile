import { type Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { getCompany } from '@/api/company';
import type { BadgeTone } from '@/components/IconBadge';
import { List } from '@/components/List';
import { Sheet } from '@/components/Sheet';
import { text } from '@/en';
import { BuildingsIcon, CameraIcon, FileTextIcon, HandCoinsIcon, type Icon, KeyIcon, ReceiptIcon, TruckIcon } from '@/icons';
import { space } from '@/theme';

const words = text.addMenu;

const items: { title: string; note: string; icon: Icon; tone?: BadgeTone; href: Href }[] = [
  { ...words.payment, icon: HandCoinsIcon, tone: 'green', href: '/payment' },
  { ...words.expense, icon: ReceiptIcon, tone: 'red', href: '/add-expense' },
  { ...words.supplier, icon: TruckIcon, tone: 'red', href: '/pay-supplier' },
  { ...words.photo, icon: CameraIcon, tone: 'navy', href: '/photo' },
  { ...words.quotation, icon: FileTextIcon, href: '/new-quotation' },
  { ...words.project, icon: BuildingsIcon, href: '/new-project' },
];

// Only for a company that builds flats to sell
const booking: (typeof items)[number] = { ...words.booking, icon: KeyIcon, tone: 'green', href: '/new-booking' };

export function AddMenu({ open, close }: { open: boolean; close: () => void }) {
  const [sells, setSells] = useState(false);
  useEffect(() => {
    getCompany().then(({ enabled_business_models: models }) => setSells(!!models?.includes('property_development')), () => {});
  }, [open]);
  return (
    <Sheet title={words.title} open={open} close={close}>
      <View style={{ paddingVertical: space.s }}>
        <List
          rows={(sells ? [...items.slice(0, 4), booking, ...items.slice(4)] : items).map(({ href, ...item }) => ({
            ...item,
            key: item.title,
            onPress: () => {
              close();
              router.push(href);
            },
          }))}
        />
      </View>
    </Sheet>
  );
}
