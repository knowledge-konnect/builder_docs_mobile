import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BrandName } from '@/components/BrandName';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { colors, fonts, space } from '@/theme';

const town = 'M-6 96H34V160H-6zM40 64H70V160H40zM76 104H114V160H76zM120 40H146V160H120zM152 82H196V160H152zM202 22H232V160H202zM238 92H278V160H238zM284 56H312V160H284zM318 100H352V160H318zM358 72H398V160H358z';
const size = 140; // the same as imageWidth in app.json, so the logo does not jump

// Takes over from the splash screen: the name and a gold line appear under the same logo
export function Opening({ onDone }: { onDone: () => void }) {
  const short = useWindowDimensions().height < 700;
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
      <Animated.View style={[styles.town, short && { bottom: -50 }, { opacity: shown }]}>
        <Svg width="100%" height="100%" viewBox="0 0 390 160" preserveAspectRatio="xMidYMax slice">
          <Path d={town} fill={colors.lightGold} opacity={0.16} />
        </Svg>
      </Animated.View>
      <Image source={require('../../assets/splash-icon.png')} fadeDuration={0} style={{ width: size, height: size }} />
      <Animated.View style={[styles.below, { opacity: shown }]}>
        <BrandName size="hero" />
        <Text size="small" color={colors.onNavy} style={styles.words}>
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
  page: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy }, // the same as the splash screen in app.json
  town: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 160 },
  words: { textAlign: 'center', fontFamily: fonts.semibold, letterSpacing: 2, textTransform: 'uppercase' },
  below: { position: 'absolute', top: '50%', left: space.l, right: space.l, marginTop: size / 2 + space.l, alignItems: 'center', gap: space.xs },
  track: { width: 96, height: 4, marginTop: space.xl, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.navySoft },
  line: { width: 96, height: 4, borderRadius: 2, backgroundColor: colors.lightGold, transformOrigin: 'left' },
});
