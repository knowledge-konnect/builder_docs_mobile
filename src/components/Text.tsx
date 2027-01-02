import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';
import { colors, fonts } from '@/theme';

type Props = TextProps & { size?: keyof typeof sizes; color?: string };

// Text grows with the phone's text size, up to a limit so nothing is pushed off a small screen
export const maxGrow = 1.3;
const bigTexts = ['hero', 'title', 'amount', 'heading'];

export function Text({ size = 'body', color = colors.text, style, ...props }: Props) {
  return <NativeText maxFontSizeMultiplier={bigTexts.includes(size) ? 1.15 : maxGrow} {...props} style={[sizes[size], size !== 'hero' && styles.numbers, { color }, style]} />;
}

const styles = StyleSheet.create({ numbers: { fontVariant: ['tabular-nums'] } }); // amounts line up in a list

const sizes = StyleSheet.create({
  hero: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 42, letterSpacing: -1.1 },
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 32, letterSpacing: -0.6 },
  amount: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 28, letterSpacing: -0.6 },
  heading: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 24, letterSpacing: -0.3 },
  strong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23, letterSpacing: -0.15 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
});
