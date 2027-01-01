import { Redirect, Tabs } from 'expo-router';
import { isStaff, me } from '@/api/account';
import { TabBar } from '@/components/TabBar';

// The owner's part. Staff are sent to their own.
export default function OwnerTabs() {
  if (!me() || isStaff()) return <Redirect href="/" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={() => <TabBar />}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="projects" />
      <Tabs.Screen name="money" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
