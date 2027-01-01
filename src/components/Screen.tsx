import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '@/theme';

export type Pull = { refreshing: boolean; onRefresh: () => void };

// A navy top, then the page. footer stays at the bottom, above the keyboard. pull comes from useLoad.
export function Screen({ children, header, footer, pull, inTabs = false }: PropsWithChildren<{ header: ReactNode; footer?: ReactNode; pull?: Pull; inTabs?: boolean }>) {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.navy }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.page }}>
        {header}
        <ScrollView refreshControl={pull && <RefreshControl {...pull} colors={[colors.primary]} tintColor={colors.primary} />} keyboardShouldPersistTaps="handled">
          <View style={{ padding: space.l, gap: space.l }}>{children}</View>
        </ScrollView>
        {footer && (
          <SafeAreaView edges={inTabs ? [] : ['bottom']} style={{ borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
            <View style={{ paddingHorizontal: space.l, paddingVertical: space.m }}>{footer}</View>
          </SafeAreaView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
