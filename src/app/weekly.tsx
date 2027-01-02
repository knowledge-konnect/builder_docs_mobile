import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { getWeekly, sharePhotos } from '@/api/weekly';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { openWhatsApp } from '@/contact';
import { text } from '@/en';
import { CheckCircleIcon, ShareNetworkIcon, WhatsappLogoIcon } from '@/icons';
import { colors, radius, space } from '@/theme';
import { shareFile } from '@/sharePdf';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.weekly;

// The week's news for the customer. The builder reads it, changes it, and sends it on WhatsApp.
export default function WeeklyUpdate() {
  const { project } = useLocalSearchParams<{ project: string }>();
  const { data, failed, load } = useLoad(useCallback(() => getWeekly(project), [project]));
  const [typed, setTyped] = useState<string>();
  const [picked, setPicked] = useState<string[]>();
  const saving = useSave();
  const pdf = useSave();
  if (!data || failed) return <Loading failed={failed} retry={load} />;

  const message = typed ?? data.message;
  const chosen = picked ?? data.photos.slice(0, 4).map((one) => one.id);
  const phone = data.customer?.mobile.replace(/\D/g, '').slice(-10);
  const send = () =>
    saving.run(
      async () => {
        if (chosen.length > 0) await sharePhotos(project, chosen);
      },
      () => {
        openWhatsApp(message, phone);
        router.back();
      },
    );
  return (
    <Screen
      header={<TopBar title={words.title} note={data.customer?.name} />}
      footer={
        <View style={{ gap: space.s }}>
          {saving.problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite">
              {saving.problem}
            </Text>
          )}
          {pdf.problem !== '' && (
            <Text color={colors.red} accessibilityLiveRegion="polite">
              {pdf.problem}
            </Text>
          )}
          <Button title={words.pdf} kind="outline" icon={ShareNetworkIcon} busy={pdf.busy} disabled={saving.busy} onPress={() => pdf.run(() => shareFile(`/projects/${project}/progress-pdf?photos=${chosen.join(',')}`, words.pdfName, 'pdf'), pdf.stop, text.report.failed)} />
          <Button title={words.send} kind="whatsapp" icon={WhatsappLogoIcon} busy={saving.busy} disabled={!message.trim()} onPress={send} />
        </View>
      }
    >
      <Field label={words.message} value={message} onChangeText={setTyped} multiline />
      <Section title={words.photos}>
        {data.photos.length === 0 && <Text color={colors.muted}>{words.noPhotos}</Text>}
        <View style={styles.photos}>
          {data.photos.map(({ id, stage, note, photoUrl }) => {
            const on = chosen.includes(id);
            return (
              <Pressable
                key={id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={note || stage || text.photo.other}
                onPress={() => setPicked(on ? chosen.filter((one) => one !== id) : [...chosen, id])}
                style={[styles.photo, { borderColor: on ? colors.primary : colors.border, opacity: on ? 1 : 0.6 }]}
              >
                <Image source={{ uri: photoUrl, cacheKey: id }} contentFit="cover" style={{ flex: 1 }} />
                {on && (
                  <View style={styles.tick}>
                    <CheckCircleIcon size={24} color={colors.primary} weight="fill" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
        {data.photos.length > 0 && (
          <Text size="small" color={colors.muted}>
            {data.canOpen ? words.onPage : words.notInvited}
          </Text>
        )}
        {!data.canOpen && <Button title={words.invite} kind="small" onPress={() => router.push(`/invite?project=${project}&kind=customer`)} />}
        <Text size="small" color={colors.muted}>
          {words.pdfNote}
        </Text>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  photo: { width: 96, height: 96, borderWidth: 3, borderRadius: radius.m, overflow: 'hidden' },
  tick: { position: 'absolute', top: 2, right: 2, borderRadius: 12, backgroundColor: colors.card },
});
