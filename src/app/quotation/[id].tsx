import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { getGuide } from '@/api/guide';
import { answerQuotation, getOpenVersion, getQuotation, removeQuotation } from '@/api/quotations';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Menu, type MenuItem } from '@/components/Menu';
import { Pill } from '@/components/Pill';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { today } from '@/dates';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { CheckIcon, CopyIcon, PencilSimpleIcon, ProhibitIcon, XIcon } from '@/icons';
import { sharePdf } from '@/sharePdf';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.quotation;

export default function QuotationPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => Promise.all([getQuotation(id), getGuide().catch(() => undefined), getOpenVersion(id)]), [id]));
  const sharing = useSave();
  const saving = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} />;

  const [one, guide, version] = data;
  const waits = one.status === 'Generated' || one.status === 'Sent'; // for the customer's answer
  const needsProject = one.status === 'Accepted' && guide?.readyForProject.some(({ quotationId }) => quotationId === id);
  const openProject = () => router.push(`/new-project?quotation=${id}`);
  const acceptNow = async () => {
    await answerQuotation(id, 'Accepted');
    const [next] = await Promise.all([getGuide(), load()]);
    return next.readyForProject.some(({ quotationId }) => quotationId === id);
  };
  // A new version of a quotation that has a project already changes nothing in the project by itself
  const acceptedNow = (wantsProject: boolean) => {
    saving.stop();
    if (wantsProject) openProject();
    else showToast(words.changeProject);
  };
  const problem = sharing.problem || saving.problem;
  const expired = waits && one.validUntil !== '' && one.validUntil < today();
  const closed = one.status === 'Rejected' || one.status === 'Expired';
  const edit = () => router.push(`/new-quotation?edit=${id}`);
  const changed = () => {
    showToast(words.answered);
    load();
  };
  const items: MenuItem[] = [
    { title: words.copy, icon: CopyIcon, onPress: () => router.push(`/new-quotation?copy=${id}`) },
    ...(one.status !== 'Accepted' && one.status !== 'Completed' ? [{ title: words.edit, icon: PencilSimpleIcon, onPress: edit }] : []),
    ...(expired ? [{ title: words.yes, icon: CheckIcon, ask: { title: words.yes, note: words.lateNote, button: words.yes, safe: true, reason: true, run: (note: string) => answerQuotation(id, 'Accepted', note), done: changed } }] : []),
    ...(waits ? [{ title: words.no, icon: XIcon, ask: { title: words.no, note: words.noNote, button: words.noButton, safe: true, reason: true, run: (note: string) => answerQuotation(id, 'Rejected', note), done: changed } }] : []),
    ...(one.status !== 'Accepted' && one.status !== 'Completed'
      ? [
          {
            title: words.remove,
            icon: ProhibitIcon,
            ask: {
              title: words.removeTitle,
              note: words.removeNote,
              button: words.remove,
              run: () => removeQuotation(id),
              done: () => {
                showToast(words.removed);
                router.back();
              },
            },
          },
        ]
      : []),
  ];

  return (
    <Screen
      pull={pull}
      header={<TopBar title={one.project || one.number} note={[one.customer, one.project && one.number].filter(Boolean).join(', ')} right={items.length > 0 && <Menu items={items} />} />}
      footer={
        one.status === 'Draft' ? (
          <Button title={words.continue} onPress={edit} />
        ) : (
          <View style={{ gap: space.s }}>
            {problem !== '' && (
              <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
                {problem}
              </Text>
            )}
            <Button title={words.share} kind={needsProject ? 'outline' : 'main'} busy={sharing.busy} onPress={() => sharing.run(() => sharePdf('quotations', id, `${words.title} ${one.number}`), sharing.stop, words.shareFailed)} />
            {expired && <Button title={words.newDate} kind="outline" onPress={edit} />}
            {closed && <Button title={words.change} kind="outline" onPress={edit} />}
            {waits && !expired && <Button title={words.yes} kind="outline" busy={saving.busy} onPress={() => saving.run(acceptNow, acceptedNow)} />}
            {needsProject && <Button title={words.project} onPress={openProject} />}
            {one.status === 'Accepted' && <Button title={version ? words.openVersion : words.newVersion} kind="link" onPress={() => router.push(version ? `/quotation/${version}` : `/new-quotation?version=${id}`)} />}
          </View>
        )
      }
    >
      <View style={{ alignItems: 'center', gap: space.s }}>
        <Text size="hero">{rupees(one.amount)}</Text>
        <View>
          <Pill title={text.quotationStatus[one.status]} tone={one.status === 'Accepted' ? 'good' : waits ? 'soon' : 'plain'} />
        </View>
        {expired && <Text color={colors.red}>{words.expired}</Text>}
        {one.reason !== '' && <Text color={colors.muted}>{`${words.reason}: ${one.reason}`}</Text>}
        {one.status === 'Accepted' && (
          <Text size="small" color={colors.muted} style={{ textAlign: 'center' }}>
            {words.locked}
          </Text>
        )}
      </View>
      {one.items.length > 0 && (
        <Section title={text.newQuotation.work}>
          <List rows={one.items.map((item, i) => ({ key: String(i), title: item.name, note: item.note ? undefined : [item.quantity, item.unit, '×', rupees(item.rate)].filter(Boolean).join(' '), right: item.note ? undefined : <Text size="strong">{rupees(item.amount)}</Text> }))} />
        </Section>
      )}
      <Facts
        facts={[
          ...one.charges.map((charge): [string, string] => [charge.name, rupees(charge.amount)]),
          ...(one.discount ? [[words.discount, `-${rupees(one.discount)}`] as [string, string]] : []),
          ...(one.tax ? [[one.taxName, rupees(one.tax)] as [string, string]] : []),
          [text.newQuotation.total, rupees(one.amount)],
          ...(one.validUntil ? [[words.valid, fullDay(one.validUntil)] as [string, string]] : []),
        ]}
      />
      {one.parts.length > 0 && one.amount > 0 && (
        <Section title={text.projectPage.plan}>
          <List rows={one.parts.map((part, i) => ({ key: String(i), title: part.name, note: `${part.percent}%`, right: <Text size="strong">{rupees(part.amount)}</Text> }))} />
        </Section>
      )}
    </Screen>
  );
}
