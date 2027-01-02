import { View } from 'react-native';
import type { BookingState } from '@/api/flats';
import type { OrderState } from '@/api/orders';
import { Text } from '@/components/Text';
import { radius, space, status } from '@/theme';

export type Tone = keyof typeof status;
export const bookingTones: Record<BookingState, Tone> = { Draft: 'plain', Confirmed: 'good', Completed: 'good', Cancelled: 'late' };
export const orderTones: Record<OrderState, Tone> = { draft: 'plain', approved: 'soon', closed: 'good', cancelled: 'late' };

// A short state in colour: green is fine, yellow is soon or partly, red is late
export function Pill({ title, tone }: { title: string; tone: Tone }) {
  return (
    <View style={{ alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 8, paddingRight: 10, paddingVertical: 2, borderRadius: radius.l, backgroundColor: status[tone].back }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: status[tone].text }} />
      <Text size="small" maxFontSizeMultiplier={1.1} color={status[tone].text}>
        {title}
      </Text>
    </View>
  );
}
