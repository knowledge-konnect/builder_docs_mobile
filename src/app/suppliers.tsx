import { getSuppliers } from '@/api/people';
import { PeopleScreen } from '@/components/PeopleScreen';
import { text } from '@/en';

export default function Suppliers() {
  return <PeopleScreen title={text.more.suppliers.title} type="supplier" get={getSuppliers} />;
}
