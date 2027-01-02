import { useState } from 'react';
import { View } from 'react-native';
import { isOwner, me } from '@/api/account';
import { addStaff, getTeam, type Member, setActive, setPassword } from '@/api/team';
import { Button } from '@/components/Button';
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
        <AddStaff saved={saved} />
      </Sheet>
      <Sheet title={chosen?.name ?? ''} open={!!chosen} close={() => setChosen(undefined)}>
        {chosen && <ChangeMember member={chosen} saved={saved} />}
      </Sheet>
    </Screen>
  );
}

function AddStaff({ saved }: { saved: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setFirst] = useState('');
  const [tried, setTried] = useState(false);
  const saving = useSave();
  function save() {
    setTried(true);
    if (!name.trim() || !email.trim() || password.length < 8) return;
    saving.run(() => addStaff({ fullName: name.trim(), email: email.trim(), password }), saved);
  }
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Field label={words.name} value={name} onChangeText={setName} error={tried && !name.trim() ? text.personForm.needName : undefined} autoCapitalize="words" />
      <Field label={text.login.email} value={email} onChangeText={setEmail} error={tried && !email.trim() ? text.login.needEmail : undefined} keyboardType="email-address" autoCapitalize="none" />
      <Field label={words.first} value={password} onChangeText={setFirst} hint={words.firstNote} error={tried && password.length < 8 ? words.firstNote : undefined} autoCapitalize="none" autoCorrect={false} autoComplete="off" />
      <SaveFooter saving={saving} title={words.save} onPress={save} />
    </View>
  );
}

function ChangeMember({ member, saved }: { member: Member; saved: () => void }) {
  const [password, setNew] = useState('');
  const saving = useSave();
  const access = useSave();
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Text color={colors.muted}>{member.email}</Text>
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
