import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { IconButton } from '@/components/IconButton';
import { List } from '@/components/List';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { DotsThreeVerticalIcon, type Icon } from '@/icons';
import { colors, space } from '@/theme';
import { useSave } from '@/useSave';

// ask is for something that needs a second look: it says what happens, and can need a reason. safe has no red button.
type Ask = { title: string; note: string; button: string; safe?: boolean; reason?: boolean; run: (reason: string) => Promise<unknown>; done: () => void };
export type MenuItem = { title: string; note?: string; icon: Icon; onPress?: () => void; ask?: Ask };

// The three dots at the top right of a page: edit, cancel and the like
export function Menu({ items, note }: { items: MenuItem[]; note?: string }) {
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<Ask>();
  const [reason, setReason] = useState('');
  const saving = useSave();
  const close = () => {
    setOpen(false);
    setAsk(undefined);
    setReason('');
    saving.stop();
  };
  return (
    <>
      <IconButton icon={DotsThreeVerticalIcon} color={colors.white} label={text.menu} onPress={() => setOpen(true)} />
      <Sheet title={ask?.title ?? text.menu} open={open} close={close}>
        {ask ? (
          <View style={{ gap: space.l, paddingVertical: space.m }}>
            <Text color={colors.muted}>{ask.note}</Text>
            {ask.reason && <Field label={text.reason} placeholder={text.reasonExample} value={reason} onChangeText={setReason} maxLength={200} />}
            {saving.problem !== '' && (
              <Text color={colors.red} accessibilityLiveRegion="polite">
                {saving.problem}
              </Text>
            )}
            <Button
              title={ask.button}
              kind={ask.safe ? 'main' : 'danger'}
              disabled={ask.reason && !reason.trim()}
              busy={saving.busy}
              onPress={() =>
                saving.run(
                  () => ask.run(reason.trim()),
                  () => {
                    close();
                    ask.done();
                  },
                )
              }
            />
          </View>
        ) : (
          <View style={{ gap: space.m, paddingVertical: space.m }}>
            <List
              rows={items.map(({ title, note: rowNote, icon, onPress, ask: asks }) => ({
                key: title,
                title,
                note: rowNote,
                icon,
                onPress: () => {
                  if (asks) return setAsk(asks);
                  close();
                  onPress?.();
                },
              }))}
            />
            {note && (
              <Text size="small" color={colors.muted}>
                {note}
              </Text>
            )}
          </View>
        )}
      </Sheet>
    </>
  );
}
