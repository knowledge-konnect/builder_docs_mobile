import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { type Entry, getReceived, getSpent, pageSize } from '@/api/history';
import { Choices } from '@/components/Choices';
import type { Row } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Pill } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { ArrowDownLeftIcon, ArrowUpRightIcon } from '@/icons';
import { colors } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';

const words = text.history;
type Show = 'in' | 'out';
const views: { value: Show; title: string }[] = [
  { value: 'in', title: words.received },
  { value: 'out', title: words.spent },
];

// Every payment received and every expense, for one project or for all
export default function History() {
  const { project, name, show = 'in' } = useLocalSearchParams<{ project?: string; name?: string; show?: Show }>();
  return <Entries key={show} show={show} project={project} name={name} />;
}

function Entries({ show, project, name }: { show: Show; project?: string; name?: string }) {
  const get = show === 'in' ? getReceived : getSpent;
  const { data: first, failed, load, pull } = useLoad(useCallback(() => get(1, project), [get, project]), project ? `history ${show} ${project}` : `history ${show}`, !project);
  const [later, setLater] = useState<Entry[][]>([]);
  const asking = useRef(0); // the page that is loading
  useEffect(() => {
    setLater([]); // the first page is new, so the next ones have to be too
    asking.current = 0;
  }, [first]);

  const title = <TopBar title={words.title} note={name} />;
  if (!first || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;

  const all = [...first, ...later.flat()];
  const more = (later.at(-1) ?? first).length === pageSize;
  const next = async () => {
    const number = later.length + 2;
    if (!more || asking.current === number) return;
    asking.current = number;
    try {
      const page = await get(number, project);
      if (asking.current === number) setLater((pages) => [...pages, page]);
    } catch {
      asking.current = 0;
      showToast(text.notRefreshed);
    }
  };
  return (
    <ListScreen pull={pull} header={title} rows={all.map((one) => toRow(one, show, !project))} empty={<Nothing picture title={show === 'in' ? words.noneReceived : words.noneSpent} />} more={more} onEnd={next}>
      <Choices options={views} value={show} onChange={(value) => router.setParams({ show: value })} />
    </ListScreen>
  );
}

function toRow({ id, name, project, amount, date, cancelled, paidBy, left, bill }: Entry, show: Show, withProject: boolean): Row {
  const toPay = !cancelled && bill && left > 0;
  const open = show === 'in' ? () => router.push(`/receipt/${id}`) : () => router.push(`/pay-supplier?bill=${id}`);
  return {
    key: id,
    icon: show === 'in' ? ArrowDownLeftIcon : ArrowUpRightIcon,
    bold: true,
    tone: show === 'in' ? 'green' : 'red',
    title: name,
    note: [withProject && project, [date && dayWithYear(date), paidBy && text.paidBy[paidBy]].filter(Boolean).join(', ')].filter(Boolean).join('\n'),
    onPress: !cancelled && (show === 'in' || toPay) ? open : undefined,
    right: (
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Text size="strong" color={cancelled ? colors.muted : colors.text} style={cancelled && { textDecorationLine: 'line-through' }}>
          {rupees(amount)}
        </Text>
        {(cancelled || left > 0) && <View>{cancelled ? <Pill title={words.cancelled} tone="plain" /> : <Pill title={left < amount ? words.toPay(rupees(left)) : words.notPaid} tone="soon" />}</View>}
      </View>
    ),
  };
}
