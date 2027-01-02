import { getFile } from '@/api/client';

// Only for trying the app in a browser: opens the file
export async function shareFile(path: string, _name: string, type: 'pdf' | 'xlsx') {
  const file = await getFile(path);
  window.open(URL.createObjectURL(new Blob([new Uint8Array(file)], { type: type === 'pdf' ? 'application/pdf' : 'application/octet-stream' })));
}

export const sharePdf = (kind: 'quotations' | 'invoices' | 'receipts' | 'flat-billings', id: string, name: string) => shareFile(`/${kind}/${id}/pdf`, name, 'pdf');
