import AsyncStorage from '@react-native-async-storage/async-storage';

// Small things kept on the phone: who is logged in, the last Home, and photos that could not be sent.
// Read once when the app starts, so screens can use it at once.
const key = 'saved';
let all: Record<string, unknown> = {};

const write = () => AsyncStorage.setItem(key, JSON.stringify(all)).catch(() => {});

export async function loadSaved() {
  try {
    all = JSON.parse((await AsyncStorage.getItem(key)) ?? '{}');
  } catch {
    all = {}; // the app also works without it
  }
}

export const getSaved = <T>(name: string) => all[name] as T | undefined;

export function save(name: string, value: unknown) {
  if (value === undefined) delete all[name];
  else all[name] = value;
  write();
}

// At log out. Photos that were not sent stay: they belong to one email and show again when that person logs in.
export function clearSaved() {
  all = Object.fromEntries(Object.entries(all).filter(([name]) => name.startsWith('unsent ')));
  write();
}
