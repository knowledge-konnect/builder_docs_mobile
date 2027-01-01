import type { InvoiceState } from '@/api/invoices';
import { Pill } from '@/components/Pill';
import { text } from '@/en';

const tones = { draft: 'plain', cancelled: 'plain', paid: 'good', part_paid: 'soon', late: 'late', unpaid: 'soon' } as const;

export const InvoicePill = ({ state }: { state: InvoiceState }) => <Pill title={text.invoice.state[state]} tone={tones[state]} />;
