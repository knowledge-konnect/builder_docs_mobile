import * as Haptics from 'expo-haptics';
import { text } from '@/en';

let show: (message: string) => void = () => {};

export const onToast = (listener: typeof show) => {
  show = listener;
};

// A short message at the bottom of any screen
export function showToast(message: string) {
  show(message);
  if (message === text.saved) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
