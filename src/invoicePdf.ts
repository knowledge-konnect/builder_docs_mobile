import type { Company } from '@/api/company';
import type { FullInvoice } from '@/api/invoices';
import { text } from '@/en';
import { fullDay, rupees } from '@/format';
import { lines, pdfPage, safe } from '@/pdfPage';

const words = text.pdf;
const own = text.invoice;

// The invoice as a page, which the phone makes into a PDF. A GST invoice also has HSN codes and each tax.
export function invoicePage(one: FullInvoice, company: Company) {
  const taxed = one.taxes.length > 0;
  const columns = [words.work, ...(one.gst ? ['HSN/SAC'] : []), words.quantity, words.rate, ...(taxed ? [own.before, 'GST'] : []), text.amount];
  const rows = one.items.map((item, i) => [String(i + 1), item.name, ...(one.gst ? [item.hsn] : []), `${item.quantity} ${item.unit}`, rupees(item.rate), ...(taxed ? [rupees(item.before), `${item.percent}%`] : []), rupees(item.amount)]);
  const total = (name: string, amount: number, strong = false) => `<tr class="${strong ? 'grand' : ''}"><td colspan="${columns.length}">${safe(name)}</td><td>${rupees(amount)}</td></tr>`;
  const body = `<div class="sides"><div><div class="quiet">${words.to}</div><strong>${safe(one.customer)}</strong>${lines([one.phone, one.customerGst && `GSTIN: ${one.customerGst}`, one.projectId && one.project])}</div>
<div><strong>${one.gst ? own.tax : own.title} ${safe(one.number)}</strong>${lines([`${text.date}: ${fullDay(one.date)}`, one.dueOn && `${own.due}: ${fullDay(one.dueOn)}`, one.gst && one.placeCode && `${own.place}: ${one.placeCode}`, one.gst && `${own.reverse}: ${one.reverse ? own.yes : own.no}`])}</div></div>
<table><thead><tr><th></th>${columns.map((name) => `<th>${safe(name)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${safe(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
<tbody class="sums">${taxed ? total(own.before, one.before) : ''}${one.taxes.map(([name, amount]) => total(name, amount)).join('')}${total(text.newQuotation.total, one.amount, true)}${one.paid ? total(own.paid, one.paid) + total(own.left, one.left, true) : ''}</tbody></table>
${one.discount ? `<div class="quiet">${own.discount(rupees(one.discount))}</div>` : ''}
${one.notes ? `<h2>${words.notes}</h2><div>${safe(one.notes)}</div>` : ''}`;
  // The GST number of the day the invoice was made
  return pdfPage({ ...company, gst_number: one.companyGst || company.gst_number }, body);
}
