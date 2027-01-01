import { get } from '@/api/client';

type Settings = { upi_id: string | null; bank_name: string | null; account_name: string | null; account_number: string | null; ifsc: string | null; default_terms: string | null; default_validity_days: number | null };
type Row = { id: string; name: string; address: string | null; phone: string | null; email: string | null; gst_number: string | null; logo_url: string | null; company_settings: Settings | Settings[] | null };
export type Company = Omit<Row, 'company_settings'> & Partial<Settings>;

// GET /api/company, with the settings of the website's Settings page
export async function getCompany(): Promise<Company> {
  const { company } = await get<{ company: Row }>('/company');
  const { company_settings, ...rest } = company;
  return { ...[company_settings].flat()[0], ...rest };
}
