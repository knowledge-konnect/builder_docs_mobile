import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { type BadgeTone, IconBadge } from '@/components/IconBadge';
import { List } from '@/components/List';
import { LogOut } from '@/components/LogOut';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { BriefcaseIcon, ChartBarIcon, ClockCounterClockwiseIcon, FileTextIcon, GearSixIcon, HandshakeIcon, HardHatIcon, type Icon, PackageIcon, ReceiptIcon, TranslateIcon, UserIcon, UsersThreeIcon } from '@/icons';
import { box, colors, space } from '@/theme';

const words = text.more;

type Item = { title: string; note: string };

const tiles: { href: Href; icon: Icon; tone?: BadgeTone; item: Item }[] = [
  { href: '/quotations', icon: FileTextIcon, item: words.quotations },
  { href: '/invoices', icon: ReceiptIcon, tone: 'green', item: words.invoices },
  { href: '/history', icon: ClockCounterClockwiseIcon, tone: 'green', item: words.history },
  { href: '/reports', icon: ChartBarIcon, item: words.reports },
  { href: '/customers', icon: UsersThreeIcon, tone: 'navy', item: words.customers },
  { href: '/suppliers', icon: PackageIcon, tone: 'navy', item: words.suppliers },
  { href: '/investors', icon: HandshakeIcon, tone: 'navy', item: words.investors },
  { href: '/office', icon: BriefcaseIcon, tone: 'red', item: words.office },
];

const link = (href: Href, icon: Icon, item: Item) => ({ key: item.title, ...item, icon, onPress: () => router.push(href) });

export default function More() {
  return (
    <Screen inTabs header={<TopBar tab title={text.tabs.more} />}>
      <View style={styles.tiles}>
        {tiles.map(({ href, icon, tone, item }) => (
          <Pressable key={item.title} accessibilityRole="button" onPress={() => router.push(href)} style={({ pressed }) => [styles.tile, pressed && { backgroundColor: colors.soft, transform: [{ scale: 0.98 }] }]}>
            <IconBadge icon={icon} tone={tone} />
            <View>
              <Text size="strong">{item.title}</Text>
              <Text size="small" color={colors.muted}>
                {item.note}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
      <List rows={[link('/settings', GearSixIcon, words.settings), link('/team', HardHatIcon, words.team), link('/account', UserIcon, words.account), { key: 'language', title: words.language, icon: TranslateIcon, right: <Text color={colors.muted}>{words.english}</Text> }]} />
      <Text size="small" color={colors.muted} style={{ textAlign: 'center' }}>
        {words.website}
      </Text>
      <LogOut />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  tile: { ...box, flexGrow: 1, flexBasis: '45%', gap: space.m, padding: 16 },
});
