import { type Href, router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getProjects } from '@/api/projects';
import { type Cell, type Column, getReport, type Report, type ReportAsk, reportPath, type ReportRow } from '@/api/reports';
import { Button } from '@/components/Button';
import { DayField } from '@/components/DayField';
import { Group } from '@/components/Group';
import { List, type Row } from '@/components/List';
import { LoadingPart } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { datesOf, type Period } from '@/dates';
import { text } from '@/en';
import { dayWithYear, rupees, wholeRupees } from '@/format';
import { ShareNetworkIcon } from '@/icons';
import { type ReportId, reports } from '@/reportList';
import { shareFile } from '@/sharePdf';
import { box, colors, space } from '@/theme';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.report;
const periods = (Object.keys(words.periods) as Period[]).map((value) => ({ value, title: words.periods[value] }));

// One report, to read and to send as a PDF or an Excel file. person is a customer or supplier, for their statement.
export default function ReportPage() {
  const { id, project = '', person } = useLocalSearchParams<{ id: ReportId; project?: string; person?: string }>();
  const about = reports.find((one) => one.id === id);
  const [period, setPeriod] = useState<Period>(about && about.period !== 'none' ? about.period : 'all');
  const [days, setDays] = useState(() => datesOf('month'));
  const [projectId, setProjectId] = useState(project);
  const dated = about?.period !== 'none';
  const { from, to } = !dated ? { from: '', to: '' } : period === 'dates' ? days : datesOf(period);
  const wrong = from !== '' && to !== '' && from > to;
  const { data: projects } = useLoad(useCallback(() => (about?.byProject ? getProjects() : Promise.resolve([])), [about]), about?.byProject ? 'projects' : undefined);
  return (
    <Page
      key={JSON.stringify([from, to, projectId])}
      ask={{ id, from: wrong ? '' : from, to: wrong ? '' : to, projectId, person }}
      title={about?.title ?? words.statement}
      choices={
        (dated || about?.byProject) && (
          <Group>
            {dated && <Select label={words.dates} options={periods} value={period} onChange={(value) => setPeriod(value as Period)} />}
            {dated && period === 'dates' && <DayField label={text.statement.from} value={days.from} onChange={(value) => setDays({ ...days, from: value })} optional />}
            {dated && period === 'dates' && <DayField label={text.statement.to} value={days.to} onChange={(value) => setDays({ ...days, to: value })} error={wrong ? text.statement.wrongDays : undefined} optional />}
            {about?.byProject && <Select label={text.project} options={[{ value: '', title: words.allProjects }, ...(projects ?? []).map((one) => ({ value: one.id, title: one.name }))]} value={projectId} onChange={setProjectId} />}
          </Group>
        )
      }
    />
  );
}

function Page({ ask, title, choices }: { ask: ReportAsk; title: string; choices: ReactNode }) {
  const [asked] = useState(ask);
  const { data: report, failed, load, pull } = useLoad(useCallback(() => getReport(asked), [asked]));
  const pdf = useSave();
  const excel = useSave();
  const send = (type: 'pdf' | 'xlsx') => {
    if (!report) return;
    const saving = type === 'pdf' ? pdf : excel;
    saving.run(() => shareFile(reportPath(asked, type), [report.title, report.scope, report.to].filter(Boolean).join(' '), type), saving.stop, words.failed);
  };
  const problem = pdf.problem || excel.problem;
  return (
    <Screen
      pull={pull}
      header={<TopBar title={title} note={report?.scope} />}
      footer={
        <View style={{ gap: space.s }}>
          {problem !== '' && <Text color={colors.red}>{problem}</Text>}
          <View style={{ flexDirection: 'row', gap: space.m }}>
            <View style={{ flex: 1 }}>
              <Button title={words.excel} label={words.sendExcel} kind="outline" busy={excel.busy} disabled={!report || pdf.busy} onPress={() => send('xlsx')} />
            </View>
            <View style={{ flex: 2 }}>
              <Button title={words.pdf} icon={ShareNetworkIcon} busy={pdf.busy} disabled={!report || excel.busy} onPress={() => send('pdf')} />
            </View>
          </View>
        </View>
      }
    >
      {choices}
      {report && !failed ? <Body report={report} /> : <LoadingPart failed={failed} retry={load} look="cards" />}
    </Screen>
  );
}

function Body({ report }: { report: Report }) {
  return (
    <>
      <View style={styles.figures}>
        {report.figures.map(({ name, value, kind, tone }) => (
          <View key={name} style={styles.figure}>
            <Text size="small" color={colors.muted}>
              {name}
            </Text>
            <Text size="amount" color={tone === 'late' && value ? colors.red : tone === 'good' ? colors.green : undefined} numberOfLines={1} adjustsFontSizeToFit>
              {kind === 'percent' ? `${value}%` : wholeRupees(value)}
            </Text>
          </View>
        ))}
      </View>
      {report.tables.map((table) => (
        <Table key={table.title} table={table} />
      ))}
      {report.notes.map((note) => (
        <Text key={note} size="small" color={colors.muted}>
          {note}
        </Text>
      ))}
    </>
  );
}

const first = 20; // a long list opens with this many

function Table({ table: { title, columns, rows, total, empty } }: { table: Report['tables'][number] }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, first);
  const main = columns.findLastIndex((one) => one.phone === 'main');
  return (
    <Section title={title}>
      {rows.length === 0 ? (
        <Nothing title={empty} />
      ) : (
        <List
          rows={[
            ...shown.map((row, i) => toRow(columns, row, String(i))),
            // Two amounts, in and out, have no one total. They are in the boxes above.
            ...(total && (all || rows.length <= first) && columns.filter((one) => one.phone === 'main').length === 1 ? [{ key: 'total', title: words.total, right: <Text size="heading">{amount(Number(total[main] ?? 0))}</Text> }] : []),
          ]}
        />
      )}
      {!all && rows.length > first && <Button title={words.showAll(rows.length)} kind="link" onPress={() => setAll(true)} />}
    </Section>
  );
}

const amount = (value: number) => (value < 0 ? `-${rupees(-value)}` : rupees(value));

// A wide table becomes one row with a name, what is worth knowing below it, and one amount
function toRow(columns: Column[], { cells, to, late }: ReportRow, key: string): Row {
  const at = (place: Column['phone']) => columns.map((column, i) => ({ column, cell: cells[i] })).filter(({ column, cell }) => column.phone === place && cell !== null && cell !== '');
  const [name] = at('title');
  const plain: string[] = [];
  const named: string[] = [];
  for (const { column, cell } of at('note')) {
    const value = noteOf(column, cell);
    if (value) (column.kind === 'text' || (column.kind === 'date' && column.name === 'Date') ? plain : named).push(value.replaceAll(' ', '\u00A0')); // a name stays on one line with its amount
  }
  const [main] = at('main');
  const isIn = main?.column.name === 'In';
  return {
    key,
    title: String(name?.cell ?? ''),
    note: [plain.join(', '), named.join(', ')].filter(Boolean).join('\n'),
    right: main && (
      <Text size="strong" color={late ? colors.red : isIn ? colors.green : undefined}>
        {main.column.name === 'Out' ? amount(-Number(main.cell)) : amount(Number(main.cell))}
      </Text>
    ),
    onPress: to && (() => router.push(pages[to.kind](to.id))),
  };
}

function noteOf({ name, kind }: Column, cell: Cell) {
  if (kind === 'text') return String(cell);
  if (kind === 'date') return name === 'Date' ? dayWithYear(String(cell)) : `${name} ${dayWithYear(String(cell))}`;
  if (!Number(cell)) return ''; // nothing to say about a zero
  if (name === 'Days late') return words.daysLate(Number(cell));
  return `${name} ${kind === 'money' ? wholeRupees(Number(cell)) : kind === 'percent' ? `${cell}%` : cell}`;
}

const pages: Record<NonNullable<ReportRow['to']>['kind'], (id: string) => Href> = {
  project: (id) => `/project/${id}`,
  invoice: (id) => `/invoice/${id}`,
  expense: (id) => `/expense/${id}`,
  receipt: (id) => `/receipt/${id}`,
  booking: (id) => `/booking/${id}`,
  office: (id) => `/office-expense/${id}`,
  customer: (id) => `/report?id=customer&person=${id}`,
  supplier: (id) => `/report?id=supplier&person=${id}`,
};

const styles = StyleSheet.create({
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  figure: { ...box, flexGrow: 1, flexBasis: '45%', gap: 2, padding: 14 },
});
