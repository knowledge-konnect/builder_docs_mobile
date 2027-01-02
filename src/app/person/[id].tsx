import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { getGivenBy, type InProject } from '@/api/investors';
import { type Due, getToPay } from '@/api/money';
import { getCustomerIds, getIsHidden, getPerson, type PersonType, removePerson, setHidden } from '@/api/people';
import { getProjects, type Project } from '@/api/projects';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Menu } from '@/components/Menu';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { callPhone, openWhatsApp } from '@/contact';
import { text } from '@/en';
import { dueWords, rupees } from '@/format';
import { EyeIcon, EyeSlashIcon, FileTextIcon, PencilSimpleIcon, PhoneIcon, ProhibitIcon, WhatsappLogoIcon } from '@/icons';
import { colors, space, status } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';

const words = text.person;

async function getAll(id: string, type: PersonType) {
  const [person, hidden, projects, bills] = await Promise.all([
    getPerson(id),
    getIsHidden(id),
    type === 'customer' ? Promise.all([getCustomerIds(id), getProjects()]).then(([ids, all]) => all.filter((one) => ids.includes(one.customerId))) : [],
    type === 'supplier' ? getToPay().then((all) => all.filter((one) => one.contactId === id)) : [],
  ]);
  return { person, hidden, projects, bills, given: type === 'investor' ? await getGivenBy(id, person.email) : [] };
}

// One customer, supplier or investor, with their projects or bills
export default function PersonPage() {
  const { id, type = 'customer' } = useLocalSearchParams<{ id: string; type?: PersonType }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => getAll(id, type), [id, type]));
  if (!data || failed) return <Loading failed={failed} retry={load} />;
  const { person, hidden, projects, bills, given } = data;
  const facts = ([[words.phone, person.phone], [words.email, person.email], [words.address, [person.address, person.city, person.state, person.pin].filter(Boolean).join(', ')], [text.personForm.contactName, person.contactName], [text.personForm.notes, person.notes], [words.gst, person.gst]] as [string, string][]).filter(([, value]) => value);

  const menu = (
    <Menu
      items={[
        { title: text.personForm.edit, icon: PencilSimpleIcon, onPress: () => router.push(`/new-person?edit=${id}&type=${type}`) },
        {
          title: hidden ? text.personForm.showAgain : text.personForm.hide,
          icon: hidden ? EyeIcon : EyeSlashIcon,
          ask: {
            title: hidden ? text.personForm.showAgain : text.personForm.hideTitle(person.name),
            note: hidden ? person.name : text.personForm.hideNote,
            button: hidden ? text.personForm.showAgain : text.personForm.hide,
            safe: true,
            run: () => setHidden(id, !hidden),
            done: () => {
              showToast(hidden ? text.personForm.shownAgain : text.personForm.hidden);
              router.back();
            },
          },
        },
        {
          title: text.personForm.remove,
          icon: ProhibitIcon,
          ask: {
            title: text.personForm.removeTitle(person.name),
            note: text.personForm.removeNote,
            button: text.personForm.remove,
            run: () => removePerson(id),
            done: () => {
              showToast(text.personForm.removed);
              router.back();
            },
          },
        },
      ]}
    />
  );

  return (
    <Screen
      pull={pull}
      header={<TopBar title={person.name} note={person.city} right={menu} />}
      footer={
        type === 'customer' && !hidden && (
          <View style={styles.row}>
            <Half title={words.quotation} onPress={() => router.push(`/new-quotation?customer=${id}`)} />
            <Half title={words.project} main onPress={() => router.push(`/new-project?customer=${id}`)} />
          </View>
        )
      }
    >
      {person.phone !== '' && (
        <View style={styles.row}>
          <View style={styles.half}>
            <Button title={words.call} kind="small" icon={PhoneIcon} onPress={() => callPhone(person.phone)} />
          </View>
          <View style={styles.half}>
            <Button title={words.whatsapp} kind="smallGreen" icon={WhatsappLogoIcon} onPress={() => openWhatsApp('', person.phone)} />
          </View>
        </View>
      )}
      {facts.length > 0 && <Facts facts={facts} />}
      {type === 'customer' && <List rows={[{ key: 'statement', title: text.statement.title, note: text.statement.note, icon: FileTextIcon, onPress: () => router.push(`/statement?person=${id}`) }]} />}
      {type === 'customer' && <Projects projects={projects} />}
      {type === 'supplier' && <Bills bills={bills} />}
      {type === 'supplier' && <List rows={[{ key: 'statement', title: text.statement.title, note: text.statement.bills, icon: FileTextIcon, onPress: () => router.push(`/report?id=supplier&person=${id}`) }]} />}
      {type === 'investor' && <Money given={given} />}
    </Screen>
  );
}

const Half = ({ title, main, onPress }: { title: string; main?: boolean; onPress: () => void }) => (
  <View style={styles.half}>
    <Button title={title} kind={main ? 'main' : 'outline'} onPress={onPress} />
  </View>
);

const Projects = ({ projects }: { projects: Project[] }) => (
  <Section title={words.projects}>
    {projects.length ? (
      <List rows={projects.map((one) => ({ key: one.id, title: one.name, note: `${text.projectStatus[one.status]}, ${text.percentDone(one.percent)}`, right: <Amount name={text.projects.toCollect} amount={one.toCollect} />, onPress: () => router.push(`/project/${one.id}`) }))} />
    ) : (
      <Nothing title={words.noProjects} />
    )}
  </Section>
);

const Bills = ({ bills }: { bills: Due[] }) => (
  <Section title={words.bills}>
    {bills.length ? (
      <List
        rows={bills.map((one) => {
          const due = dueWords(one.dueOn);
          return { key: one.id, title: one.project, note: due.words, noteColor: status[due.tone].text, right: <Text size="strong">{rupees(one.amount)}</Text>, onPress: () => router.push(`/pay-supplier?bill=${one.id}`) };
        })}
      />
    ) : (
      <Nothing title={words.noBills} />
    )}
  </Section>
);

const Money = ({ given }: { given: InProject[] }) => (
  <Section title={text.investors.projects}>
    {given.length ? (
      <List rows={given.map((one) => ({ key: one.projectId, title: one.project, right: <Text size="strong">{rupees(one.amount)}</Text>, onPress: () => router.push(`/project-investors?project=${one.projectId}&name=${encodeURIComponent(one.project)}`) }))} />
    ) : (
      <Nothing title={text.investors.nothing} />
    )}
  </Section>
);

const Amount = ({ name, amount }: { name: string; amount: number }) => (
  <View style={{ alignItems: 'flex-end' }}>
    <Text size="strong">{rupees(amount)}</Text>
    <Text size="small" color={colors.muted}>
      {name}
    </Text>
  </View>
);

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: space.m }, half: { flex: 1 } });
