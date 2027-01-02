import { getFile } from '@/api/client';

// Only for trying the app in a browser: opens the PDF
export async function sharePdf(kind: 'quotations' | 'invoices' | 'receipts' | 'flat-billings', id: string) {
  const pdf = await getFile(`/${kind}/${id}/pdf`);
  window.open(URL.createObjectURL(new Blob([new Uint8Array(pdf)], { type: 'application/pdf' })));
}
