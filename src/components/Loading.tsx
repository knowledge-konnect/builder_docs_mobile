import { useEffect, useState } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { IconBadge } from '@/components/IconBadge';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { WifiSlashIcon } from '@/icons';
import { isStill } from '@/motion';
import { colors, radius, space } from '@/theme';

// Grey shapes of a page while it loads, or a way to try again
export function Loading({ failed, retry }: { failed: boolean; retry: () => void }) {
  if (!failed) return <Shapes />;
  return (
    <SafeAreaView edges={['top']} style={styles.page}>
      <TopBar title="BuilderDocs" tab />
      <View style={[styles.body, styles.failed]}>
        <IconBadge icon={WifiSlashIcon} />
        <Text style={{ textAlign: 'center' }}>{text.loadFailed}</Text>
        <Button title={text.tryAgain} onPress={retry} />
      </View>
    </SafeAreaView>
  );
}

const shine = `linear-gradient(90deg, ${colors.white}00 0%, ${colors.white}B3 50%, ${colors.white}00 100%)`;

function Shapes() {
  const [shown] = useState(() => new Animated.Value(0));
  // Not at once, because a quick answer needs no shapes
  useEffect(() => Animated.timing(shown, { toValue: 1, duration: 300, delay: 200, useNativeDriver: true }).start(), [shown]);
  const { width } = useWindowDimensions();
  const [moved] = useState(() => new Animated.Value(-1));
  useEffect(() => {
    if (isStill()) return;
    const loop = Animated.loop(Animated.timing(moved, { toValue: 1, duration: 1300, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [moved]);
  return (
    <SafeAreaView edges={['top']} accessible accessibilityLabel={text.loading} style={styles.page}>
      <View style={{ height: 68 }} />
      <View style={styles.body}>
      <Animated.View style={{ gap: space.m, padding: space.l, opacity: shown }}>
        <View style={[styles.shape, { height: 150, borderRadius: radius.l, marginBottom: space.s }]} />
        {[0, 1, 2, 3].map((row) => (
          <View key={row} style={[styles.shape, { height: 56, borderRadius: radius.m }]} />
        ))}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundImage: shine, transform: [{ translateX: Animated.multiply(moved, width) }] }]} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.navy }, // a navy top, like every screen
  body: { flex: 1, overflow: 'hidden', backgroundColor: colors.page },
  failed: { alignItems: 'center', justifyContent: 'center', gap: space.m, padding: space.l },
  shape: { borderRadius: radius.s, backgroundColor: colors.line },
});
