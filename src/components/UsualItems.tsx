import { View } from 'react-native';
import { Chips } from '@/components/Points';
import { rupees } from '@/format';
import { findItems, type Item, type ItemList } from '@/recent';

const titleOf = ({ name, unit, rate }: Item) => `${name}, ${[rupees(rate), unit].filter(Boolean).join(' / ')}`;

// Items used before. A tap fills in the name, unit and rate.
export function UsualItems({ list, typed, onPress }: { list: ItemList; typed: string; onPress: (item: Item) => void }) {
  const found = findItems(list, typed);
  if (!found.length) return null;
  return (
    <View style={{ marginHorizontal: -16, marginBottom: -16 }}>
      <Chips titles={found.map(titleOf)} onPress={(title) => onPress(found.find((one) => titleOf(one) === title)!)} />
    </View>
  );
}
