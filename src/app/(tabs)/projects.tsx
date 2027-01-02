import { router } from 'expo-router';
import { View } from 'react-native';
import { countWork, getProjects } from '@/api/projects';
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

export default function Projects() {
  const { data: projects, failed, load, pull } = useLoad(getProjects, 'projects');
  if (!projects || failed) return <Loading failed={failed} retry={load} tab title={text.projects.title} look="cards" />;
  return (
    <Screen inTabs pull={pull} header={<TopBar tab title={text.projects.title} note={countWork(projects)} />}>
      {projects.length === 0 && <Nothing picture title={text.work.none} />}
      {projects.length === 0 && <Button title={text.projects.add} onPress={() => router.push('/new-project')} />}
      {projects.map((project) => (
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
