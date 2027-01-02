import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { text } from '@/en';
import { colors, space } from '@/theme';
import type { Saving } from '@/useSave';

type Props = { saving: Saving; title: string; missing?: string | false; onMissing?: () => void; onPress: () => void; another?: () => void };

// missing says what is not filled in yet, in place of the title. onMissing opens that field, when the form can.
// another saves too, and then opens the form again for the next one
export function SaveFooter({ saving, title, missing, onMissing, onPress, another }: Props) {
  return (
    <View style={{ gap: space.s }}>
      {saving.problem !== '' && (
        <Text color={colors.red} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
          {saving.problem}
        </Text>
      )}
      {missing && onMissing ? <Button title={missing} kind="missing" onPress={onMissing} /> : <Button title={missing || title} disabled={!!missing} busy={saving.busy} onPress={onPress} />}
      {another && !missing && <Button title={text.saveAnother} kind="link" disabled={saving.busy} onPress={another} />}
    </View>
  );
}
