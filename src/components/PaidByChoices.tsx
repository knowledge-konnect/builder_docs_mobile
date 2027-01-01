import type { PaidBy } from '@/api/money';
import { Choices } from '@/components/Choices';
import { text } from '@/en';

const ways: PaidBy[] = ['cash', 'upi', 'bank_transfer', 'cheque'];

export const PaidByChoices = (props: { label: string; value: PaidBy; onChange: (value: PaidBy) => void }) => <Choices {...props} options={ways.map((value) => ({ value, title: text.paidBy[value] }))} />;
