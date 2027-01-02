import { Image } from 'expo-image';
import { Modal, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Photo } from '@/api/photos';
import { IconButton } from '@/components/IconButton';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { when } from '@/format';
import { XIcon } from '@/icons';
import { colors, space } from '@/theme';

const most = 5;

// One site photo on the whole screen. Two fingers or two taps make it larger.
export function PhotoView({ photo, close }: { photo?: Photo; close: () => void }) {
  return (
    <Modal visible={!!photo} animationType="fade" statusBarTranslucent onRequestClose={close}>
      {photo && (
        <SafeAreaProvider>
          <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.navy }}>
            <SafeAreaView style={{ flex: 1 }}>
              <View style={styles.top}>
                <View style={{ flex: 1 }}>
                  <Text size="strong" color={colors.white} numberOfLines={1}>
                    {photo.stage}
                  </Text>
                  <Text size="small" color={colors.onNavy} numberOfLines={1}>
                    {[photo.project, photo.by, photo.at && when(photo.at)].filter(Boolean).join(', ')}
                  </Text>
                </View>
                <IconButton icon={XIcon} label={text.close} color={colors.white} onPress={close} />
              </View>
              <Zoom key={photo.id} photo={photo} />
              {photo.note !== '' && (
                <Text color={colors.white} style={{ padding: space.l }}>
                  {photo.note}
                </Text>
              )}
            </SafeAreaView>
          </GestureHandlerRootView>
        </SafeAreaProvider>
      )}
    </Modal>
  );
}

function Zoom({ photo: { id, uri, stage, project } }: { photo: Photo }) {
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue({ scale: 1, x: 0, y: 0 });
  const begin = () => {
    'worklet';
    from.set({ scale: scale.get(), x: x.get(), y: y.get() });
  };
  const settle = (next: number) => {
    'worklet';
    scale.set(withTiming(next));
    if (next === 1) {
      x.set(withTiming(0));
      y.set(withTiming(0));
    }
  };
  const pinch = Gesture.Pinch()
    .onStart(begin)
    .onUpdate((event) => scale.set(Math.min(most, Math.max(0.8, from.get().scale * event.scale))))
    .onEnd(() => {
      if (scale.get() < 1.1) settle(1);
    });
  const move = Gesture.Pan()
    .onStart(begin)
    .onUpdate((event) => {
      if (scale.get() <= 1) return;
      x.set(from.get().x + event.translationX);
      y.set(from.get().y + event.translationY);
    });
  const twice = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => settle(scale.get() > 1.1 ? 1 : 2.5));
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }] }));
  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinch, move, twice)}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <Animated.View style={[{ flex: 1 }, look]}>
          <Image source={{ uri, cacheKey: uri.startsWith('http') ? id : undefined }} accessibilityLabel={text.photo.of(stage, project)} contentFit="contain" style={{ flex: 1 }} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ top: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingLeft: space.l, paddingRight: space.s, paddingVertical: space.s } });
