import { type Href, router } from 'expo-router';
import { View } from 'react-native';
import { List } from '@/components/List';
import { Sheet } from '@/components/Sheet';
import { text } from '@/en';
import { BuildingsIcon, CameraIcon, FileTextIcon, HandCoinsIcon, type Icon, ReceiptIcon, TruckIcon } from '@/icons';
import { space } from '@/theme';

const words = text.addMenu;

const items: { title: string; note: string; icon: Icon; href: Href }[] = [
  { ...words.payment, icon: HandCoinsIcon, href: '/payment' },
  { ...words.expense, icon: ReceiptIcon, href: '/expense' },
  { ...words.supplier, icon: TruckIcon, href: '/pay-supplier' },
  { ...words.photo, icon: CameraIcon, href: '/photo' },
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
