import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { getHidden, type PersonType } from '@/api/people';
import { PeopleScreen } from '@/components/PeopleScreen';
import { text } from '@/en';

const titles = { customer: text.more.customers.title, supplier: text.more.suppliers.title, investor: text.more.investors.title };

// The customers, suppliers or investors that are hidden
export default function Hidden() {
  const { type = 'customer' } = useLocalSearchParams<{ type?: PersonType }>();
  return <PeopleScreen hidden title={titles[type]} type={type} get={useCallback(() => getHidden(type), [type])} />;
}
