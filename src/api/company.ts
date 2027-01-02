import { forgetRecent, get, put, renameCompany } from '@/api/client';
import { type BusinessModel, businessModels } from '@/businessModels';
import { changes } from '@/changes';
import { newId } from '@/newId';

type Settings = {
  tagline: string | null;
  contact_person: string | null;
  upi_id: string | null;
  bank_name: string | null;
  account_name: string | null;
  account_number: string | null;
  ifsc: string | null;
  branch: string | null;
  authorized_person: string | null;
  designation: string | null;
  signature_url: string | null;
  quotation_prefix: string | null;
  booking_prefix: string | null;
  default_terms: string | null;
  default_validity_days: number | null;
  default_tax_name: string | null;
  default_tax_rate: number | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  show_bank_on_pdf: boolean | null;
  enabled_business_models: BusinessModel[] | null;
};
type Row = { id: string; name: string; address: string | null; phone: string | null; email: string | null; website: string | null; gst_number: string | null; pan_number: string | null; logo_url: string | null; company_settings: Settings | Settings[] | null };
export type Company = Omit<Row, 'company_settings'> & Partial<Settings>;

// GET /api/company, with the settings of the website's Settings page
export async function getCompany(): Promise<Company> {
  const { company } = await get<{ company: Row }>('/company');
  const { company_settings, ...rest } = company;
  return { ...[company_settings].flat()[0], ...rest };
}

export type PdfDetail = 'logo' | 'gst' | 'address' | 'pay' | 'showPay' | 'sign';

// What quotation and invoice PDFs still miss of the company, the same as on the website
export async function getMissing(): Promise<PdfDetail[]> {
  const one = await getCompany();
  const pays = !!one.upi_id || !!one.account_number;
  const missing = { logo: !one.logo_url, gst: !one.gst_number, address: !one.address, pay: !pays, showPay: pays && !one.show_bank_on_pdf, sign: !one.signature_url };
  return (Object.keys(missing) as PdfDetail[]).filter((name) => missing[name]);
}

// The website's own terms, for a company that has not saved any
const usualTerms = [
  'This quotation is valid for 30 days from the quotation date. Rates are subject to revision after the validity period.',
  'Payments shall be made as per the agreed payment schedule. Applicable taxes shall be paid extra as per government rules.',
  'Any work outside the approved scope, or changes requested after work commences, will be charged additionally at mutually agreed rates.',
  'Quoted rates are based on prevailing material prices. Significant variations in material cost may be adjusted as mutually agreed.',
  'The client shall provide clear site access, approved drawings, and necessary permissions to avoid delays.',
];

// The website keeps the company's terms as text
export function readTerms(saved?: string | null): string[] {
  if (!saved) return usualTerms;
  try {
    const terms: unknown = JSON.parse(saved);
    return Array.isArray(terms) ? terms.map((one) => String(one?.text ?? '')).filter(Boolean) : usualTerms;
  } catch {
    return usualTerms;
  }
}

const textNames = ['name', 'phone', 'email', 'website', 'address', 'gst_number', 'pan_number', 'logo_url', 'tagline', 'contact_person', 'city', 'state', 'pincode', 'upi_id', 'bank_name', 'account_name', 'account_number', 'ifsc', 'branch', 'authorized_person', 'designation', 'signature_url', 'quotation_prefix', 'booking_prefix', 'default_tax_name'] as const;
export type TextName = (typeof textNames)[number];
export type CompanyForm = Record<TextName, string> & { showBank: boolean; validDays: number; taxRate: number; models: BusinessModel[]; terms: string }; // terms: one on each line

// What the website shows until something else is saved
const usual: Partial<Record<TextName, string>> = { state: 'Andhra Pradesh', designation: 'Authorized Signatory', default_tax_name: 'GST', quotation_prefix: 'DOC/QTN', booking_prefix: 'DOC/RCP' };

export const toCompanyForm = (company: Company): CompanyForm => ({
  ...(Object.fromEntries(textNames.map((name) => [name, company[name] ?? usual[name] ?? ''])) as Record<TextName, string>),
  showBank: company.show_bank_on_pdf ?? false,
  validDays: company.default_validity_days ?? 30,
  taxRate: Number(company.default_tax_rate ?? 0),
  models: company.enabled_business_models?.length ? company.enabled_business_models : [...businessModels],
  terms: readTerms(company.default_terms).join('\n'),
});

const toBody = (form: CompanyForm) => ({
  ...(Object.fromEntries(textNames.map((name) => [name, form[name].trim()])) as Record<TextName, string>),
  show_bank_on_pdf: form.showBank,
  default_validity_days: form.validDays,
  default_tax_rate: form.taxRate,
  enabled_business_models: businessModels.filter((one) => form.models.includes(one)).join(),
  default_terms: form.terms,
});

// PUT /api/company/{id}. The API replaces every setting, so this sends what is saved now with the changes of this form.
export async function saveCompany(before: CompanyForm, now: CompanyForm) {
  forgetRecent();
  const saved = await getCompany();
  const { enabled_business_models, default_terms, ...changed } = changes(toBody(before), toBody(now));
  const lines = default_terms?.split('\n').map((one) => one.trim()).filter(Boolean);
  await put<void>(`/company/${saved.id}`, {
    ...saved,
    ...changed,
    ...(enabled_business_models && { enabled_business_models: enabled_business_models.split(',') }),
    ...(lines && { default_terms: JSON.stringify(lines.map((line, i) => ({ id: newId(), text: line, displayOrder: i }))) }),
  });
  renameCompany(now.name.trim());
}
