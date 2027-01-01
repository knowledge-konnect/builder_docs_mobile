import type { Company } from '@/api/company';
import { text } from '@/en';
import { colors } from '@/theme';

const words = text.pdf;

// The parts that every PDF has. All text from people goes through safe.
export const safe = (value: string) => value.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);
export const lines = (values: (string | null | undefined | false)[]) => values.filter(Boolean).map((value) => `<div>${safe(String(value))}</div>`).join('');

// A page with the company on top, and where to pay and the signature at the end
export function pdfPage(company: Company, body: string) {
  const logo = company.logo_url && /^(https:|data:image\/)/.test(company.logo_url) ? `<img src="${safe(company.logo_url)}" />` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@page { margin: 36px; }
body { font: 13px/1.5 -apple-system, Roboto, Arial, sans-serif; color: ${colors.text}; margin: 0; }
header { display: flex; gap: 16px; align-items: center; border-bottom: 3px solid ${colors.primary}; padding-bottom: 12px; }
header img { max-height: 64px; max-width: 140px; }
h1 { font-size: 20px; margin: 0; } h2 { font-size: 14px; margin: 20px 0 6px; break-after: avoid; }
.sides { display: flex; justify-content: space-between; gap: 24px; margin: 16px 0; } .quiet { color: ${colors.muted}; }
table { width: 100%; border-collapse: collapse; } th { background: ${colors.navy}; color: #fff; text-align: left; }
th, td { padding: 7px 8px; vertical-align: top; } td { border-bottom: 1px solid ${colors.border}; } tr { break-inside: avoid; }
td:last-child, th:last-child, .rate { text-align: right; white-space: nowrap; } .grand td { font-weight: bold; font-size: 15px; background: ${colors.soft}; }
.sums td[colspan] { text-align: right; } ol { margin: 0; padding-left: 20px; } .sign { margin-top: 40px; text-align: right; break-inside: avoid; }
</style></head><body>
<header>${logo}<div><h1>${safe(company.name)}</h1><div class="quiet">${lines([company.address, [company.phone, company.email].filter(Boolean).join(', '), company.gst_number && `GSTIN: ${company.gst_number}`])}</div></div></header>
${body}
${company.upi_id || company.account_number ? `<h2>${words.pay}</h2>${lines([company.upi_id && `UPI: ${company.upi_id}`, company.account_number && [company.bank_name, company.account_name, company.account_number, company.ifsc].filter(Boolean).join(', ')])}` : ''}
<div class="sign">${words.forCompany} ${safe(company.name)}<br><br><br>${words.sign}</div>
</body></html>`;
}
