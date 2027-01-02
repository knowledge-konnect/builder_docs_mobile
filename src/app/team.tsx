import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { isOwner, me } from '@/api/account';
import { addMember, getTeam, type Member, setActive, setPassword, setRole } from '@/api/team';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Field } from '@/components/Field';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { PlusIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.team;

// The same as on the website: an admin changes staff only, and nobody changes the owner or themselves here
const canChange = (one: Member) => one.role !== 'owner' && one.email !== me()?.email && (isOwner() || one.role === 'staff');

export default function Team() {
  const { data: team, failed, load, pull } = useLoad(getTeam);
  const [adding, setAdding] = useState(false);
  const [chosen, setChosen] = useState<Member>();
  if (!team || failed) return <Loading failed={failed} retry={load} />;
  const saved = () => {
    setAdding(false);
    setChosen(undefined);
    showToast(text.saved);
    load();
  };
  return (
    <Screen pull={pull} header={<TopBar title={words.title} />} footer={<Button title={words.add} icon={PlusIcon} onPress={() => setAdding(true)} />}>
      <List
        rows={team.map((one) => ({
          key: one.userId,
          title: one.name,
          note: [text.account.roles[one.role], !one.active && words.off].filter(Boolean).join(', '),
          noteColor: one.active ? undefined : colors.red,
          onPress: canChange(one) ? () => setChosen(one) : undefined,
        }))}
      />
      <Sheet title={words.add} open={adding} close={() => setAdding(false)}>
        <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
          <AddPerson saved={saved} />
        </ScrollView>
      </Sheet>
      <Sheet title={chosen?.name ?? ''} open={!!chosen} close={() => setChosen(undefined)}>
        <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
          {chosen && <ChangeMember member={chosen} saved={saved} />}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

type Job = 'staff' | 'admin';

// Only the owner can add an admin, or make someone one
const JobChoice = ({ value, onChange }: { value: Job; onChange: (job: Job) => void }) => (
  <View style={{ gap: space.s }}>
    <Choices label={words.role} options={(['staff', 'admin'] as const).map((job) => ({ value: job, title: text.account.roles[job] }))} value={value} onChange={onChange} />
    <Text size="small" color={colors.muted}>
      {words.roles[value]}
    </Text>
  </View>
);

function AddPerson({ saved }: { saved: () => void }) {
  const [role, setJob] = useState<Job>('staff');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setFirst] = useState('');
  const [tried, setTried] = useState(false);
  const saving = useSave();
  function save() {
    setTried(true);
    if (!name.trim() || !email.trim() || password.length < 8) return;
    saving.run(() => addMember({ fullName: name.trim(), email: email.trim(), password, role }), saved);
  }
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Field label={words.name} value={name} onChangeText={setName} error={tried && !name.trim() ? text.personForm.needName : undefined} autoCapitalize="words" />
      <Field label={text.login.email} value={email} onChangeText={setEmail} error={tried && !email.trim() ? text.login.needEmail : undefined} keyboardType="email-address" autoCapitalize="none" />
      <Field label={words.first} value={password} onChangeText={setFirst} hint={words.firstNote} error={tried && password.length < 8 ? words.firstNote : undefined} autoCapitalize="none" autoCorrect={false} autoComplete="off" />
      {isOwner() && <JobChoice value={role} onChange={setJob} />}
      <SaveFooter saving={saving} title={words.save} onPress={save} />
    </View>
  );
}

function ChangeMember({ member, saved }: { member: Member; saved: () => void }) {
  const [password, setNew] = useState('');
  const [role, setJob] = useState(member.role as Job);
  const changing = useSave();
  const saving = useSave();
  const access = useSave();
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Text color={colors.muted}>{member.email}</Text>
      {member.active && isOwner() && (
        <>
          <JobChoice value={role} onChange={setJob} />
          {role !== member.role && <SaveFooter saving={changing} title={words.saveRole} onPress={() => changing.run(() => setRole(member.userId, role), saved)} />}
        </>
      )}
      {member.active && (
        <>
          <Field label={words.password} value={password} onChangeText={setNew} hint={words.passwordNote} autoCapitalize="none" autoCorrect={false} autoComplete="off" />
          <SaveFooter saving={saving} title={words.savePassword} missing={password.length < 8 && text.newPassword.rule} onPress={() => saving.run(() => setPassword(member.userId, password), saved)} />
        </>
      )}
      {access.problem !== '' && <Text color={colors.red}>{access.problem}</Text>}
      <Button title={member.active ? words.stop : words.allow} kind={member.active ? 'danger' : 'outline'} busy={access.busy} onPress={() => access.run(() => setActive(member.userId, !member.active), saved)} />
    </View>
  );
}

// On a small phone with the keyboard open, the form is taller than the screen
const styles = StyleSheet.create({ scroll: { flexShrink: 1, flexGrow: 0 } });
