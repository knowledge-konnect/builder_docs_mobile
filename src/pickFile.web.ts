import { getDocumentAsync } from 'expo-document-picker';
import { fileTypes, type PickedFile } from '@/fileTypes';

export async function pickFile(): Promise<PickedFile | undefined> {
  const { assets } = await getDocumentAsync({ type: fileTypes, base64: true });
  const file = assets?.[0];
  return file && { name: file.name, size: file.size ?? 0, read: async () => file.base64?.split(',').pop() ?? '' };
}
