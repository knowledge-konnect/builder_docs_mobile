import { useEffect, useState } from 'react';
import { Animated, useWindowDimensions, View } from 'react-native';
import { isStill } from '@/motion';
import { colors } from '@/theme';

// A thin gold line under the top while newer data loads. It lies over the page, so nothing moves.
export function Updating() {
  const { width } = useWindowDimensions();
  const [moved] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (isStill()) return;
    const loop = Animated.loop(Animated.timing(moved, { toValue: 1, duration: 1100, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [moved]);
  return (
    <View pointerEvents="none" style={{ height: 3, marginBottom: -3, zIndex: 1, overflow: 'hidden' }}>
      <Animated.View style={{ width: '40%', height: 3, borderRadius: 2, backgroundColor: colors.lightGold, transform: [{ translateX: moved.interpolate({ inputRange: [0, 1], outputRange: [-width * 0.4, width] }) }] }} />
    </View>
  );
}
