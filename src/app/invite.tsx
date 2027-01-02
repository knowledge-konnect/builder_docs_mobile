import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { getAccess, type Invite, invite, type Kind } from '@/api/access';
import { getContactsWithEmail } from '@/api/people';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Group } from '@/components/Group';
import { InviteLink } from '@/components/InviteLink';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { colors } from '@/theme';
import { showToast } from '@/toast';
import { useAdded } from '@/useAdded';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.access;

async function getAll(projectId: string, kind: Kind) {
  const [access, investors] = await Promise.all([getAccess(projectId), kind === 'investor' ? getContactsWithEmail('investor') : []]);
  return { ...access, contacts: kind === 'investor' ? investors : access.customers };
}

// Makes an invitation link for the customer or an investor of a project, and shows it once
export default function InvitePage() {
  const { project, kind = 'customer', contact = '' } = useLocalSearchParams<{ project: string; kind?: Kind; contact?: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getAll(project, kind), [project, kind]));
  const [picked, setPicked] = useState(contact);
  const [typed, setTyped] = useState<string>();
  const [link, setLink] = useState<Invite>();
  const added = useAdded(data?.contacts.map((one) => one.id) ?? []);
  const saving = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.titles[kind]} />;
  const top = <TopBar title={words.titles[kind]} note={data.name} />;
  if (link) {
    return (
      <Screen header={top} footer={<Button title={text.close} kind="outline" onPress={() => router.back()} />}>
        <Text size="heading">{words.linkTitle(link.name)}</Text>
        <InviteLink invite={link} />
      </Screen>
    );
  }

  const fixed = kind === 'customer' && !data.flats;
  const one = data.contacts.find((person) => person.id === (fixed ? data.contacts[0]?.id : (added.added ?? picked)));
  const email = typed ?? one?.email ?? '';
  const right = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const missing = !one ? (fixed ? (data.hasCustomer ? words.oldCustomer : words.needCustomer) : words.choose) : !right && words.needEmail;
  const save = () =>
    one &&
    saving.run(
      () => invite(project, kind, one, email),
      (made) => {
        saving.stop();
        if (made) return setLink(made);
        showToast(words.ready(one.name));
        router.back();
      },
    );
  return (
    <Screen header={top} footer={<SaveFooter saving={saving} title={words.save} missing={missing} onPress={save} />}>
      <Text color={colors.muted}>{words.body}</Text>
      {fixed && one && <Text size="heading">{one.name}</Text>}
      {(!fixed || one) && (
        <Group>
          {!fixed && (
            <Select
              label={words.who[kind]}
              placeholder={words.choose}
              options={data.contacts.map((person) => ({ value: person.id, title: person.name, note: person.email || person.phone }))}
              value={one?.id}
              onChange={(id) => {
                added.stop();
                setTyped(undefined);
                setPicked(id);
              }}
              add={
                // A buyer comes with a booking
                kind === 'investor'
                  ? {
                      title: words.addInvestor,
                      onPress: (name) => {
                        setTyped(undefined);
                        added.watch();
                        router.push(`/new-person?type=investor&name=${encodeURIComponent(name)}`);
                      },
                    }
                  : { title: words.bookFlat, onPress: () => router.push(`/new-booking?project=${project}`) }
              }
            />
          )}
          {one && <Field label={words.email} value={email} onChangeText={setTyped} hint={words.emailNote} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />}
        </Group>
      )}
    </Screen>
  );
}
