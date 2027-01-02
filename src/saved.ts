import AsyncStorage from '@react-native-async-storage/async-storage';

// Small things kept on the phone: who is logged in, the last answer of the main screens, and photos that
// could not be sent. Read once when the app starts, so screens can use it at once.
// Each thing has its own key, so saving one does not write the others again.
const prefix = 'saved.';
let all: Record<string, unknown> = {};

const unsent = (name: string) => name.startsWith('unsent ');
const write = (name: string, value: unknown) => (value === undefined ? AsyncStorage.removeItem(prefix + name) : AsyncStorage.setItem(prefix + name, JSON.stringify(value))).catch(() => {});

export async function loadSaved() {
  try {
    await moveOld();
    const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix));
    for (const [key, value] of await AsyncStorage.multiGet(keys)) {
      try {
        if (value) all[key.slice(prefix.length)] = JSON.parse(value);
      } catch {
        // one broken thing does not stop the others
      }
    }
  } catch {
    // the app also works without it
  }
}

// Earlier test apps kept everything under one key
async function moveOld() {
  const old = await AsyncStorage.getItem('saved');
  if (!old) return;
  await AsyncStorage.multiSet(Object.entries(JSON.parse(old)).map(([name, value]) => [prefix + name, JSON.stringify(value)]));
  await AsyncStorage.removeItem('saved');
}

export const getSaved = <T>(name: string) => all[name] as T | undefined;

// keep: false is only until the app closes
export function save(name: string, value: unknown, keep = true) {
  if (value === undefined) delete all[name];
  else all[name] = value;
  if (keep) write(name, value);
}

// At log out. Photos that were not sent stay: they belong to one email and show again when that person logs in.
// keepDrafts is for when the login ended by itself, maybe in the middle of a form.
export function clearSaved(keepDrafts = false) {
  for (const name of Object.keys(all).filter((name) => !unsent(name) && !(keepDrafts && name.startsWith('draft ')))) save(name, undefined);
}
