import { ApiError, get, post, remove } from '@/api/client';
import { getCompany, readTerms } from '@/api/company';
import { getCustomers, getPerson, phoneOf } from '@/api/people';
import { getTypes } from '@/api/projects';
import { addDays, today } from '@/dates';
import { text } from '@/en';
import { newId } from '@/newId';
import { type Material, materials } from '@/quotationLists';

export type QuotationStatus = 'Draft' | 'Generated' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired' | 'Completed' | 'Cancelled';
export type Quotation = { id: string; number: string; customer: string; amount: number; status: QuotationStatus };

type Row = { id: string; document_number: string; status: QuotationStatus; grand_total: number | null; customers: { name: string; mobile: string | null } | null };

const toQuotation = (one: Row): Quotation => ({ id: one.id, number: one.document_number, customer: one.customers?.name ?? '', amount: Number(one.grand_total ?? 0), status: one.status });

// GET /api/quotations
export async function getQuotations(): Promise<Quotation[]> {
  const { quotations } = await get<{ quotations: Row[] }>('/quotations');
  return quotations.map(toQuotation);
}

type Item = { name: string; quantity: number; unit: string; rate: number };
type Part = { name: string; percent: number };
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
  reason: string; // why the customer said no, or the note with a late yes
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
  status_note: string | null;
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
    reason: one.status_note ?? '',
  };
}

// What the form asks. section is the part of the work it belongs to, as the website groups it.
export type Work = { id?: string; section: number; name: string; quantity: number; unit: string; rate: number; note?: boolean; unitId?: string | null };
export type Charge = { id?: string; name: string; amount: number | null };
export type Stage = { id?: string; name: string; percent: number; notes?: string | null; dueDate?: string | null; status?: string | null };
export type Specification = { id?: string; title: string; description: string };
export type Discount = 'None' | 'Percentage' | 'Fixed Amount';
export type QuotationForm = {
  customerId: string; // a contact, or the customer of an old quotation that is no contact
  project: string;
  typeId: string;
  sections: { id?: string; title: string }[];
  items: Work[];
  charges: Charge[];
  discountType: Discount;
  discount: number | null;
  taxOn: boolean;
  taxName: string;
  taxRate: number;
  taxRateId: string | null;
  parts: Stage[];
  date: string;
  validUntil: string;
  place: string;
  city: string;
  state: string;
  floors: string;
  area: string;
  areaUnit: string;
  terms: string; // one on each line
  notes: string; // for the customer
  number: string; // '' until it is saved, when the server gives one
  materials: Partial<Record<Material, string>>;
  specifications: Specification[];
  included: string; // one on each line, like the terms
  excluded: string;
  privateNotes: string; // not on the PDF
};

const rounded = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100;
export const costOf = ({ quantity, rate }: { quantity: number; rate: number }) => rounded(quantity * rate);

// The same steps as the server, which works out the saved amounts
export function totalsOf({ items, charges, discountType, discount, taxOn, taxRate }: QuotationForm) {
  const work = rounded(items.reduce((sum, one) => sum + (one.note ? 0 : costOf(one)), 0));
  const extra = rounded(charges.reduce((sum, one) => sum + (one.amount ?? 0), 0));
  const before = rounded(work + extra);
  const off = discountType === 'Percentage' ? rounded((before * (discount ?? 0)) / 100) : discountType === 'Fixed Amount' ? (discount ?? 0) : 0;
  const taxed = rounded(before - off);
  const tax = taxOn ? rounded((taxed * taxRate) / 100) : 0;
  return { work, extra, before, off, tax, total: rounded(taxed + tax) };
}

// What each payment comes to. The last one takes what is left from rounding, as on the server.
export function partAmounts(parts: Stage[], total: number) {
  const amounts = parts.map((one) => rounded((total * one.percent) / 100));
  const last = parts.findLastIndex((one) => one.percent > 0);
  const all = rounded((total * parts.reduce((sum, one) => sum + one.percent, 0)) / 100);
  if (last >= 0) amounts[last] = rounded(amounts[last] + all - amounts.reduce((sum, one) => sum + one, 0));
  return amounts;
}

const firstParts: Stage[] = [
  { name: text.newQuotation.parts.advance, percent: 30 },
  { name: text.newQuotation.parts.half, percent: 40 },
  { name: text.newQuotation.parts.end, percent: 30 },
];

type CustomerRow = { name: string; mobile: string | null; email: string | null; address: string | null; city: string | null; state: string | null; pincode: string | null };
// Everything the server saves again with an edit, also what the form does not show
type SavedRow = Omit<FullRow, 'customers' | 'additional_charge_items' | 'document_sections' | 'document_specifications' | 'document_terms' | 'payment_schedules'> & {
  version?: number;
  revision_number: number | null;
  customer_id: string | null;
  party_id: string | null;
  customers: CustomerRow | null;
  project_type_id: string | null;
  project_type: string | null;
  project_state: string | null;
  area_unit_id: string | null;
  builtup_area: number | null;
  area_unit: string | null;
  floors: string | null;
  tax_rate_id: string | null;
  discount: number;
  discount_type: Discount | null;
  validity: string | null;
  questionnaire: Record<string, string> | null;
  internal_notes: string | null;
  status_note: string | null;
  additional_charges: number;
  additional_charge_items: { id?: string; description: string; amount: number }[] | null;
  document_sections: (Ordered & { id: string; section_name: string | null; document_items: (Ordered & { id: string; description: string | null; quantity: number; unit: string | null; unit_id: string | null; rate: number; row_type: string })[] })[];
  document_specifications: (Ordered & { id: string; specification_type: string | null; description: string | null })[];
  document_terms: (Ordered & { id: string; description: string })[];
  payment_schedules: (Ordered & { id: string; stage_name: string; percentage: number | null; amount: number | null; due_date: string | null; status: string | null; notes: string | null })[];
};

const materialKeys = materials.flatMap((group) => group.fields.map((one) => one.key));
const lines = (typed: string) => typed.split('\n').map((one) => one.trim()).filter(Boolean);

function toForm(row: SavedRow): QuotationForm {
  const sections = inOrder(row.document_sections);
  const charges = row.additional_charge_items?.length ? row.additional_charge_items.map((one): Charge => ({ id: one.id, name: one.description, amount: Number(one.amount) })) : Number(row.additional_charges) > 0 ? [{ name: 'Additional charges', amount: Number(row.additional_charges) }] : [];
  return {
    customerId: row.party_id ?? row.customer_id ?? '',
    project: row.project_name ?? '',
    typeId: row.project_type_id ?? '',
    sections: sections.length ? sections.map(({ id, section_name }) => ({ id, title: section_name ?? '' })) : [{ title: text.newQuotation.section }],
    items: sections.flatMap((section, at) => inOrder(section.document_items).map((one): Work => ({ id: one.id, section: at, name: one.description ?? '', quantity: Number(one.quantity), unit: one.unit ?? '', unitId: one.unit_id, rate: Number(one.rate), note: one.row_type === 'note' }))),
    charges,
    discountType: row.discount_type ?? (Number(row.discount) > 0 ? 'Fixed Amount' : 'None'),
    discount: Number(row.discount) || null,
    taxOn: row.tax_applicable ?? Number(row.tax_percentage) > 0,
    taxName: row.tax_name ?? 'GST',
    taxRate: Number(row.tax_percentage),
    taxRateId: row.tax_rate_id,
    parts: inOrder(row.payment_schedules).map((one) => ({ id: one.id, name: one.stage_name, percent: Number(one.percentage ?? 0), notes: one.notes, dueDate: one.due_date, status: one.status })),
    date: row.quotation_date?.slice(0, 10) ?? today(),
    validUntil: row.valid_until?.slice(0, 10) ?? '',
    place: row.project_location ?? '',
    city: row.project_city ?? '',
    state: row.project_state ?? '',
    floors: row.floors ?? '',
    area: row.builtup_area === null ? '' : String(Number(row.builtup_area)),
    areaUnit: row.area_unit ?? '',
    terms: words(row.document_terms).join('\n'),
    notes: row.notes ?? '',
    number: row.document_number,
    materials: Object.fromEntries(materialKeys.map((key) => [key, row.questionnaire?.[key] ?? ''])),
    specifications: inOrder(row.document_specifications).map((one) => ({ id: one.id, title: one.specification_type ?? '', description: one.description ?? '' })),
    // The website keeps some in the questions. The PDF prints both together, so the form shows them together.
    included: [...words(row.document_inclusions), ...lines(row.questionnaire?.extraInclusions ?? '')].join('\n'),
    excluded: [...words(row.document_exclusions), ...lines(row.questionnaire?.extraExclusions ?? '')].join('\n'),
    privateNotes: row.internal_notes ?? '',
  };
}

// A copy of an accepted quotation to change, from today. Its parts are new ones, so they have no ids yet.
function newVersionOf(row: SavedRow): SavedRow {
  const fresh = <T extends object>(rows: T[] | null) => (rows ?? []).map((one) => ({ ...one, id: undefined }) as unknown as T);
  const days = row.quotation_date && row.valid_until ? Math.round((Date.parse(row.valid_until) - Date.parse(row.quotation_date)) / 86_400_000) : 30;
  return {
    ...row,
    version: undefined,
    status: 'Draft',
    quotation_date: today(),
    valid_until: addDays(today(), days),
    additional_charge_items: row.additional_charge_items && fresh(row.additional_charge_items),
    document_sections: fresh(row.document_sections).map((one) => ({ ...one, document_items: fresh(one.document_items) })),
    document_specifications: fresh(row.document_specifications),
    document_terms: fresh(row.document_terms),
    payment_schedules: fresh(row.payment_schedules).map((one) => ({ ...one, due_date: null, status: null })),
  };
}

// The same works, price and terms for someone else: without the customer, the site, the private notes and the ids.
function copyOf(row: SavedRow): QuotationForm {
  const form = toForm(newVersionOf(row));
  return { ...form, customerId: '', project: '', place: '', city: '', privateNotes: '', number: '' };
}

// The version of this accepted quotation that is not accepted or refused yet. There can be only one.
export const getOpenVersion = async (id: string) => (await get<{ quotations: (Row & { revision_of: string | null })[] }>('/quotations')).quotations.find((one) => one.revision_of === id && ['Draft', 'Generated', 'Sent'].includes(one.status))?.id;

// Everything the form needs. Without an id it is for a new quotation. With newVersion, it starts as a copy of the one with that id.
// from is another quotation to copy for a new one.
export async function getQuotationForm(id?: string, customerId = '', newVersion = false, from?: string) {
  const [contacts, types, company, saved, source] = await Promise.all([getCustomers(), getTypes(), getCompany(), ...[id, from].map((one) => (one ? get<{ quotation: SavedRow }>(`/quotations/${one}`) : undefined))]);
  const row = saved && (newVersion ? newVersionOf(saved.quotation) : saved.quotation);
  const form: QuotationForm = row
    ? { ...toForm(row), ...(newVersion && { number: '' }) }
    : source
      ? copyOf(source.quotation)
      : { customerId, project: '', typeId: '', sections: [{ title: text.newQuotation.section }], items: [], charges: [], discountType: 'None', discount: null, taxOn: Number(company.default_tax_rate) > 0, taxName: company.default_tax_name || 'GST', taxRate: Number(company.default_tax_rate ?? 0), taxRateId: null, parts: firstParts, date: today(), validUntil: addDays(today(), company.default_validity_days || 30), place: '', city: '', state: '', floors: '', area: '', areaUnit: 'Sq.ft', terms: readTerms(company.default_terms).join('\n'), notes: '', number: '', materials: {}, specifications: [], included: '', excluded: '', privateNotes: '' };
  const customers = contacts.map(({ id: value, name, phone }) => ({ id: value, name, phone }));
  if (row?.customers && !customers.some((one) => one.id === form.customerId)) customers.push({ id: form.customerId, name: row.customers.name, phone: phoneOf(row.customers.mobile) });
  return { id: !id || newVersion ? newId() : id, form, customers, types, row, versionOf: newVersion ? id : undefined, number: newVersion ? undefined : row?.document_number };
}
export type QuotationData = Awaited<ReturnType<typeof getQuotationForm>>;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// The server writes these details to the customer too, so an empty one would remove what is saved there
async function customerOf(customerId: string, row: SavedRow | undefined, unchanged: boolean) {
  if (row && unchanged) return { customerPartyId: row.party_id, customer: row.customers ?? { name: '' } };
  const { name, phone, email, address, city, state, pin } = await getPerson(customerId);
  if (!phone) throw new ApiError(text.personForm.phoneFirst(name), 400);
  return { customerPartyId: customerId, customer: { name, mobile: phone, email: email || null, address: address || null, city: city || null, state: state || null, pincode: pin || null } };
}

// POST /api/quotations, which saves the whole quotation. The server works out the totals and gives the number.
// It says no when someone else changed it after this form was opened. version is the one this form saved last, when it stayed open.
export async function saveQuotation(form: QuotationForm, { id, form: before, types, row, versionOf }: QuotationData, draft: boolean, version = row?.version) {
  const number = form.number.trim();
  const sameIncluded = form.included === before.included;
  const sameExcluded = form.excluded === before.excluded;
  const questions = { ...row?.questionnaire, ...Object.fromEntries(materialKeys.map((key) => [key, form.materials[key]?.trim() ?? ''])), extraInclusions: (sameIncluded && row?.questionnaire?.extraInclusions) || '', extraExclusions: (sameExcluded && row?.questionnaire?.extraExclusions) || '' };
  const days = Math.round((Date.parse(form.validUntil) - Date.parse(form.date)) / 86_400_000);
  const dates = !!row && form.date === before.date && form.validUntil === before.validUntil;
  const quotation = {
    id,
    ...(number && number !== before.number && { numberOverride: number }),
    ...(versionOf && { revisionOf: versionOf, revisionNumber: (row?.revision_number ?? 1) + 1 }),
    ...(await customerOf(form.customerId, row, form.customerId === before.customerId)),
    quotationDate: form.date,
    validUntil: form.validUntil,
    validity: dates ? row.validity : `${days} Days`,
    projectTypeId: form.typeId || null,
    areaUnitId: row && form.areaUnit === before.areaUnit ? row.area_unit_id : null,
    project: {
      name: form.project.trim(),
      projectType: row && form.typeId === before.typeId ? row.project_type : (types.find((one) => one.id === form.typeId)?.name ?? ''),
      address: form.place.trim(),
      city: form.city.trim(),
      state: form.state,
      floors: form.floors,
      builtupArea: form.area,
      builtupAreaUnit: form.area ? form.areaUnit : (row?.area_unit ?? ''),
    },
    boqSections: form.sections.map((section, at) => ({
      ...section,
      title: section.title.trim(),
      displayOrder: at,
      items: form.items.filter((one) => one.section === at).map(({ name, section: _, note, ...one }, i) => ({ ...one, description: name, rowType: note ? 'note' : 'item', displayOrder: i })),
    })).filter((one) => 'id' in one || one.items.length > 0), // not one that was added and left empty
    additionalCharges: form.charges.map((one) => ({ id: one.id, description: one.name.trim(), amount: one.amount ?? 0 })),
    discount: { type: form.discountType, value: form.discountType === 'None' ? 0 : (form.discount ?? 0) },
    taxRateId: form.taxRateId,
    tax: { applicable: form.taxOn, name: form.taxName.trim(), rate: form.taxRate },
    paymentSchedule: form.parts.filter((one) => one.id || one.percent > 0).map(({ percent, ...one }, i) => ({ ...one, name: one.name.trim(), percentage: percent, displayOrder: i })),
    terms: row && form.terms === before.terms ? inOrder(row.document_terms).map((one, i) => ({ id: one.id, text: one.description, displayOrder: i })) : lines(form.terms).map((one, i) => ({ text: one, displayOrder: i })),
    customerNotes: form.notes.trim(),
    specifications: form.specifications.filter((one) => one.title.trim() || one.description.trim()).map((one, i) => ({ id: one.id, title: one.title.trim(), description: one.description.trim(), displayOrder: i })),
    inclusions: row && sameIncluded ? words(row.document_inclusions) : lines(form.included),
    exclusions: row && sameExcluded ? words(row.document_exclusions) : lines(form.excluded),
    questionnaire: row?.questionnaire || Object.values(questions).some(Boolean) ? questions : null,
    internalNotes: form.privateNotes.trim(),
  };
  const send = (status: string, expectedVersion?: number) => post<{ version: number }>('/quotations', { quotation: { ...quotation, status }, expectedVersion });
  let saved: { version: number };
  if (draft) saved = await send('DRAFT', version);
  else if (row?.status === 'Generated' || row?.status === 'Sent') saved = await send(row.status.toUpperCase(), version);
  // One that the customer refused has to be a draft again before it can be sent again
  else if (row?.status === 'Rejected' || row?.status === 'Expired') saved = await send('GENERATED', (await send('DRAFT', version)).version);
  else saved = await send('GENERATED', version);
  return { id, version: saved.version };
}

export const isChanged = (form: QuotationForm, before: QuotationForm) => !same(form, before);

// POST /api/quotations/{id}/status
// A note is needed for a no, and for a yes after the valid date.
export const answerQuotation = (id: string, status: 'Accepted' | 'Rejected', note = '') => post<void>(`/quotations/${id}/status`, { status, note });

// DELETE /api/quotations/{id}. The API says no when a project was made from it.
export const removeQuotation = (id: string) => remove(`/quotations/${id}`);
