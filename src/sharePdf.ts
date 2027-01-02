import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { getFile } from '@/api/client';

const types = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };

// Gets a file from the server, the same one the website gives, and opens the phone's share list with WhatsApp in it
export async function shareFile(path: string, name: string, type: keyof typeof types) {
  const file = new File(Paths.cache, `${name.replace(/[^\p{L}\p{N}]+/gu, '-')}.${type}`);
  await file.write(await getFile(path));
  await shareAsync(file.uri, { mimeType: types[type], dialogTitle: name });
}

export const sharePdf = (kind: 'quotations' | 'invoices' | 'receipts' | 'flat-billings', id: string, name: string) => shareFile(`/${kind}/${id}/pdf`, name, 'pdf');
