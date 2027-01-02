import { get, put, renameCompany } from '@/api/client';

type Settings = { upi_id: string | null; bank_name: string | null; account_name: string | null; account_number: string | null; ifsc: string | null; default_terms: string | null; default_validity_days: number | null; city: string | null; state: string | null; show_bank_on_pdf: boolean | null; enabled_business_models: string[] | null };
type Row = { id: string; name: string; address: string | null; phone: string | null; email: string | null; gst_number: string | null; pan_number: string | null; logo_url: string | null; company_settings: Settings | Settings[] | null };
export type Company = Omit<Row, 'company_settings'> & Partial<Settings>;

// GET /api/company, with the settings of the website's Settings page
export async function getCompany(): Promise<Company> {
  const { company } = await get<{ company: Row }>('/company');
  const { company_settings, ...rest } = company;
  return { ...[company_settings].flat()[0], ...rest };
}

export type CompanyDetails = { name: string; phone: string; email: string; address: string; gst_number: string; upi_id: string; bank_name: string; account_name: string; account_number: string; ifsc: string; logo_url: string; city: string; state: string };

// PUT /api/company/{id}. The API replaces every setting, so this sends back what the website has saved too.
export async function saveCompany(details: CompanyDetails, showBank: boolean) {
  const saved = await getCompany();
  const changes = Object.fromEntries(Object.entries(details).map(([name, value]) => [name, value.trim() || null]));
  await put<void>(`/company/${saved.id}`, { ...saved, ...changes, city: details.city.trim(), state: details.state.trim(), show_bank_on_pdf: showBank });
  renameCompany(details.name.trim());
}
