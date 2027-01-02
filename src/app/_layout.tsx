import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { isStaff, me } from '@/api/account';
import { onLoggedOut } from '@/api/client';
import { sendWaiting } from '@/api/photos';
import { Broken } from '@/components/Broken';
import { Toast } from '@/components/Toast';
import { Waiting } from '@/components/Waiting';
import { text } from '@/en';
import { openApp } from '@/openApp';
import { watchForProblems } from '@/problems';
import { loadSaved } from '@/saved';
import { colors, maxWidth } from '@/theme';
import { showToast } from '@/toast';

// Pages with amounts, or for the owner only. Staff cannot open them, also not with a link.
const ownerPages = ['access', 'ask', 'booking/[id]', 'bookings', 'cancelled', 'customers', 'documents', 'add-expense', 'expense/[id]', 'extra', 'flats', 'hidden', 'history', 'investor/[id]', 'investor-money', 'investors', 'invite', 'invoice/[id]', 'invoices', 'new-booking', 'new-delivery', 'new-extra', 'new-flat', 'new-invoice', 'new-stage', 'new-office', 'new-order', 'new-person', 'new-project', 'new-quotation', 'office', 'office-expense/[id]', 'order/[id]', 'orders', 'pay-supplier', 'payment', 'person/[id]', 'project/[id]', 'project-investors', 'quotation/[id]', 'quotations', 'receipt/[id]', 'report', 'reports', 'settings', 'statement', 'suppliers', 'team', 'weekly'];

SplashScreen.preventAutoHideAsync().catch(() => {});
watchForProblems();
export { Broken as ErrorBoundary };

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold, Manrope_800ExtraBold });
  const [savedReady, setSavedReady] = useState(false);
  usePathname(); // checks who is logged in again on each page
  const ready = (loaded || !!error) && savedReady;

  useEffect(() => {
    loadSaved().finally(() => setSavedReady(true));
  }, []);

  useEffect(
    () =>
      onLoggedOut(() => {
        openApp('/login');
        showToast(text.login.again, true);
      }),
    [],
  );

  // Photos taken without internet go when it is back
  useEffect(() => {
    if (!savedReady) return;
    const go = () => void sendWaiting().then((many) => many > 0 && showToast(text.photo.sent(many)));
    const first = setTimeout(go, 4000);
    const often = setInterval(() => AppState.currentState !== 'background' && go(), 60_000);
    const back = AppState.addEventListener('change', (state) => state === 'active' && go());
    return () => {
      clearTimeout(first);
      clearInterval(often);
      back.remove();
    };
  }, [savedReady]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: colors.page }}>
      <StatusBar style="light" />
      <View style={{ flex: 1, width: '100%', maxWidth }}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={!!me() && !isStaff()}>
            {ownerPages.map((name) => (
              <Stack.Screen key={name} name={name} />
            ))}
          </Stack.Protected>
        </Stack>
        <Toast />
        <Waiting />
      </View>
    </View>
  );
}
