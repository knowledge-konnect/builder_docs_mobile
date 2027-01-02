import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { forgetWaiting, getPhotos, onPhotosSent, sendAgain, waitingPhotos, type Photo, sharePhoto } from '@/api/photos';
import { getFlats } from '@/api/flats';
import { getPlan, type Plan } from '@/api/plan';
import { getListed, getProject, type Project, setStatus } from '@/api/projects';
import { Budget } from '@/components/Budget';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { List } from '@/components/List';
import { Loading } from '@/components/Loading';
import { Menu, type MenuItem } from '@/components/Menu';
import { NextSteps } from '@/components/NextSteps';
import { Nothing } from '@/components/Nothing';
import { PaymentPlan } from '@/components/PaymentPlan';
import { PhotoRow } from '@/components/PhotoRow';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { StageList } from '@/components/StageList';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { rupees } from '@/format';
import { CameraIcon, ClockCounterClockwiseIcon, EyeIcon, FolderOpenIcon, HandshakeIcon, KeyIcon, ListIcon, PackageIcon, PauseIcon, PencilSimpleIcon, PlayIcon, PlusCircleIcon, ProhibitIcon, UserIcon, WhatsappLogoIcon, TrendUpIcon } from '@/icons';
import { box, colors, radius, space } from '@/theme';
import { showToast } from '@/toast';
import { useSave } from '@/useSave';
import { useLoad } from '@/useLoad';

const words = text.projectPage;
type Page = [Project, Photo[], Plan, flats?: number];
const noPlan: Plan = { stages: [], nextSteps: [] };

async function getPage(id: string): Promise<Page> {
  const [project, photos, plan] = await Promise.all([getProject(id), getPhotos(id), getPlan(id).catch(() => noPlan)]);
  return [project, photos, plan, project.model === 'property_development' ? (await getFlats(id)).length : undefined];
}
const getFirst = (id: string): Page | undefined => {
  const listed = getListed(id);
  return listed && [listed, [], noPlan];
};

export default function ProjectPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, partial, failed, load, pull } = useLoad(useCallback(() => getPage(id), [id]), `project ${id}`, false, () => getFirst(id));
  useEffect(() => onPhotosSent(() => void load()), [load]);
  const sharing = useSave();
  const changing = useSave();
  const [sharedId, setSharedId] = useState('');
  const [allPhotos, setAllPhotos] = useState(false);
  if (!data || failed) return <Loading failed={failed} retry={load} />;
  const [project, sent, plan, flats] = data;
  const photos = [...waitingPhotos(id), ...sent]; // also without internet
  const share = (photo: Photo) => {
    setSharedId(photo.id);
    sharing.run(
      () => sharePhoto(photo.id, !photo.shared),
      () => {
        sharing.stop();
        showToast(photo.shared ? text.hidden : text.shown);
        load();
      },
    );
  };
  const retry = (photo: string) =>
    sendAgain(photo).then(
      () => (showToast(text.photo.sent(1)), load()),
      () => showToast(text.photo.failed, true),
    );
  const name = encodeURIComponent(project.name);
  const edit = () => router.push(`/new-project?edit=${id}`);
  const change = (status: 'in_progress' | 'on_hold') =>
    changing.run(
      () => setStatus(id, status),
      () => {
        changing.stop();
        showToast(text.saved);
        load();
      },
    );
  // The same steps as on the website. A project is finished from What to do next.
  const items: MenuItem[] = [{ title: text.projectForm.edit, icon: PencilSimpleIcon, onPress: edit }];
  if (project.status === 'planned' || project.status === 'on_hold') items.push({ title: project.status === 'planned' ? words.start : words.again, icon: PlayIcon, onPress: () => change('in_progress') });
  if (project.status === 'planned' || project.status === 'in_progress') items.push({ title: words.hold, icon: PauseIcon, onPress: () => change('on_hold') });
  if (project.status !== 'completed') {
    items.push({
      title: words.cancel,
      icon: ProhibitIcon,
      ask: {
        title: words.cancelTitle(project.name),
        note: words.cancelNote,
        button: words.cancel,
        run: () => setStatus(id, 'cancelled'),
        done: () => {
          showToast(words.cancelled);
          router.back();
        },
      },
    });
  }
  const sells = project.model === 'property_development'; // flats, each with its own buyer
  const over = project.status === 'cancelled'; // only to look at
  // What has to come before any money
  const first = over || project.status === 'completed' ? undefined : !sells && !project.customerId ? { title: words.needCustomer, note: words.needCustomerNote, icon: UserIcon, onPress: edit } : flats === 0 ? { title: words.needFlats, note: words.needFlatsNote, icon: KeyIcon, onPress: () => router.push(`/new-flat?project=${id}`) } : undefined;
  return (
    <Screen
      pull={pull}
      header={<TopBar title={project.name} note={[project.status === 'on_hold' && text.projectStatus.on_hold, project.customer, project.place].filter(Boolean).join(', ')} right={over ? undefined : <Menu items={items} />} />}
      footer={over ? undefined :
        <View style={styles.row}>
          <View style={styles.camera}>
            <IconButton icon={CameraIcon} label={words.addPhoto} onPress={() => router.push(`/photo?project=${id}`)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title={words.expense} label={words.addExpense} kind="outline" onPress={() => router.push(`/add-expense?project=${id}`)} />
          </View>
          {(project.customerId !== '' || sells) && (
            <View style={{ flex: 1 }}>
              <Button title={words.payment} label={words.addPayment} onPress={() => router.push(`/payment?from=${id}`)} />
            </View>
          )}
        </View>
      }
    >
      {changing.problem !== '' && (
        <Text color={colors.red} accessibilityLiveRegion="polite">
          {changing.problem}
        </Text>
      )}
      {over && <Text color={colors.red}>{words.isCancelled}</Text>}
      {first && <List rows={[{ key: 'first', ...first, noteColor: colors.primaryText }]} />}
      <View style={styles.money}>
        <View>
          <Text size="small" color={colors.muted}>
            {words.toCollect}
          </Text>
          <Text size="hero" numberOfLines={1} adjustsFontSizeToFit>
            {rupees(project.toCollect)}
          </Text>
        </View>
        <View style={styles.parts}>
          {project.contract > 0 && <Money title={words.contract} amount={project.contract} />}
          <Money title={words.received} amount={project.received} color={colors.green} />
          <Money title={words.spent} amount={project.spent} />
        </View>
      </View>
      {!!project.budget && (
        <View style={[box, { padding: 16 }]}>
          <Budget budget={project.budget} spent={project.spent} />
        </View>
      )}

      {!over && plan.nextSteps.length > 0 && <NextSteps steps={plan.nextSteps} projectId={id} reload={load} />}

      {(sells || project.model === 'material_supply') && (
        <List
          rows={[
            ...(sells ? [{ key: 'flats', title: text.flats.title, note: text.flats.note, icon: KeyIcon, onPress: () => router.push(`/flats?project=${id}&name=${name}`) }] : []),
            ...(project.model === 'material_supply' ? [{ key: 'orders', title: text.orders.title, note: text.orders.note, icon: PackageIcon, onPress: () => router.push(`/orders?project=${id}&name=${name}`) }] : []),
          ]}
        />
      )}

      <Section title={words.stages} link={over ? undefined : text.stage.add} onLink={() => router.push(`/new-stage?project=${id}`)}>
        <View style={[styles.row, { paddingBottom: space.m }]}>
          <View style={{ flex: 1 }}>
            <ProgressBar percent={project.percent} />
          </View>
          <Text size="small">{text.percentDone(project.percent)}</Text>
        </View>
        {project.stages.length > 0 && <StageList stages={project.stages} onPress={over ? undefined : (stage) => router.push(`/new-stage?project=${id}&edit=${stage}`)} />}
      </Section>

      <Section title={words.photos} link={over ? undefined : words.addPhoto} onLink={() => router.push(`/photo?project=${id}`)}>
        <View style={{ gap: space.m }}>
          {photos.length === 0 && !partial && <Nothing title={words.noPhotos} />}
          {sharing.problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite">
              {sharing.problem}
            </Text>
          )}
          {(allPhotos ? photos : photos.slice(0, 3)).map((photo) => (
            <PhotoRow key={photo.id} photo={photo} title={photo.note || photo.stage} busy={sharing.busy && sharedId === photo.id} {...(photo.state === 'failed' ? { onRetry: () => retry(photo.id), onDelete: () => (forgetWaiting(photo.id), load()) } : { onShare: () => share(photo) })} />
          ))}
          {!allPhotos && photos.length > 3 && <Button title={words.allPhotos(photos.length)} kind="link" onPress={() => setAllPhotos(true)} />}
        </View>
      </Section>

      {!over && plan.stages.length > 0 && <PaymentPlan payments={plan.stages} projectId={id} />}

      <Section title={words.other}>
        <List
          rows={[
            { key: 'profit', title: text.report.list.projects.title, note: text.report.list.projects.note, icon: TrendUpIcon, onPress: () => router.push(`/report?id=projects&project=${id}`) },
            { key: 'history', title: words.history, note: words.historyNote, icon: ClockCounterClockwiseIcon, onPress: () => router.push(`/history?project=${id}&name=${name}`) },
            { key: 'documents', title: text.documents.title, note: words.documentsNote, icon: FolderOpenIcon, onPress: () => router.push(`/documents?project=${id}&name=${name}`) },
            ...(project.customerId && !over ? [{ key: 'extra', title: text.extra.title, note: words.extraNote, icon: PlusCircleIcon, onPress: () => router.push(`/extra?project=${id}`) }] : []),
            ...(project.customerId && !over ? [{ key: 'weekly', title: text.weekly.title, note: words.weeklyNote, icon: WhatsappLogoIcon, onPress: () => router.push(`/weekly?project=${id}`) }] : []),
            { key: 'investors', title: text.investors.title, note: text.investors.note, icon: HandshakeIcon, onPress: () => router.push(`/project-investors?project=${id}&name=${name}`) },
            { key: 'access', title: text.access.title, note: text.access.note, icon: EyeIcon, onPress: () => router.push(`/access?project=${id}`) },
            ...(over ? [] : [{ key: 'details', title: words.details, note: words.detailsNote, icon: ListIcon, onPress: edit }]),
          ]}
        />
      </Section>
    </Screen>
  );
}

function Money({ title, amount, color }: { title: string; amount: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
      <Text size="small" color={colors.muted} style={{ flex: 1 }}>
        {title}
      </Text>
      <Text size="strong" color={color}>
        {rupees(amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  money: { ...box, gap: 16, padding: 18 },
  camera: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, backgroundColor: colors.card },
  parts: { gap: 6, paddingTop: 14, borderTopWidth: 1, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
});
