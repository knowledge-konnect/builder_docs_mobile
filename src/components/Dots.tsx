import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { isStill } from '@/motion';

const turns = [0, 1, 2];

// Three dots that rise one after the other, while something is being saved or sent
export function Dots({ color }: { color: string }) {
  const [time] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (isStill()) return;
    const loop = Animated.loop(Animated.timing(time, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [time]);
  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {turns.map((turn) => {
        const at = 0.1 + turn * 0.18;
        const wave = (rest: number, top: number) => time.interpolate({ inputRange: [0, at, at + 0.17, at + 0.34, 1], outputRange: [rest, rest, top, rest, rest] });
        return <Animated.View key={turn} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color, opacity: wave(0.5, 1), transform: [{ translateY: wave(0, -5) }] }} />;
      })}
    </View>
  );
}
