import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { cancelExpense, cancelPaid, getExpense, getPaid, markPaid, type Paid } from '@/api/expenses';
import { addBillPhoto, type BillFile, deleteDocument, getBillFiles } from '@/api/documents';
import { gstOf } from '@/billGst';
import { BillPhotos } from '@/components/BillPhotos';
import { Button } from '@/components/Button';
import { Facts } from '@/components/Facts';
import { Field } from '@/components/Field';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Menu } from '@/components/Menu';
import { PhotoView } from '@/components/PhotoView';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { dayWithYear, rupees } from '@/format';
import { FileTextIcon, PencilSimpleIcon, ProhibitIcon } from '@/icons';
import { colors, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.expense;

async function getPage(id: string, project: string) {
  const expense = await getExpense(id, project);
  const [payments, files] = await Promise.all([expense.form.bill ? getPaid(id) : [], getBillFiles(expense.form.projectId, id).catch(() => undefined)]);
  return { expense, payments, files };
}

// One expense of a project, with edit and cancel. project is the project's id.
export default function ExpensePage() {
  const { id, project = '' } = useLocalSearchParams<{ id: string; project?: string }>();
  const { data, failed, load, pull } = useLoad(useCallback(() => getPage(id, project), [id, project]));
  const paying = useSave();
  const [chosen, setChosen] = useState<Paid>();
  if (!data || failed) return <Loading failed={failed} retry={load} title={words.page} />;
  const { expense, payments, files } = data;
  const { form, supplier, left, cancelled } = expense;
  const facts = (
    [
      [words.type, form.type],
      [text.project, expense.project],
      [words.paidTo, supplier],
      [text.date, dayWithYear(form.date)],
      [words.number, form.number],
      [words.gst, gstOf(form) > 0 ? `${rupees(gstOf(form))}${form.claim ? `, ${words.claimed}` : ''}` : ''],
      [text.note, form.note],
      [text.invoice.due, form.bill && form.dueOn && left > 0 ? dayWithYear(form.dueOn) : ''],
      [words.left, left > 0 && !cancelled ? rupees(left) : ''],
    ] as [string, string][]
  ).filter(([, value]) => value);
  const menu = (
    <Menu
      items={[
        { title: words.edit, icon: PencilSimpleIcon, onPress: () => router.push(`/add-expense?edit=${id}&project=${form.projectId}`) },
        {
          title: words.cancel,
          icon: ProhibitIcon,
          ask: {
            title: words.cancel,
            note: words.cancelNote,
            button: words.cancel,
            reason: true,
            run: (reason) => cancelExpense(id, reason),
            done: () => {
              showToast(words.cancelled);
              router.back();
            },
          },
        },
      ]}
    />
  );
  const paid = () => {
    paying.stop();
    showToast(text.saved);
    load();
  };
  return (
    <Screen
      pull={pull}
      header={<TopBar title={words.page} right={cancelled ? undefined : menu} />}
      footer={!cancelled && left > 0 && (form.bill ? <Button title={words.pay} onPress={() => router.push(`/pay-supplier?bill=${id}`)} /> : <SaveFooter saving={paying} title={words.markPaid} onPress={() => paying.run(() => markPaid(id), paid)} />)}
    >
      <View style={styles.top}>
        <Text size="hero" color={cancelled ? colors.muted : colors.text}>
          {rupees(form.amount ?? 0)}
        </Text>
        <Text color={cancelled || left > 0 ? colors.amber : colors.green}>{cancelled ? text.history.cancelled : left > 0 ? words.notPaid : words.yes}</Text>
      </View>
      <Facts facts={facts} />
      {files ? <BillFiles files={files} expenseId={id} projectId={form.projectId} project={expense.project} locked={cancelled} changed={load} /> : <Text color={colors.muted}>{text.billPhoto.notLoaded}</Text>}
      {payments.length > 0 && (
        <Section title={words.payments}>
          <List
            rows={payments.map((one) => ({
              key: one.id,
              title: dayWithYear(one.date),
              note: [text.paidBy[one.paidBy] ?? text.paidBy.other, one.reference, one.cancelled && text.history.cancelled].filter(Boolean).join(', '),
              right: (
                <Text size="strong" color={one.cancelled ? colors.muted : colors.text} style={one.cancelled && { textDecorationLine: 'line-through' }}>
                  {rupees(one.amount)}
                </Text>
              ),
              onPress: one.cancelled || cancelled ? undefined : () => setChosen(one),
            }))}
          />
        </Section>
      )}
      <Sheet title={chosen ? `${rupees(chosen.amount)}, ${dayWithYear(chosen.date)}` : ''} open={!!chosen} close={() => setChosen(undefined)}>
        {chosen && (
          <CancelPaid
            id={chosen.id}
            done={() => {
              setChosen(undefined);
              showToast(words.paymentCancelled);
              load();
            }}
          />
        )}
      </Sheet>
    </Screen>
  );
}

// The photos of the bill, and a file that was added on the website
function BillFiles({ files, expenseId, projectId, project, locked, changed }: { files: BillFile[]; expenseId: string; projectId: string; project: string; locked: boolean; changed: () => void }) {
  const bill = text.billPhoto;
  const [shown, setShown] = useState<string>();
  const [removing, setRemoving] = useState<string>();
  const adding = useSave();
  const deleting = useSave();
  const pictures = files.filter((one) => one.picture && one.url);
  const papers = files.filter((one) => !one.picture && one.url);
  const open = pictures.find((one) => one.id === shown);
  if (locked && !files.length) return null;
  const add = (uris: string[]) =>
    adding.run(
      async () => {
        for (const uri of uris) await addBillPhoto(projectId, expenseId, uri);
      },
      () => {
        adding.stop();
        showToast(bill.added);
        changed();
      },
      bill.failed,
    );
  return (
    <Section title={bill.title}>
      <BillPhotos pictures={pictures.map(({ id: key, url: uri }) => ({ key, uri }))} project={project} busy={adding.busy} open={setShown} add={locked ? undefined : add} remove={locked ? undefined : setRemoving} />
      {papers.length > 0 && <List rows={papers.map((one) => ({ key: one.id, icon: FileTextIcon, title: one.name, onPress: () => void Linking.openURL(one.url).catch(() => showToast(text.cannotOpen, true)) }))} />}
      <SaveProblem words={adding.problem} />
      <PhotoView photo={open && { id: open.id, uri: open.url, stage: bill.title, project, projectId, note: '', by: '', at: '', state: 'sent' }} close={() => setShown(undefined)} />
      <Sheet title={bill.removeTitle} open={!!removing} close={() => setRemoving(undefined)}>
        {removing && (
          <View style={{ gap: space.l, paddingVertical: space.m }}>
            <Text color={colors.muted}>{bill.removeNote}</Text>
            <SaveProblem words={deleting.problem} />
            <Button
              title={bill.remove}
              kind="danger"
              busy={deleting.busy}
              onPress={() =>
                deleting.run(
                  () => deleteDocument(removing),
                  () => {
                    deleting.stop();
                    setRemoving(undefined);
                    showToast(bill.removed);
                    changed();
                  },
                )
              }
            />
          </View>
        )}
      </Sheet>
    </Section>
  );
}

const SaveProblem = ({ words: problem }: { words: string }) =>
  problem ? (
    <Text color={colors.red} accessibilityLiveRegion="polite">
      {problem}
    </Text>
  ) : null;

// A payment to the supplier that was wrong
function CancelPaid({ id, done }: { id: string; done: () => void }) {
  const [reason, setReason] = useState('');
  const saving = useSave();
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Text color={colors.muted}>{words.cancelPaymentNote}</Text>
      <Field label={text.reason} placeholder={text.reasonExample} value={reason} onChangeText={setReason} maxLength={200} />
      <SaveProblem words={saving.problem} />
      <Button title={words.cancelPayment} kind="danger" disabled={!reason.trim()} busy={saving.busy} onPress={() => saving.run(() => cancelPaid(id, reason.trim()), done)} />
    </View>
  );
}

const styles = StyleSheet.create({ top: { alignItems: 'center', paddingVertical: space.s } });
