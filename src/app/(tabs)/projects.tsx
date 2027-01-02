import { router } from 'expo-router';
import { View } from 'react-native';
import { countWork, getProjects, type Project } from '@/api/projects';
import { useFind } from '@/components/Find';
import { Button } from '@/components/Button';
import { Loading } from '@/components/Loading';
import { Nothing } from '@/components/Nothing';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { WorkCard } from '@/components/WorkCard';
import { text } from '@/en';
import { rupees } from '@/format';
import { colors } from '@/theme';
import { useLoad } from '@/useLoad';

const statuses = ['in_progress', 'planned', 'on_hold', 'completed'] as const;
const filters = statuses.map((status) => ({ title: text.projectStatus[status], is: (one: Project) => one.status === status }));

export default function Projects() {
  const { data: projects, failed, load, pull } = useLoad(getProjects, 'projects');
  const find = useFind(projects ?? [], { words: (one) => `${one.name} ${one.customer} ${one.place}`, hint: text.projects.find, filters });
  if (!projects || failed) return <Loading failed={failed} retry={load} tab title={text.projects.title} look="cards" />;
  return (
    <Screen inTabs pull={pull} header={<TopBar tab title={text.projects.title} note={countWork(projects)} />}>
      {projects.length === 0 && <Nothing picture title={text.work.none} />}
      {projects.length === 0 && <Button title={text.projects.add} onPress={() => router.push('/new-project')} />}
      {find.bar}
      {find.on && find.found.length === 0 && find.empty}
      {find.found.map((project) => (
        <WorkCard key={project.id} work={project} note={[project.customer, project.place].filter(Boolean).join(', ')} stage={text.projectStatus[project.status]} onPress={() => router.push(`/project/${project.id}`)}>
          <View style={{ flexDirection: 'row' }}>
            <Text color={colors.muted} style={{ flex: 1 }}>
              {text.projects.toCollect}
            </Text>
            <Text size="strong">{rupees(project.toCollect)}</Text>
          </View>
        </WorkCard>
      ))}
      <Button title={text.projects.cancelled} kind="link" onPress={() => router.push('/cancelled')} />
    </Screen>
  );
}
