import { Share, View } from 'react-native';
import type { Invite } from '@/api/access';
import { me } from '@/api/account';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { openWhatsApp } from '@/contact';
import { dayOf } from '@/dates';
import { text } from '@/en';
import { dayWithYear } from '@/format';
import { WhatsappLogoIcon } from '@/icons';
import { colors, space } from '@/theme';

const words = text.access;

// An invitation link, ready to send
export function InviteLink({ invite: { name, email, phone, kind, link, until } }: { invite: Invite }) {
  const day = dayWithYear(dayOf(until));
  const message = words.message(name, me()?.company ?? '', kind, link, email, day);
  return (
    <View style={{ gap: space.l, paddingVertical: space.m }}>
      <Text color={colors.muted}>{words.linkNote(email, day)}</Text>
      <Text selectable numberOfLines={2} color={colors.primaryText}>
        {link}
      </Text>
      <Button title={words.send} kind="whatsapp" icon={WhatsappLogoIcon} onPress={() => openWhatsApp(message, phone)} />
      <Button title={words.other} kind="link" onPress={() => void Share.share({ message }).catch(() => {})} />
    </View>
  );
}
