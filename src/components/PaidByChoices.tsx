import type { PaidBy } from '@/api/money';
import { Choices } from '@/components/Choices';
import { text } from '@/en';

const ways: PaidBy[] = ['cash', 'upi', 'bank_transfer', 'cheque'];

export const PaidByChoices = (props: { label: string; value: PaidBy | 'other'; onChange: (value: PaidBy) => void }) => <Choices<PaidBy | 'other'> {...props} onChange={(value) => value !== 'other' && props.onChange(value)} options={ways.map((value) => ({ value, title: text.paidBy[value] }))} />;
