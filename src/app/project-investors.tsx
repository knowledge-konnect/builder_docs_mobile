import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { getInvestorsOf } from '@/api/investors';
import { Button } from '@/components/Button';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { PlusIcon } from '@/icons';
import { colors, space } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.investors;

// The investors of one project, with the money they gave
export default function ProjectInvestors() {
  const { project, name } = useLocalSearchParams<{ project: string; name?: string }>();
  const { data: investors, failed, load, pull } = useLoad(useCallback(() => getInvestorsOf(project), [project]));
  if (!investors || failed) return <Loading failed={failed} retry={load} title={words.title} />;
  const total = investors.reduce((sum, one) => sum + one.total, 0);
  return (
    <Screen pull={pull} header={<TopBar title={words.title} note={name} />} footer={<Button title={words.add} icon={PlusIcon} onPress={() => router.push(`/investor-money?project=${project}`)} />}>
      {investors.length > 0 ? (
        <>
          <View style={styles.top}>
            <Text size="hero">{rupees(total)}</Text>
            <Text color={colors.muted}>{words.total}</Text>
          </View>
          <List
            rows={investors.map((one) => ({
              key: one.id,
              title: one.name,
              note: one.active ? (one.share === null ? undefined : words.share(one.share)) : words.removed,
              right: <Text size="strong">{rupees(one.total)}</Text>,
              onPress: () => router.push(`/investor/${one.id}?project=${project}`),
            }))}
          />
        </>
      ) : (
        <Nothing title={words.none} />
      )}
      <Text size="small" color={colors.muted}>
        {words.separate}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({ top: { alignItems: 'center', paddingVertical: space.s } });
