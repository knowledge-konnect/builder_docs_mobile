import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { getCompany } from '@/api/company';
import { type BadgeTone, IconBadge } from '@/components/IconBadge';
import { List } from '@/components/List';
import { LogOut } from '@/components/LogOut';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { BriefcaseIcon, ChartBarIcon, ClockCounterClockwiseIcon, FileTextIcon, GearSixIcon, HandshakeIcon, HardHatIcon, type Icon, InvoiceIcon, KeyIcon, TranslateIcon, TruckIcon, UserIcon, UsersThreeIcon } from '@/icons';
import { box, colors, fonts, space } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.more;

type Item = { title: string; note: string };

const tiles: { href: Href; icon: Icon; tone?: BadgeTone; item: Item }[] = [
  { href: '/quotations', icon: FileTextIcon, item: words.quotations },
  { href: '/invoices', icon: InvoiceIcon, tone: 'green', item: words.invoices },
  { href: '/history', icon: ClockCounterClockwiseIcon, tone: 'green', item: words.history },
  { href: '/reports', icon: ChartBarIcon, item: words.reports },
  { href: '/customers', icon: UsersThreeIcon, tone: 'navy', item: words.customers },
  { href: '/suppliers', icon: TruckIcon, tone: 'navy', item: words.suppliers },
  { href: '/investors', icon: HandshakeIcon, tone: 'navy', item: words.investors },
  { href: '/office', icon: BriefcaseIcon, tone: 'red', item: words.office },
];

// Only for a company that builds flats to sell
const bookings: (typeof tiles)[number] = { href: '/bookings', icon: KeyIcon, tone: 'green', item: words.bookings };
const getModels = async () => (await getCompany()).enabled_business_models ?? [];

const link = (href: Href, icon: Icon, item: Item) => ({ key: item.title, ...item, icon, onPress: () => router.push(href) });

export default function More() {
  const { data: models } = useLoad(getModels, 'business-types');
  const shown = models?.includes('property_development') ? [...tiles.slice(0, 2), bookings, ...tiles.slice(2)] : tiles;
  return (
    <Screen inTabs header={<TopBar tab title={text.tabs.more} />}>
      <View style={styles.tiles}>
        {shown.map(({ href, icon, tone, item }) => (
          <View key={item.title} style={styles.place}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${item.title}. ${item.note}`} onPress={() => router.push(href)} style={({ pressed }) => [styles.tile, pressed && { backgroundColor: colors.soft, transform: [{ scale: 0.98 }] }]}>
              <IconBadge icon={icon} tone={tone} />
              <Text size="small" style={styles.name}>
                {item.title}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
      <List rows={[link('/settings', GearSixIcon, words.settings), link('/team', HardHatIcon, words.team), link('/account', UserIcon, words.account), { key: 'language', title: words.language, icon: TranslateIcon, right: <Text color={colors.muted}>{words.english}</Text> }]} />
      <LogOut />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', margin: -space.xs },
  place: { width: '33.33%', padding: space.xs },
  tile: { ...box, flexGrow: 1, minHeight: 104, alignItems: 'center', gap: space.s, paddingVertical: 14, paddingHorizontal: space.xs },
  name: { textAlign: 'center', fontFamily: fonts.semibold },
});
