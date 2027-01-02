import { type PropsWithChildren, type ReactNode, useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandName } from '@/components/BrandName';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { colors, fonts, gradients, space } from '@/theme';

type Props = PropsWithChildren<{ picture: ReactNode; footer: ReactNode }>;

// The name and a picture above a form, for the pages before the app opens.
// The picture takes the free space, so it shrinks when the keyboard opens.
export function PictureScreen({ picture, footer, children }: Props) {
  const short = useWindowDimensions().height < 660;
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const listeners = [Keyboard.addListener('keyboardDidShow', () => setTyping(true)), Keyboard.addListener('keyboardDidHide', () => setTyping(false))];
    return () => listeners.forEach((one) => one.remove());
  }, []);
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.page}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fill}>
        <SafeAreaView edges={['top']} style={styles.panel}>
          <View style={styles.name}>
            <BrandName size="hero" />
            {!short && !typing && (
              <Text color="#F3E6CC" style={{ textAlign: 'center', fontFamily: fonts.semibold }}>
                {text.login.line}
              </Text>
            )}
          </View>
          <View style={{ flexGrow: 1, flexBasis: typing ? 0 : short ? 110 : 180 }}>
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
  panel: { flexGrow: 1, flexShrink: 0, gap: space.m, paddingTop: space.l, paddingBottom: 24, overflow: 'hidden', backgroundColor: colors.navy, backgroundImage: gradients.navy },
  name: { alignItems: 'center', gap: space.xs, paddingHorizontal: space.l },
  content: { marginTop: -24, padding: space.l, paddingTop: 24, gap: space.l, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.card },
  footer: { backgroundColor: colors.card, paddingHorizontal: space.l, paddingTop: space.s, paddingBottom: space.m },
});
