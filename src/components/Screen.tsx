import type { PropsWithChildren, ReactElement, ReactNode } from 'react';
import { FlatList, KeyboardAvoidingView, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Dots } from '@/components/Dots';
import { ListRow, type Row } from '@/components/List';
import { Updating } from '@/components/Updating';
import { colors, space } from '@/theme';

export type Pull = { refreshing: boolean; onRefresh: () => void; updating: boolean };
type Frame = { header: ReactNode; footer?: ReactNode; pull?: Pull; inTabs?: boolean };

const puller = (pull?: Pull) => pull && <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} colors={[colors.primary]} tintColor={colors.primary} />;

function Frame({ children, header, footer, pull, inTabs = false }: PropsWithChildren<Frame>) {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.navy }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.page }}>
        {header}
        {pull?.updating && <Updating />}
        {children}
        {footer && (
          <SafeAreaView edges={inTabs ? [] : ['bottom']} style={{ borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.card }}>
            <View style={{ paddingHorizontal: space.l, paddingVertical: space.m }}>{footer}</View>
          </SafeAreaView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// A navy top, then the page. footer stays at the bottom, above the keyboard. pull comes from useLoad.
export function Screen({ children, ...frame }: PropsWithChildren<Frame>) {
  return (
    <Frame {...frame}>
      <ScrollView refreshControl={puller(frame.pull)} keyboardShouldPersistTaps="handled">
        <View style={{ padding: space.l, gap: space.xl, paddingBottom: frame.inTabs ? 52 : space.l }}>{children}</View>
      </ScrollView>
    </Frame>
  );
}

// The same for a list that can become long: only the rows on the screen are drawn.
// children are above the rows, and empty shows when there are none.
export function ListScreen({ children, rows, empty, more, onEnd, ...frame }: PropsWithChildren<Frame & { rows: Row[]; empty: ReactElement; more?: boolean; onEnd?: () => void }>) {
  return (
    <Frame {...frame}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={({ item, index }) => <ListRow row={item} first={index === 0 || (!item.heading && !!rows[index - 1].heading)} last={index === rows.length - 1 || !!rows[index + 1].heading} />}
        ListHeaderComponent={children ? <View style={{ gap: space.l, paddingBottom: space.l }}>{children}</View> : undefined}
        ListEmptyComponent={more ? undefined : empty}
        ListFooterComponent={more ? <View style={{ alignItems: 'center', padding: space.l }}><Dots color={colors.primary} /></View> : undefined}
        onEndReached={onEnd}
        onEndReachedThreshold={0.6}
        initialNumToRender={12}
        refreshControl={puller(frame.pull)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.l }}
      />
    </Frame>
  );
}
