import type { Company } from '@/api/company';
import type { FullQuotation } from '@/api/quotations';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { lines, pdfPage, safe } from '@/pdfPage';

const words = text.pdf;
const list = (title: string, values: string[]) => (values.length ? `<h2>${title}</h2><ol>${values.map((value) => `<li>${safe(value)}</li>`).join('')}</ol>` : '');

// The quotation as a page, which the phone makes into a PDF
export function quotationPage(one: FullQuotation, company: Company) {
  const total = (name: string, amount: number, strong = false) => `<tr class="${strong ? 'grand' : ''}"><td colspan="4">${safe(name)}</td><td>${rupees(amount)}</td></tr>`;
  let number = 0;
  const items = one.items.map((item) =>
    item.note ? `<tr><td></td><td colspan="4">${safe(item.name)}</td></tr>` : `<tr><td>${++number}</td><td>${safe(item.name)}</td><td>${item.quantity} ${safe(item.unit)}</td><td>${rupees(item.rate)}</td><td>${rupees(item.amount)}</td></tr>`,
  );
  const body = `<div class="sides"><div><div class="quiet">${words.to}</div><strong>${safe(one.customer)}</strong>${lines([one.phone, one.project, one.place])}</div>
<div><strong>${words.title} ${safe(one.number)}</strong>${lines([one.date && `${text.date}: ${fullDay(one.date)}`, one.validUntil && `${words.valid}: ${fullDay(one.validUntil)}`])}</div></div>
<table><thead><tr><th></th><th>${words.work}</th><th>${words.quantity}</th><th>${words.rate}</th><th>${text.amount}</th></tr></thead><tbody>${items.join('')}</tbody>
<tbody class="sums">${one.charges.length || one.discount || one.tax ? total(words.subtotal, one.subtotal) : ''}${one.charges.map((charge) => total(charge.name, charge.amount)).join('')}${one.discount ? total(words.discount, -one.discount) : ''}${one.tax ? total(one.taxName, one.tax) : ''}${total(text.newQuotation.total, one.amount, true)}</tbody></table>
${one.parts.length ? `<h2>${text.projectPage.plan}</h2><table><tbody>${one.parts.map((part) => `<tr><td>${safe(part.name)}</td><td>${part.percent}%</td><td>${rupees(part.amount)}</td></tr>`).join('')}</tbody></table>` : ''}
${list(words.specifications, one.specifications)}${list(words.included, one.included)}${list(words.excluded, one.excluded)}${list(words.terms, one.terms)}
${one.notes ? `<h2>${words.notes}</h2><div>${safe(one.notes)}</div>` : ''}`;
  return pdfPage(company, body);
}
