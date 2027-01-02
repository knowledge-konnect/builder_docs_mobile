import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { problemOf } from '@/api/client';
import { type Entry, getReceived, getSpent, pageSize } from '@/api/history';
import { useFind } from '@/components/Find';
import { Choices } from '@/components/Choices';
import type { Row } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Pill } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { dayWithYear, monthYear, rupees } from '@/format';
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
  const [every, setEvery] = useState<Entry[]>();
  const asking = useRef(0); // the page that is loading
  useEffect(() => {
    setEvery(undefined);
    setLater([]); // the first page is new, so the next ones have to be too
    asking.current = 0;
  }, [first]);

  const all = every ?? [...(first ?? []), ...later.flat()];
  const more = !every && (later.at(-1) ?? first ?? []).length === pageSize;
  const find = useFind(all, { words: (one) => `${one.name} ${one.project} ${one.amount} ${one.about}`, hint: words.find });
  // A search has to look at everything, not only at the pages that are here
  const needsAll = find.on && more;
  useEffect(() => {
    if (!needsAll) return;
    let here = true;
    get(0, project).then(
      (list) => here && setEvery(list),
      (error) => here && showToast(`${text.notRefreshed} ${text.problem[problemOf(error)]}`, true),
    );
    return () => {
      here = false;
    };
  }, [needsAll, get, project]);

  const title = <TopBar title={words.title} note={name} />;
  if (!first || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;

  const next = async () => {
    const number = later.length + 2;
    if (!more || find.on || asking.current === number) return;
    asking.current = number;
    try {
      const page = await get(number, project);
      if (asking.current === number) setLater((pages) => [...pages, page]);
    } catch (error) {
      asking.current = 0;
      showToast(`${text.notRefreshed} ${text.problem[problemOf(error)]}`, true);
    }
  };
  return (
    <ListScreen pull={pull} header={title} rows={byMonth(find.found, more, (one) => toRow(one, show, !project))} empty={find.on ? find.empty : <Nothing picture title={show === 'in' ? words.noneReceived : words.noneSpent} />} more={more} onEnd={next}>
      <Choices options={views} value={show} onChange={(value) => router.setParams({ show: value })} />
      {find.bar}
    </ListScreen>
  );
}

// The month above its entries, with what they add up to. Cancelled ones do not count. The last month has no sum
// while older entries are still to come.
function byMonth(list: Entry[], more: boolean, rowOf: (one: Entry) => Row): Row[] {
  const sums = new Map<string, number>();
  for (const one of list) sums.set(one.date.slice(0, 7), (sums.get(one.date.slice(0, 7)) ?? 0) + (one.cancelled ? 0 : one.amount));
  const last = list.at(-1)?.date.slice(0, 7);
  return list.flatMap((one, i) => {
    const month = one.date.slice(0, 7);
    const row = rowOf(one);
    if (i > 0 && list[i - 1].date.slice(0, 7) === month) return [row];
    return [{ key: `month ${month} ${i}`, heading: true, title: monthYear(month), right: more && month === last ? undefined : <Text size="strong">{rupees(sums.get(month) ?? 0)}</Text> }, row];
  });
}

function toRow({ id, projectId, name, project, amount, date, cancelled, paidBy, left }: Entry, show: Show, withProject: boolean): Row {
  const open = show === 'in' ? () => router.push(`/receipt/${id}`) : () => router.push(`/expense/${id}?project=${projectId}`);
  return {
    key: id,
    icon: show === 'in' ? ArrowDownLeftIcon : ArrowUpRightIcon,
    bold: true,
    tone: show === 'in' ? 'green' : 'red',
    title: name,
    note: [withProject && project, [date && dayWithYear(date), paidBy && text.paidBy[paidBy]].filter(Boolean).join(', ')].filter(Boolean).join('\n'),
    onPress: open,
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
