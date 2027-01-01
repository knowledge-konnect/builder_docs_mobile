import { get, post } from '@/api/client';
import { addDays, today } from '@/dates';

export type QuotationStatus = 'Draft' | 'Generated' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired' | 'Completed' | 'Cancelled';
export type Quotation = { id: string; number: string; customer: string; amount: number; status: QuotationStatus };

type Row = { id: string; document_number: string; status: QuotationStatus; grand_total: number | null; customers: { name: string; mobile: string | null } | null };

const toQuotation = (one: Row): Quotation => ({ id: one.id, number: one.document_number, customer: one.customers?.name ?? '', amount: Number(one.grand_total ?? 0), status: one.status });

// GET /api/quotations
export async function getQuotations(): Promise<Quotation[]> {
  const { quotations } = await get<{ quotations: Row[] }>('/quotations');
  return quotations.map(toQuotation);
}

export type Item = { name: string; quantity: number; unit: string; rate: number };
export type Part = { name: string; percent: number };
export type FullQuotation = Quotation & {
  phone: string;
  project: string;
  place: string;
  date: string;
  validUntil: string;
  items: (Item & { amount: number; note: boolean })[];
  subtotal: number;
  charges: { name: string; amount: number }[];
  discount: number;
  taxName: string;
  tax: number;
  parts: (Part & { amount: number })[];
  specifications: string[];
  included: string[];
  excluded: string[];
  terms: string[];
  notes: string;
};

type Ordered = { display_order?: number | null };
type FullRow = Row & {
  project_name: string | null;
  project_location: string | null;
  project_city: string | null;
  quotation_date: string | null;
  valid_until: string | null;
  subtotal: number;
  discount_amount: number;
  tax_applicable: boolean;
  tax_name: string | null;
  tax_percentage: number;
  tax_amount: number;
  notes: string | null;
  additional_charge_items: { description: string; amount: number }[] | null;
  document_sections: (Ordered & { document_items: (Ordered & { description: string; quantity: number; unit: string | null; rate: number; amount: number; row_type: string })[] })[];
  document_specifications: (Ordered & { specification_type: string | null; description: string | null })[];
  document_inclusions: (Ordered & { description: string })[];
  document_exclusions: (Ordered & { description: string })[];
  document_terms: (Ordered & { description: string })[];
  payment_schedules: (Ordered & { stage_name: string; percentage: number | null; amount: number | null })[];
};

const inOrder = <T extends Ordered>(rows: T[] | null) => [...(rows ?? [])].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
const words = (rows: (Ordered & { description: string })[] | null) => inOrder(rows).map((one) => one.description).filter(Boolean);

// Some taxes are named with their rate already: "GST 18%"
const taxName = (name: string | null, rate: number) => `${(name ?? '').replace(/\s*[@(]?\s*\d+(\.\d+)?\s*%\s*\)?\s*$/, '') || 'GST'} ${rate}%`;

// GET /api/quotations/{id}. Made here or on the website, so it reads everything the website can add.
export async function getQuotation(id: string): Promise<FullQuotation> {
  const { quotation: one } = await get<{ quotation: FullRow }>(`/quotations/${id}`);
  const total = Number(one.grand_total ?? 0);
  return {
    ...toQuotation(one),
    phone: (one.customers?.mobile ?? '').replace(/\D/g, '').slice(-10),
    project: one.project_name ?? '',
    place: one.project_location || one.project_city || '',
    date: one.quotation_date?.slice(0, 10) ?? '',
    validUntil: one.valid_until?.slice(0, 10) ?? '',
    items: inOrder(one.document_sections).flatMap((section) => inOrder(section.document_items).map((item) => ({ name: item.description, quantity: Number(item.quantity), unit: item.unit ?? '', rate: Number(item.rate), amount: Number(item.amount), note: item.row_type === 'note' }))),
    subtotal: Number(one.subtotal),
    charges: (one.additional_charge_items ?? []).map((charge) => ({ name: charge.description, amount: Number(charge.amount) })),
    discount: Number(one.discount_amount),
    taxName: one.tax_applicable ? taxName(one.tax_name, Number(one.tax_percentage)) : '',
    tax: Number(one.tax_amount),
    parts: inOrder(one.payment_schedules).map((part) => ({ name: part.stage_name, percent: Number(part.percentage ?? 0), amount: Number(part.amount ?? (total * Number(part.percentage ?? 0)) / 100) })),
    specifications: inOrder(one.document_specifications).map((row) => [row.specification_type, row.description].filter(Boolean).join(': ')).filter(Boolean),
    included: words(one.document_inclusions),
    excluded: words(one.document_exclusions),
    terms: words(one.document_terms),
    notes: one.notes ?? '',
  };
}

type New = {
  id: string; // made on the phone, so sending it twice makes one quotation
  customer: { id: string; name: string; phone: string; place: string };
  project: string;
  type: { id: string; name: string };
  items: Item[];
  gst: number;
  parts: Part[];
  terms: string[];
  days: number;
};

// POST /api/quotations. The server works out the totals and gives the number.
export async function addQuotation({ id, customer, project, type, items, gst, parts, terms, days }: New) {
  const listed = <T extends object>(rows: T[], tail: number) => rows.map((row, i) => ({ ...row, id: id.slice(0, -5) + tail + String(i).padStart(4, '0'), displayOrder: i }));
  await post<void>('/quotations', {
    quotation: {
      id,
      status: 'GENERATED',
      quotationDate: today(),
      validUntil: addDays(today(), days),
      validity: `${days} Days`,
      customerPartyId: customer.id,
      customer: { name: customer.name, mobile: customer.phone, city: customer.place || null },
      projectTypeId: type.id,
      project: { name: project, projectType: type.name },
      boqSections: [{ id: `${id.slice(0, -5)}10000`, title: 'Work', displayOrder: 0, items: listed(items.map((one) => ({ description: one.name, quantity: one.quantity, unit: one.unit, rate: one.rate })), 2) }],
      discount: { type: 'None', value: 0 },
      tax: { applicable: gst > 0, name: 'GST', rate: gst },
      additionalCharges: [],
      paymentSchedule: listed(parts.map((one) => ({ name: one.name, percentage: one.percent })), 3),
      terms: listed(terms.map((one) => ({ text: one })), 4),
    },
  });
  return id;
}

// POST /api/quotations/{id}/status
export const acceptQuotation = (id: string) => post<void>(`/quotations/${id}/status`, { status: 'Accepted' });
