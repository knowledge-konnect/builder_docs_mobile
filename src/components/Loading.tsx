import { useEffect, useState } from 'react';
import { Animated, type DimensionValue, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Problem } from '@/api/client';
import { Button } from '@/components/Button';
import { IconBadge } from '@/components/IconBadge';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { WarningCircleIcon, WifiSlashIcon } from '@/icons';
import { isStill } from '@/motion';
import { box, colors, gradients, radius, space } from '@/theme';

type Look = 'home' | 'list' | 'cards' | 'page';
type Props = { failed: Problem | boolean; retry: () => void; title?: string; tab?: boolean; look?: Look };

// The shapes of the page while it loads, in the places where the words will be, or a way to try again.
// title is the page's own, so the top does not change when the page opens.
export function Loading({ failed, retry, title = '', tab = false, look = 'page' }: Props) {
  return (
    <SafeAreaView edges={['top']} style={styles.page}>
      {look === 'home' && !failed ? <HomeTop /> : <TopBar title={title || (failed ? 'BuilderDocs' : '')} tab={tab} />}
      {failed ? (
        <View style={[styles.body, styles.failed]}>
          <IconBadge icon={failed === 'offline' ? WifiSlashIcon : WarningCircleIcon} size={72} />
          <Text style={{ textAlign: 'center' }}>{`${text.loadFailed} ${text.problem[failed === true ? 'other' : failed]}`}</Text>
          <Button title={text.tryAgain} onPress={retry} />
        </View>
      ) : (
        <Shapes look={look} />
      )}
    </SafeAreaView>
  );
}

const shine = `linear-gradient(90deg, ${colors.white}00 0%, ${colors.white}B3 50%, ${colors.white}00 100%)`;

function Shapes({ look }: { look: Look }) {
  const [shown] = useState(() => new Animated.Value(0));
  // Not at once, because a quick answer needs no shapes
  useEffect(() => Animated.timing(shown, { toValue: 1, duration: 250, delay: 150, useNativeDriver: true }).start(), [shown]);
  const { width } = useWindowDimensions();
  const [moved] = useState(() => new Animated.Value(-1));
  useEffect(() => {
    if (isStill()) return;
    const loop = Animated.loop(Animated.timing(moved, { toValue: 1, duration: 1300, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [moved]);
  return (
    <View accessible accessibilityLabel={text.loading} style={styles.body}>
      <Animated.View style={{ gap: space.l, padding: space.l, opacity: shown }}>
        {(look === 'home' || look === 'page') && <Bar width="45%" height={18} />}
        {look === 'page' && <Card />}
        {look === 'cards' ? [0, 1, 2, 3].map((one) => <Card key={one} />) : <Rows many={look === 'list' ? 8 : 4} />}
        {look === 'home' && (
          <View style={styles.row}>
            <View style={[styles.shape, styles.photo]} />
            <View style={[styles.shape, styles.photo]} />
          </View>
        )}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundImage: shine, transform: [{ translateX: Animated.multiply(moved, width) }] }]} />
    </View>
  );
}

const Bar = ({ width, height = 12 }: { width: DimensionValue; height?: number }) => <View style={[styles.shape, { width, height }]} />;

function Rows({ many }: { many: number }) {
  return (
    <View style={[box, { overflow: 'hidden' }]}>
      {Array.from({ length: many }, (_, i) => (
        <View key={i} style={[styles.row, styles.line, i === 0 && { borderTopWidth: 0 }]}>
          <View style={[styles.shape, { width: 44, height: 44, borderRadius: radius.m }]} />
          <View style={{ flex: 1, gap: space.s }}>
            <Bar width={i % 2 ? '55%' : '70%'} />
            <Bar width={i % 2 ? '40%' : '30%'} height={10} />
          </View>
          <Bar width={56} />
        </View>
      ))}
    </View>
  );
}

function Card() {
  return (
    <View style={[box, { gap: space.m, padding: 16 }]}>
      <Bar width="60%" height={16} />
      <Bar width="40%" height={10} />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Bar width="50%" />
        </View>
        <Bar width={72} />
      </View>
      <Bar width="100%" height={8} />
    </View>
  );
}

// Home has its company and totals in the navy part
function HomeTop() {
  const quiet = { backgroundColor: `${colors.white}1F` };
  return (
    <View style={styles.top}>
      <View style={styles.row}>
        <View style={[quiet, { width: 44, height: 44, borderRadius: radius.m }]} />
        <View style={[styles.shape, quiet, { width: '50%', height: 16 }]} />
      </View>
      <View style={styles.row}>
        <View style={[quiet, styles.total]} />
        <View style={[quiet, styles.total]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.navy }, // a navy top, like every screen
  body: { flex: 1, overflow: 'hidden', backgroundColor: colors.page },
  failed: { alignItems: 'center', justifyContent: 'center', gap: space.m, padding: space.l },
  shape: { borderRadius: radius.s, backgroundColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  line: { minHeight: 64, paddingHorizontal: 16, borderTopWidth: 1, borderColor: colors.line },
  photo: { flex: 1, height: 130, borderRadius: radius.l },
  top: { gap: space.l, padding: space.l, paddingTop: space.m, backgroundImage: gradients.home, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  total: { flex: 1, height: 96, borderRadius: radius.l },
});
