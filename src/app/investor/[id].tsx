import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getInvestorsOf, type Investor, removeInvestor, saveShare } from '@/api/investors';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Menu } from '@/components/Menu';
import { Nothing } from '@/components/Nothing';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { PencilSimpleIcon, PlusIcon, ProhibitIcon, UsersThreeIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.investors;

// One investor of a project: each time they gave money, and their share
export default function InvestorPage() {
  const { id, project } = useLocalSearchParams<{ id: string; project: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => getInvestorsOf(project), [project]));
  const [sharing, setSharing] = useState(false);
  const one = data?.find((investor) => investor.id === id);
  if (!data || failed || !one) return <Loading failed={failed || !!data} retry={load} />;
  const menu = one.active && (
    <Menu
      items={[
        { title: words.changeShare, icon: PencilSimpleIcon, onPress: () => setSharing(true) },
        {
          title: words.remove,
          icon: ProhibitIcon,
          ask: {
            title: words.removeTitle(one.name),
            note: words.removeNote,
            button: words.remove,
            run: () => removeInvestor(id),
            done: () => {
              showToast(words.gone);
              router.back();
            },
          },
        },
      ]}
    />
  );
  return (
    <Screen pull={pull} header={<TopBar title={one.name} note={one.active ? undefined : words.removed} right={menu} />} footer={one.active && <Button title={words.add} icon={PlusIcon} onPress={() => router.push(`/investor-money?project=${project}&investor=${id}`)} />}>
      <View style={styles.top}>
        <Text size="hero">{rupees(one.total)}</Text>
        {one.share !== null && <Text color={colors.muted}>{words.share(one.share)}</Text>}
      </View>
      <Section title={words.given}>
        {one.given.length > 0 ? (
          <List rows={one.given.map((money) => ({ key: money.id, title: rupees(money.amount), note: [dayWithYear(money.date), money.number, money.note].filter(Boolean).join(', '), onPress: () => router.push(`/investor-money?project=${project}&edit=${money.id}`) }))} />
        ) : (
          <Nothing title={words.nothing} />
        )}
      </Section>
      {one.active && <List rows={[{ key: 'access', title: words.seen, note: text.access.states[one.access], icon: UsersThreeIcon, onPress: () => router.push(`/access?project=${project}`) }]} />}
      <Sheet title={words.changeShare} open={sharing} close={() => setSharing(false)}>
        <Share
          investor={one}
          saved={() => {
            setSharing(false);
            showToast(text.saved);
            load();
          }}
        />
      </Sheet>
    </Screen>
  );
}

function Share({ investor, saved }: { investor: Investor; saved: () => void }) {
  const [typed, setTyped] = useState(investor.share === null ? '' : String(investor.share));
  const saving = useSave();
  const wrong = typed !== '' && !(Number(typed) >= 0 && Number(typed) <= 100);
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Field label={words.shareLabel} value={typed} onChangeText={(value) => setTyped(value.replace(/[^\d.]/g, ''))} hint={words.shareNote} error={wrong ? words.wrongShare : undefined} keyboardType="decimal-pad" maxLength={6} />
      <SaveFooter saving={saving} title={words.save} missing={wrong && words.wrongShare} onPress={() => saving.run(() => saveShare(investor.id, typed === '' ? null : Number(typed)), saved)} />
    </View>
  );
}

const styles = StyleSheet.create({ top: { alignItems: 'center', paddingVertical: space.s } });
