import { type Href, router } from 'expo-router';
import { Text } from '@/components/Text';
import { List } from '@/components/List';
import { LogOut } from '@/components/LogOut';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { FileTextIcon, type Icon, TranslateIcon, TruckIcon, UserIcon, UsersThreeIcon } from '@/icons';
import { colors } from '@/theme';

const words = text.more;

const link = (href: Href, icon: Icon, item: { title: string; note: string }) => ({ key: item.title, ...item, icon, onPress: () => router.push(href) });

export default function More() {
  return (
    <Screen inTabs header={<TopBar tab title={text.tabs.more} />}>
      <List rows={[link('/customers', UsersThreeIcon, words.customers), link('/suppliers', TruckIcon, words.suppliers), link('/quotations', FileTextIcon, words.quotations), link('/team', UserIcon, words.team)]} />
      <List rows={[link('/account', UserIcon, words.account), { key: 'language', title: words.language, icon: TranslateIcon, right: <Text color={colors.muted}>{words.english}</Text> }]} />
      <Text size="small" color={colors.muted} style={{ textAlign: 'center' }}>
        {words.website}
      </Text>
      <LogOut />
    </Screen>
  );
}
