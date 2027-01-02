import { type Href, router } from 'expo-router';
import { View } from 'react-native';
import type { BadgeTone } from '@/components/IconBadge';
import { List } from '@/components/List';
import { Sheet } from '@/components/Sheet';
import { text } from '@/en';
import { BuildingsIcon, CameraIcon, FileTextIcon, HandCoinsIcon, type Icon, ReceiptIcon, TruckIcon } from '@/icons';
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

export function AddMenu({ open, close }: { open: boolean; close: () => void }) {
  return (
    <Sheet title={words.title} open={open} close={close}>
      <View style={{ paddingVertical: space.s }}>
        <List
          rows={items.map(({ href, ...item }) => ({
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
