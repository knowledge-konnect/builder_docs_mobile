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
  hero: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 38 },
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 32 },
  amount: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 30 },
  heading: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 24 },
  strong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
});
