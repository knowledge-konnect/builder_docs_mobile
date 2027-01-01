import { LogOut } from '@/components/LogOut';
import { Profile } from '@/components/Profile';
import { Screen } from '@/components/Screen';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';

export default function Me() {
  return (
    <Screen inTabs header={<TopBar tab title={text.account.title} />}>
      <Profile />
      <LogOut />
    </Screen>
  );
}
