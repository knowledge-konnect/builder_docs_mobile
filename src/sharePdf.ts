import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { getFile } from '@/api/client';

// Gets the PDF, the same one the website makes, and opens the phone's share list with WhatsApp in it
export async function sharePdf(kind: 'quotations' | 'invoices' | 'receipts' | 'flat-billings', id: string, name: string) {
  const pdf = await getFile(`/${kind}/${id}/pdf`);
  const file = new File(Paths.cache, `${name.replace(/[^\p{L}\p{N}]+/gu, '-')}.pdf`);
  await file.write(pdf);
  await shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: name });
}
