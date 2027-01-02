import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type CanSee, getAccess, type Invite, inviteAgain, stopAccess } from '@/api/access';
import type { Access } from '@/api/investors';
import { Button } from '@/components/Button';
import { InviteLink } from '@/components/InviteLink';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.access;
const color: Record<Access, string> = { none: colors.muted, invited: colors.amber, expired: colors.red, open: colors.green, removed: colors.red };

// The customer and investors who can open the project on the website
export default function AccessPage() {
  const { project } = useLocalSearchParams<{ project: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => getAccess(project), [project]));
  const [chosen, setChosen] = useState<CanSee>();
  const [invite, setInvite] = useState<Invite>();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} />;
  const { people, flats, hasCustomer, customers } = data;
  const needsBooking = flats && customers.length === 0;
  const canInvite = flats || (customers.length > 0 && !people.some((one) => one.kind === 'customer'));
  const close = () => {
    setChosen(undefined);
    setInvite(undefined);
  };
  // Someone who was never invited may still need an email, so that page asks for it
  const open = (one: CanSee) => (one.access === 'none' && one.contactId ? router.push(`/invite?project=${project}&kind=investor&contact=${one.contactId}`) : setChosen(one));
  return (
    <Screen
      pull={pull}
      header={<TopBar title={words.title} note={data.name} />}
      footer={
        <View style={styles.row}>
          {canInvite && (
            <View style={{ flex: 1 }}>
              <Button title={needsBooking ? words.bookFlat : words.inviteCustomer} onPress={() => router.push(needsBooking ? `/new-booking?project=${project}` : `/invite?project=${project}&kind=customer`)} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Button title={words.inviteInvestor} kind={canInvite ? 'outline' : 'main'} onPress={() => router.push(`/invite?project=${project}&kind=investor`)} />
          </View>
        </View>
      }
    >
      <Text color={colors.muted}>{words.body}</Text>
      {people.length > 0 ? <List rows={people.map((one) => ({ key: one.id, title: one.name, note: words.kinds[one.kind], right: <Text size="strong" color={color[one.access]}>{words.states[one.access]}</Text>, onPress: () => open(one) }))} /> : <Nothing title={words.none} />}
      {needsBooking && <Text color={colors.muted}>{words.needBooking}</Text>}
      {!hasCustomer && <Button title={text.projectPage.needCustomer} kind="outline" onPress={() => router.push(`/new-project?edit=${project}`)} />}
      {hasCustomer && !flats && customers.length === 0 && <Text color={colors.amber}>{words.oldCustomer}</Text>}
      <Sheet title={invite ? words.linkTitle(invite.name) : (chosen?.name ?? '')} open={!!chosen} close={close}>
        {invite ? (
          <InviteLink invite={invite} />
        ) : (
          chosen && (
            <Change
              projectId={project}
              one={chosen}
              linked={(link) => {
                if (link) setInvite(link);
                else {
                  showToast(words.ready(chosen.name));
                  close();
                }
                load();
              }}
              stopped={() => {
                showToast(words.stopped);
                close();
                load();
              }}
            />
          )
        )}
      </Sheet>
    </Screen>
  );
}

function Change({ projectId, one, linked, stopped }: { projectId: string; one: CanSee; linked: (invite?: Invite) => void; stopped: () => void }) {
  const inviting = useSave();
  const stopping = useSave();
  const problem = inviting.problem || stopping.problem;
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Text color={colors.muted}>{[one.email, words.states[one.access]].filter(Boolean).join(', ')}</Text>
      {problem !== '' && (
        <Text color={colors.red} accessibilityLiveRegion="polite">
          {problem}
        </Text>
      )}
      {one.access !== 'open' && <Button title={words.newLink} busy={inviting.busy} disabled={stopping.busy} onPress={() => inviting.run(() => inviteAgain(projectId, one), linked)} />}
      {one.access !== 'removed' && one.access !== 'none' && (
        <View style={{ gap: space.s }}>
          <Button title={words.stop} kind="danger" busy={stopping.busy} disabled={inviting.busy} onPress={() => stopping.run(() => stopAccess(one), stopped)} />
          <Text size="small" color={colors.muted}>
            {words.stopNote}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: space.m } });
