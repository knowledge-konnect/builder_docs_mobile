import * as Haptics from 'expo-haptics';
import { text } from '@/en';

export type Message = { words: string; problem: boolean };

let show: (message: Message) => void = () => {};

export const onToast = (listener: typeof show) => {
  show = listener;
};

const readable = 3000; // a problem never covers a message that just came
let doneAt = 0;

// A short message at the top of any screen: something is done, or with problem: true something did not work
export function showToast(words: string, problem = false) {
  const wait = problem ? doneAt + readable - Date.now() : 0;
  if (!problem) doneAt = Date.now();
  if (wait > 0) setTimeout(() => show({ words, problem }), wait);
  else show({ words, problem });
  if (words === text.saved) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
