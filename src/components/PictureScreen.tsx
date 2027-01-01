import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, gradients, space } from '@/theme';

type Props = PropsWithChildren<{ picture: ReactNode; footer: ReactNode }>;

// The picture takes the free space, so it shrinks when the keyboard opens.
export function PictureScreen({ picture, footer, children }: Props) {
  const short = useWindowDimensions().height < 660;
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.page}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fill}>
        <SafeAreaView edges={['top']} style={styles.panel}>
          <View style={{ flexGrow: 1, flexBasis: short ? 90 : 190 }}>
            <View style={StyleSheet.absoluteFill}>{picture}</View>
          </View>
        </SafeAreaView>
        <View style={styles.content}>{children}</View>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={styles.footer}>
        {footer}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.card },
  fill: { flexGrow: 1 },
  panel: { flexGrow: 1, flexShrink: 0, paddingTop: space.l, paddingBottom: 24, backgroundColor: colors.navy, backgroundImage: gradients.navy },
  content: { marginTop: -24, padding: space.l, paddingTop: 24, gap: space.l, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.card },
  footer: { backgroundColor: colors.card, paddingHorizontal: space.l, paddingTop: space.s, paddingBottom: space.m },
});
