import * as Haptics from 'expo-haptics';
import { text } from '@/en';

export type Message = { words: string; problem: boolean };

let show: (message: Message) => void = () => {};

export const onToast = (listener: typeof show) => {
  show = listener;
};

// A short message at the top of any screen: something is done, or with problem: true something did not work
export function showToast(words: string, problem = false) {
  show({ words, problem });
  if (words === text.saved) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
