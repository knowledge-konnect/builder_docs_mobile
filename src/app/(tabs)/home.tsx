import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { getHome } from '@/api/home';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { PdfDetails } from '@/components/PdfDetails';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { SitePicture } from '@/components/SitePicture';
import { StartGuide } from '@/components/StartGuide';
import { Text } from '@/components/Text';
import { WorkCard } from '@/components/WorkCard';
import { text } from '@/en';
import { dueWords, rupees, when, wholeRupees } from '@/format';
import { box, colors, gradients, radius, space, status } from '@/theme';
import { useLoad } from '@/useLoad';

const words = text.home;

export default function Home() {
  const { data: home, oldFrom, failed, load, pull } = useLoad(getHome, 'home-3');
  if (!home || failed) return <Loading failed={failed} retry={load} look="home" />;
  return (
    <Screen
      inTabs
      pull={pull}
      header={
        <View style={styles.top}>
          <View style={styles.company}>
            <Image source={require('../../../assets/logo.png')} style={{ width: 44, height: 44 }} />
            <View style={{ flex: 1 }}>
              <Text size="heading" color={colors.white} accessibilityRole="header" numberOfLines={1}>
                {home.company}
              </Text>
              <Text size="small" color={colors.onNavy}>
                {[home.count, oldFrom && words.updated(when(oldFrom))].filter(Boolean).join(', ')}
              </Text>
            </View>
          </View>
          <View style={styles.row}>
            <Total title={words.collect} amount={home.collect.amount} note={words.customers(home.collect.people)} onPress={() => router.navigate('/money?show=collect')} />
            <Total title={words.pay} amount={home.pay.amount} note={words.bills(home.pay.bills)} onPress={() => router.navigate('/money?show=pay')} />
          </View>
        </View>
      }
    >
      {home.attention.length > 0 && (
        <Section title={words.attention}>
          <List
            rows={home.attention.map(({ kind, id, name, amount, dueOn }) => {
              const due = dueWords(dueOn);
              return { key: kind + id, title: name, note: due.words, noteColor: status[due.tone].text, right: <Text size="strong">{rupees(amount)}</Text>, onPress: () => router.navigate(`/money?show=${kind}`) };
            })}
          />
        </Section>
      )}
      {home.guide && <StartGuide guide={home.guide} />}
      {home.attention.length === 0 && home.projects.length > 0 && <Nothing title={words.nothing} />}

      {home.projects.length > 0 && (
        <Section title={words.projects} link={words.allProjects} onLink={() => router.navigate('/projects')}>
          <View style={{ gap: space.m }}>
            {home.projects.map((project) => (
              <WorkCard key={project.id} work={project} note={project.customer} stage={text.projectStatus[project.status]} onPress={() => router.push(`/project/${project.id}`)}>
                <View style={styles.row}>
                  <Sum title={words.received} amount={project.received} />
                  <Sum title={words.spent} amount={project.spent} />
                </View>
              </WorkCard>
            ))}
          </View>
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

const Sum = ({ title, amount }: { title: string; amount: number }) => (
  <View style={{ flex: 1 }}>
    <Text size="small" color={colors.muted}>
      {title}
    </Text>
    <Text size="strong">{rupees(amount)}</Text>
  </View>
);

function Total({ title, amount, note, onPress }: { title: string; amount: number; note: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.total, pressed && { opacity: 0.85 }]}>
      <Text size="small" color={colors.onNavy}>
        {title}
      </Text>
      <Text size="amount" color={colors.white} numberOfLines={1} adjustsFontSizeToFit>
        {wholeRupees(amount)}
      </Text>
      <Text size="small" color={colors.onNavy}>
        {note}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.l, padding: space.l, paddingTop: space.m, backgroundColor: colors.navy, backgroundImage: gradients.home, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  company: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  row: { flexDirection: 'row', gap: space.m },
  total: { flex: 1, gap: 2, padding: space.m, borderWidth: 1, borderColor: `${colors.white}26`, borderRadius: radius.l, backgroundColor: `${colors.white}14` },
  photo: { ...box, flex: 1, overflow: 'hidden' },
});
