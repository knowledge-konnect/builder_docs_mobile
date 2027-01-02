import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Photo } from '@/api/photos';
import { Button } from '@/components/Button';
import { PhotoView } from '@/components/PhotoView';
import { Pill } from '@/components/Pill';
import { SitePicture } from '@/components/SitePicture';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { when } from '@/format';
import { box, colors, space } from '@/theme';

// One site photo with its words beside it. onRetry shows if it was sent, and sends a failed one again.
// onShare is for the owner: shows the photo to the customer, or hides it.
export function PhotoRow({ photo, title, onRetry, onDelete, onShare, busy = false }: { photo: Photo; title: string; onRetry?: () => void; onDelete?: () => void; onShare?: () => void; busy?: boolean }) {
  const failed = photo.state === 'failed';
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={text.photo.open} onPress={() => setOpen(true)} style={({ pressed }) => [{ width: 144 }, pressed && { opacity: 0.8 }]}>
          <SitePicture photo={photo} />
        </Pressable>
        <View style={styles.words}>
          <Text size="strong" numberOfLines={2}>
            {title}
          </Text>
          <Text size="small" color={colors.muted}>
            {[onRetry ? photo.stage : photo.by, when(photo.at)].join(', ')}
          </Text>
          {onShare && photo.shared && <Pill title={text.customerSees} tone="good" />}
          {onRetry && <Pill title={failed ? text.updates.failed : text.updates.sent} tone={failed ? 'late' : 'good'} />}
        </View>
      </View>
      {onShare && photo.shared !== undefined && (
        <View style={styles.again}>
          <Button title={photo.shared ? text.hide : text.show} kind="link" busy={busy} onPress={onShare} />
        </View>
      )}
      {failed && onRetry && (
        <View style={[styles.again, { flexDirection: 'row' }]}>
          <View style={{ flex: 1 }}>
            <Button title={text.tryAgain} kind="link" onPress={onRetry} />
          </View>
          {onDelete && (
            <View style={{ flex: 1 }}>
              <Button title={text.photo.delete} kind="link" onPress={onDelete} />
            </View>
          )}
        </View>
      )}
      <PhotoView photo={open ? photo : undefined} close={() => setOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { ...box, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1, gap: 2, paddingHorizontal: space.m, paddingVertical: space.s },
  again: { borderTopWidth: 1, borderColor: colors.line },
});
