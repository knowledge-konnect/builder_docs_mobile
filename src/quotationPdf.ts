import type { Company } from '@/api/company';
import type { FullQuotation } from '@/api/quotations';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { colors } from '@/theme';

const words = text.pdf;
const safe = (value: string) => value.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);
const lines = (values: (string | null | undefined | false)[]) => values.filter(Boolean).map((value) => `<div>${safe(String(value))}</div>`).join('');
const list = (title: string, values: string[]) => (values.length ? `<h2>${title}</h2><ol>${values.map((value) => `<li>${safe(value)}</li>`).join('')}</ol>` : '');

// The quotation as a page, which the phone makes into a PDF
export function quotationPage(one: FullQuotation, company: Company) {
  const logo = company.logo_url && /^(https:|data:image\/)/.test(company.logo_url) ? `<img src="${safe(company.logo_url)}" />` : '';
  const total = (name: string, amount: number, strong = false) => `<tr class="${strong ? 'grand' : ''}"><td colspan="4">${safe(name)}</td><td>${rupees(amount)}</td></tr>`;
  let number = 0;
  const items = one.items.map((item) =>
    item.note ? `<tr><td></td><td colspan="4">${safe(item.name)}</td></tr>` : `<tr><td>${++number}</td><td>${safe(item.name)}</td><td>${item.quantity} ${safe(item.unit)}</td><td>${rupees(item.rate)}</td><td>${rupees(item.amount)}</td></tr>`,
  );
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
<div class="sides"><div><div class="quiet">${words.to}</div><strong>${safe(one.customer)}</strong>${lines([one.phone, one.project, one.place])}</div>
<div><strong>${words.title} ${safe(one.number)}</strong>${lines([one.date && `${text.date}: ${fullDay(one.date)}`, one.validUntil && `${words.valid}: ${fullDay(one.validUntil)}`])}</div></div>
<table><thead><tr><th></th><th>${words.work}</th><th>${words.quantity}</th><th>${words.rate}</th><th>${text.amount}</th></tr></thead><tbody>${items.join('')}</tbody>
<tbody class="sums">${one.charges.length || one.discount || one.tax ? total(words.subtotal, one.subtotal) : ''}${one.charges.map((charge) => total(charge.name, charge.amount)).join('')}${one.discount ? total(words.discount, -one.discount) : ''}${one.tax ? total(one.taxName, one.tax) : ''}${total(text.newQuotation.total, one.amount, true)}</tbody></table>
${one.parts.length ? `<h2>${text.projectPage.plan}</h2><table><tbody>${one.parts.map((part) => `<tr><td>${safe(part.name)}</td><td>${part.percent}%</td><td>${rupees(part.amount)}</td></tr>`).join('')}</tbody></table>` : ''}
${list(words.specifications, one.specifications)}${list(words.included, one.included)}${list(words.excluded, one.excluded)}${list(words.terms, one.terms)}
${one.notes ? `<h2>${words.notes}</h2><div>${safe(one.notes)}</div>` : ''}
${company.upi_id || company.account_number ? `<h2>${words.pay}</h2>${lines([company.upi_id && `UPI: ${company.upi_id}`, company.account_number && [company.bank_name, company.account_name, company.account_number, company.ifsc].filter(Boolean).join(', ')])}` : ''}
<div class="sign">${words.forCompany} ${safe(company.name)}<br><br><br>${words.sign}</div>
</body></html>`;
}
