import { type Href, router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { type Coming, getHome } from '@/api/home';
import type { Project } from '@/api/projects';
import { type BadgeTone, IconBadge } from '@/components/IconBadge';
import { List, type Row } from '@/components/List';
import { Loading } from '@/components/Loading';
import { MonthCard } from '@/components/MonthCard';
import { Nothing } from '@/components/Nothing';
import { PdfDetails } from '@/components/PdfDetails';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SitePicture } from '@/components/SitePicture';
import { StartGuide } from '@/components/StartGuide';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { dueWords, rupees, shortDay, shortRupees, when, wholeRupees } from '@/format';
import { CameraIcon, FileTextIcon, HandCoinsIcon, type Icon, KeyIcon, ReceiptIcon } from '@/icons';
import { box, colors, fonts, space, status } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.home;
const quick: { title: string; icon: Icon; tone?: BadgeTone; href: Href }[] = [
  { title: words.quick.payment, icon: HandCoinsIcon, tone: 'green', href: '/payment' },
  { title: words.quick.expense, icon: ReceiptIcon, tone: 'red', href: '/add-expense' },
  { title: words.quick.photo, icon: CameraIcon, tone: 'navy', href: '/photo' },
  { title: words.quick.quotation, icon: FileTextIcon, href: '/new-quotation' },
];
const bookFlat: (typeof quick)[number] = { title: words.quick.flat, icon: KeyIcon, tone: 'green', href: '/new-booking' };

export default function Home() {
  const { data: home, oldFrom, failed, load, pull } = useLoad(getHome, 'home-4');
  if (!home || failed) return <Loading failed={failed} retry={load} look="home" />;
  const { attention, guide, flatSales } = home;
  const urgent: Row[] = [
    ...attention.map(({ kind, id, name, amount, dueOn }): Row => {
      const due = dueWords(dueOn);
      return { key: kind + id, title: name, note: `${kind === 'collect' ? words.collect : words.pay}, ${due.words}`, noteColor: status[due.tone].text, right: <Text size="strong">{rupees(amount)}</Text>, onPress: () => router.navigate(`/money?show=${kind}&only=${id}`) };
    }),
    ...(guide?.readyForProject ?? []).map(({ quotationId, customerName }): Row => ({ key: quotationId, title: text.guide.accepted(customerName ?? ''), note: text.guide.create, noteColor: colors.primaryText, onPress: () => router.push(`/new-project?quotation=${quotationId}`) })),
  ];
  return (
    <Screen
      inTabs
      pull={pull}
      header={
        <View style={styles.company}>
          <Image source={require('../../../assets/logo.png')} style={{ width: 40, height: 40 }} />
          <View style={{ flex: 1 }}>
            <Text size="heading" color={colors.white} accessibilityRole="header" numberOfLines={1}>
              {home.company}
            </Text>
            <Text size="small" color={colors.onNavy} numberOfLines={1}>
              {[home.count, oldFrom && words.updated(when(oldFrom))].filter(Boolean).join(', ')}
            </Text>
          </View>
        </View>
      }
    >
      <View>
        <View style={styles.behind} />
        <MonthCard months={home.months} />
      </View>

      <View style={styles.row}>
        <Total title={words.collect} {...home.collect} href="/money?show=collect&only=" />
        <Total title={words.pay} {...home.pay} href="/money?show=pay&only=" />
      </View>

      <View style={{ flexDirection: 'row', marginHorizontal: -space.m }}>
        {(flatSales ? [...quick, bookFlat] : quick).map(({ title, icon, tone, href }) => (
          <Pressable key={title} accessibilityRole="button" onPress={() => router.push(href)} style={({ pressed }) => [styles.quick, pressed && { opacity: 0.6 }]}>
            <IconBadge icon={icon} tone={tone} />
            <Text size="small" maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.semibold }}>
              {title}
            </Text>
          </Pressable>
        ))}
      </View>

      {guide && <StartGuide guide={guide} />}
      {urgent.length > 0 && (
        <Section title={words.attention}>
          <List rows={urgent} />
        </Section>
      )}
      {urgent.length === 0 && home.projects.length > 0 && <Nothing title={words.nothing} />}

      {home.projects.length > 0 && (
        <Section title={words.projects} link={words.allProjects} onLink={() => router.navigate('/projects')}>
          <View style={{ gap: space.m }}>
            {home.projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </View>
        </Section>
      )}

      {flatSales && flatSales.bookings > 0 && (
        <Section title={words.flatSales}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/bookings')} style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.soft }]}>
            <View style={styles.row}>
              <Fact name={words.booked(flatSales.bookings)} value={String(flatSales.bookings)} />
              <Fact name={words.paid} value={shortRupees(flatSales.paid)} />
              <Fact name={words.toCome} value={shortRupees(flatSales.balanceDue)} />
            </View>
            <ProgressBar percent={flatSales.agreementValue ? (flatSales.paid / flatSales.agreementValue) * 100 : 0} color={colors.green} />
          </Pressable>
        </Section>
      )}

      {home.coming.length > 0 && (
        <Section title={words.coming}>
          <List rows={home.coming.map((one, i) => comingRow(one, i))} />
        </Section>
      )}

      <PdfDetails missing={home.missing} />

      {home.photos.length > 0 && (
        <Section title={words.photos}>
          <View style={styles.row}>
            {home.photos.map((photo) => (
              <Pressable key={photo.id} accessibilityRole="button" onPress={() => router.push(`/project/${photo.projectId}`)} style={({ pressed }) => [styles.photo, pressed && { opacity: 0.85 }]}>
                <SitePicture photo={photo} />
                <View style={{ padding: space.m }}>
                  <Text size="strong" numberOfLines={2}>
                    {photo.project}
                  </Text>
                  <Text size="small" color={colors.muted} numberOfLines={1}>
                    {photo.stage}, {when(photo.at)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </Section>
      )}
    </Screen>
  );
}

// What is late is red, and the number is the website's
function Total({ title, amount, late, href }: { title: string; amount: number; late: number; href: Href }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.navigate(href)} style={({ pressed }) => [styles.total, pressed && { backgroundColor: colors.soft }]}>
      <Text size="small" color={colors.muted}>
        {title}
      </Text>
      <Text size="amount" numberOfLines={1} adjustsFontSizeToFit>
        {wholeRupees(amount)}
      </Text>
      <Text size="small" color={late > 0 ? colors.red : colors.green} numberOfLines={1} style={{ fontFamily: fonts.semibold }}>
        {late > 0 ? words.late(wholeRupees(late)) : words.notLate}
      </Text>
    </Pressable>
  );
}

const Fact = ({ name, value, color }: { name: string; value: string; color?: string }) => (
  <View style={{ flex: 1 }}>
    <Text size="small" color={colors.muted}>
      {name}
    </Text>
    <Text size="strong" color={color}>
      {value}
    </Text>
  </View>
);

function ProjectCard({ project: { id, name, customer, place, percent, stage, status: state, toCollect, spent, budget } }: { project: Project }) {
  const used = budget ? Math.round((spent / budget) * 100) : undefined;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/project/${id}`)} style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.soft }]}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text size="heading">{name}</Text>
          <Text size="small" color={colors.muted} numberOfLines={1}>
            {[state === 'in_progress' ? stage : text.projectStatus[state], place || customer].filter(Boolean).join(', ')}
          </Text>
        </View>
        <Text size="heading">{percent}%</Text>
      </View>
      <ProgressBar percent={percent} />
      <View style={styles.row}>
        <Fact name={words.collect} value={rupees(toCollect)} />
        {used === undefined ? <Fact name={words.spent} value={rupees(spent)} /> : <Fact name={words.budget} value={`${used}%`} color={used > 100 ? colors.red : undefined} />}
      </View>
    </Pressable>
  );
}

const pages: Record<Coming['kind'], (one: Coming) => Href> = {
  customer_invoice: () => '/money?show=collect&only=',
  supplier_bill: () => '/money?show=pay&only=',
  flat_instalment: () => '/bookings',
  stage_end: ({ projectId }) => `/project/${projectId}`,
  po_delivery: ({ projectId }) => `/orders?project=${projectId}`,
};

const comingRow = (one: Coming, i: number): Row => ({
  key: `${one.kind} ${i}`,
  title: one.title.split(' · ').at(-1) ?? '', // "INV/2026/001 · Lakshmi": who it is says more than the number
  note: [`${words.comingKinds[one.kind]}, ${shortDay(one.date)}`, one.subtitle?.replaceAll(' · ', ', ')].filter(Boolean).join('. '),
  right: one.amount === null ? undefined : <Text size="strong">{rupees(one.amount)}</Text>,
  onPress: () => router.push(pages[one.kind](one)),
});

const styles = StyleSheet.create({
  company: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l, paddingBottom: space.s, backgroundColor: colors.navy },
  behind: { position: 'absolute', top: -space.l, left: -space.l, right: -space.l, height: 170, backgroundColor: colors.navy, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }, // the navy top goes on behind the first card
  row: { flexDirection: 'row', gap: space.m },
  total: { ...box, flex: 1, gap: 2, padding: 14 },
  quick: { flex: 1, alignItems: 'center', gap: 6 },
  card: { ...box, gap: 14, padding: 18 },
  photo: { ...box, flex: 1, overflow: 'hidden' },
});
