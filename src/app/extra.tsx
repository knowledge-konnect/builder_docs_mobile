import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { getCompany } from '@/api/company';
import { answerExtra, type Extra, getExtras } from '@/api/extra';
import { getBillingCustomers } from '@/api/people';
import { getProject } from '@/api/projects';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Pill } from '@/components/Pill';
import { ListScreen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { openWhatsApp } from '@/contact';
import { text } from '@/en';
import { rupees, when } from '@/format';
import { PlusIcon, WhatsappLogoIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.extra;
const tones = { sent: 'soon', approved: 'good', rejected: 'late', withdrawn: 'plain' } as const;

// Who answered and when. This line is the proof.
const answerLine = ({ status, decidedAt, decidedBy, decidedByCustomer }: Extra) =>
  decidedAt && decidedBy && status !== 'withdrawn' ? (decidedByCustomer ? words.byCustomer(decidedBy, when(decidedAt)) : words.byBuilder(decidedBy, when(decidedAt))) : '';

// Work that was not in the quotation, and the customer's yes or no
export default function ExtraWork() {
  const { project: projectId } = useLocalSearchParams<{ project: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => Promise.all([getExtras(projectId), getProject(projectId), getBillingCustomers(), getCompany()]), [projectId]));
  const [chosen, setChosen] = useState<Extra>();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.title} look="list" />;
  const [list, project, customers, company] = data;
  const phone = customers.find((one) => one.id === project.customerId)?.phone;

  return (
    <>
      <ListScreen
        pull={pull}
        header={<TopBar title={words.title} note={project.name} />}
        footer={project.status !== 'completed' && <Button title={words.add} icon={PlusIcon} onPress={() => router.push(`/new-extra?project=${projectId}`)} />}
        empty={<Nothing picture title={words.none} />}
        rows={list.map((one) => ({
          key: one.id,
          title: one.title,
          note: answerLine(one) || words.sentOn(when(one.createdAt)),
          onPress: () => setChosen(one),
          right: (
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text size="strong">{rupees(one.amount)}</Text>
              <Pill title={words.state[one.status]} tone={tones[one.status]} />
            </View>
          ),
        }))}
      />
      <Sheet title={chosen?.title ?? ''} open={!!chosen} close={() => setChosen(undefined)}>
        {chosen && (
          <Actions
            one={chosen}
            tell={() => openWhatsApp(words.message(project.customer, project.name, chosen.title, rupees(chosen.amount), company.name), phone)}
            changed={(toast) => {
              setChosen(undefined);
              showToast(toast);
              load();
            }}
          />
        )}
      </Sheet>
    </>
  );
}

function Actions({ one, tell, changed }: { one: Extra; tell: () => void; changed: (toast: string) => void }) {
  const [agreed, setAgreed] = useState(false);
  const [note, setNote] = useState('');
  const saving = useSave();
  const answer = (status: 'approved' | 'withdrawn') => saving.run(() => answerExtra(one.id, status, note.trim()), () => changed(words[status]));
  return (
    <View style={{ gap: space.m, paddingVertical: space.m }}>
      <Text>{[rupees(one.amount), one.description].filter(Boolean).join('\n')}</Text>
      {answerLine(one) !== '' && <Text color={colors.muted}>{answerLine(one)}</Text>}
      {one.note && <Text color={colors.muted}>{one.note}</Text>}
      {saving.problem !== '' && (
        <Text color={colors.red} accessibilityLiveRegion="polite">
          {saving.problem}
        </Text>
      )}
      {one.status === 'sent' && !agreed && (
        <>
          <Button title={words.tell} kind="whatsapp" icon={WhatsappLogoIcon} onPress={tell} />
          <Button title={words.agreed} kind="outline" disabled={saving.busy} onPress={() => setAgreed(true)} />
          <Button title={words.takeBack} kind="danger" busy={saving.busy} onPress={() => answer('withdrawn')} />
        </>
      )}
      {one.status === 'sent' && agreed && (
        <>
          <Field label={words.how} placeholder={words.howExample} value={note} onChangeText={setNote} maxLength={500} hint={words.proof} />
          <Button title={words.yes} busy={saving.busy} onPress={() => answer('approved')} />
          <Button title={text.back} kind="link" disabled={saving.busy} onPress={() => setAgreed(false)} />
        </>
      )}
    </View>
  );
}
