import { getInvestors } from '@/api/people';
import { PeopleScreen } from '@/components/PeopleScreen';
import { text } from '@/en';

export default function Investors() {
  return <PeopleScreen title={text.more.investors.title} type="investor" get={getInvestors} />;
}
