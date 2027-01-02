import { type ComponentProps, useState } from 'react';
import { Animated, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { isStill } from '@/motion';

const Box = Animated.createAnimatedComponent(Pressable);

type Props = Omit<ComponentProps<typeof Pressable>, 'style'> & { style?: StyleProp<ViewStyle>; pressedStyle?: StyleProp<ViewStyle>; depth?: number };

// A button or card that gives way a little under the finger and springs back
export function Press({ style, pressedStyle, depth = 0.97, ...props }: Props) {
  const [scale] = useState(() => new Animated.Value(1));
  const [down, setDown] = useState(false);
  const go = (toValue: number) => !isStill() && Animated.spring(scale, { toValue, speed: 40, bounciness: toValue === 1 ? 8 : 0, useNativeDriver: true }).start();
  return (
    <Box
      {...props}
      onPressIn={() => {
        setDown(true);
        go(depth);
      }}
      onPressOut={() => {
        setDown(false);
        go(1);
      }}
      style={[style, down && pressedStyle, { transform: [{ scale }] }]}
    />
  );
}
