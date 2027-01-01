import { Profile } from '@/components/Profile';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';

export default function Account() {
  return (
    <Screen header={<TopBar title={text.account.title} />}>
      <Profile />
    </Screen>
  );
}
