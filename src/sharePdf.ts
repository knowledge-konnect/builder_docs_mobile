import { File, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';

// Makes a PDF from a page and opens the phone's share list, with WhatsApp in it
export async function sharePdf(page: string, name: string) {
  const { uri } = await printToFileAsync({ html: page, margins: { top: 36, right: 36, bottom: 36, left: 36 } });
  const named = new File(Paths.cache, `${name.replace(/[^\p{L}\p{N}]+/gu, '-')}.pdf`);
  if (named.exists) named.delete();
  await new File(uri).move(named);
  await shareAsync(named.uri, { mimeType: 'application/pdf', dialogTitle: name });
}
