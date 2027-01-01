import { Redirect, Tabs } from 'expo-router';
import { me } from '@/api/account';
import { Tab, TabRow } from '@/components/Tab';
import { text } from '@/en';
import { BuildingsIcon, CameraIcon, UserIcon } from '@/icons';

// The staff's part: their projects and photos, no amounts
export default function StaffTabs() {
  if (!me()) return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={() => (
        <TabRow>
          <Tab href="/work" title={text.tabs.work} icon={BuildingsIcon} />
          <Tab href="/updates" title={text.tabs.updates} icon={CameraIcon} />
          <Tab href="/me" title={text.account.title} icon={UserIcon} />
        </TabRow>
      )}
    >
      <Tabs.Screen name="work" />
      <Tabs.Screen name="updates" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
