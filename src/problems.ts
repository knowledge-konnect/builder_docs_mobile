import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { server } from '@/api/client';

const told = new Set<string>();

// Tells the server that the app broke, each problem once. Only the error and where it happened, never what was typed.
export function reportProblem(error: unknown, page = '') {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  if (__DEV__ || told.has(message) || told.size >= 5) return;
  told.add(message);
  fetch(`${server}/api/problems`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ where: 'app', message: message.slice(0, 500), detail: `${Platform.OS} ${Platform.Version ?? ''}, app ${Constants.expoConfig?.version ?? ''}\n${error instanceof Error ? (error.stack ?? '') : ''}`.slice(0, 4000), page }),
  }).catch(() => {});
}

// An error outside the screens, which would close the app without a word
export function watchForProblems() {
  const handler = (globalThis as { ErrorUtils?: { getGlobalHandler(): (error: unknown, fatal?: boolean) => void; setGlobalHandler(handler: (error: unknown, fatal?: boolean) => void): void } }).ErrorUtils;
  if (!handler) return;
  const before = handler.getGlobalHandler();
  handler.setGlobalHandler((error, fatal) => {
    reportProblem(error);
    before(error, fatal);
  });
}
