import { useCallback } from 'react';
import { ScrollView, View } from 'react-native';
import { getMoneyHistory, type MoneyEvent } from '@/api/investors';
import { LoadingPart } from '@/components/Loading';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { dayWithYear, rupees, when } from '@/format';
import { colors, space } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.investors;

const shown = (field: string, value: string | number | null) => (value === null || value === '' ? words.empty : field === 'amount' ? rupees(Number(value)) : field === 'contributionDate' ? dayWithYear(String(value).slice(0, 10)) : String(value));
const linesOf = ({ type, changes = [], reason }: MoneyEvent) => [...changes.map((one) => words.fromTo(words.parts[one.field], shown(one.field, one.from), shown(one.field, one.to))), ...(type === 'voided' && reason ? [reason] : [])];

// Who added the money of an investor, and what was changed later
export function MoneyHistory({ id }: { id: string }) {
  const { data, failed, load } = useLoad(useCallback(() => getMoneyHistory(id), [id]));
  if (!data || failed) return <LoadingPart failed={failed} retry={load} look="list" />;
  return (
    <ScrollView style={{ maxHeight: 440 }}>
      {data.map((one, i) => (
        <View key={i} style={{ gap: 2, paddingVertical: space.m, borderTopWidth: i ? 1 : 0, borderColor: colors.line }}>
          <Text size="strong">{words.did[one.type]}</Text>
          <Text size="small" color={colors.muted}>
            {[one.by, one.at && when(one.at)].filter(Boolean).join(', ')}
          </Text>
          {linesOf(one).map((line) => (
            <Text key={line}>{line}</Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}
