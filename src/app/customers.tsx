import { getCustomers } from '@/api/people';
import { PeopleScreen } from '@/components/PeopleScreen';
import { text } from '@/en';

export default function Customers() {
  return <PeopleScreen title={text.more.customers.title} type="customer" get={getCustomers} />;
}
