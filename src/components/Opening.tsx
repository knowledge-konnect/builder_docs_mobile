import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { BrandName } from '@/components/BrandName';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { colors, space } from '@/theme';

const size = 140; // the same as imageWidth in app.json, so the logo does not jump

// Takes over from the splash screen: the name and a gold line appear under the same logo
export function Opening({ onDone }: { onDone: () => void }) {
  const [shown] = useState(() => new Animated.Value(0));
  const [line] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const show = Animated.sequence([
      Animated.timing(shown, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.timing(line, { toValue: 1, duration: 650, useNativeDriver: true }),
    ]);
    show.start(({ finished }) => finished && onDone());
    return () => show.stop();
  }, [shown, line, onDone]);

  return (
    <View accessible accessibilityLabel="BuilderDocs" style={styles.page}>
      <Image source={require('../../assets/splash-icon.png')} fadeDuration={0} style={{ width: size, height: size }} />
      <Animated.View style={[styles.below, { opacity: shown }]}>
        <BrandName size="hero" />
        <Text color={colors.onNavy} style={{ textAlign: 'center' }}>
          {text.opening}
        </Text>
        <View style={styles.track}>
          <Animated.View style={[styles.line, { transform: [{ scaleX: line }] }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy }, // the same as the splash screen in app.json
  below: { position: 'absolute', top: '50%', left: space.l, right: space.l, marginTop: size / 2 + space.l, alignItems: 'center', gap: space.xs },
  track: { width: 96, height: 4, marginTop: space.xl, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.navySoft },
  line: { width: 96, height: 4, borderRadius: 2, backgroundColor: colors.lightGold, transformOrigin: 'left' },
});
