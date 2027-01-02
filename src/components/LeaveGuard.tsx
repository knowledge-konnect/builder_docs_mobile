import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { text } from '@/en';
import { space } from '@/theme';

// Asks before Back throws away what was typed. With back, Back goes one step back in the form instead.
// left is called when the person leaves without saving.
export function LeaveGuard({ when, back, left }: { when: boolean; back?: () => void; left?: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [leave, setLeave] = useState<() => void>();
  usePreventRemove((when || !!back) && !leaving, ({ repeat }) => (back ? back() : setLeave(() => repeat)));

  const stay = () => setLeave(undefined);
  return (
    <Sheet title={text.leave.title} open={!!leave} close={stay}>
      <View style={{ gap: space.m, paddingTop: space.s }}>
        <Button title={text.leave.stay} onPress={stay} />
        <Button
          title={text.leave.go}
          kind="danger"
          onPress={() => {
            setLeaving(true);
            left?.();
            stay();
            leave?.();
          }}
        />
      </View>
    </Sheet>
  );
}
