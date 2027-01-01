import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';
import { fileTypes, type PickedFile } from '@/fileTypes';

// Opens the phone's file list. Gives nothing when it is closed without a choice.
export async function pickFile(): Promise<PickedFile | undefined> {
  const { assets } = await getDocumentAsync({ type: fileTypes, copyToCacheDirectory: true });
  const file = assets?.[0];
  return file && { name: file.name, size: file.size ?? 0, read: () => new File(file.uri).base64() };
}
