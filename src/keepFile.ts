import { File, Paths } from 'expo-file-system';

// The phone may clear a camera photo at any time, so one that waits to be sent gets its own copy
export async function keepFile(uri: string, name: string) {
  const copy = new File(Paths.document, name);
  await new File(uri).copy(copy);
  return copy.uri;
}

// A photo of a draft can be gone when the phone needed space
export const isThere = (uri: string) => new File(uri).exists;

export function deleteKept(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // It is gone already
  }
}
