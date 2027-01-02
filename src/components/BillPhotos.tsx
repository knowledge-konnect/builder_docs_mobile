import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Press } from '@/components/Press';
import { SitePicture } from '@/components/SitePicture';
import { text } from '@/en';
import { CameraIcon, ImagesIcon, XIcon } from '@/icons';
import { choosePhotos, takePhoto } from '@/takePhoto';
import { box, colors, space } from '@/theme';

const words = text.billPhoto;
export const mostBillPhotos = 5;

type Picture = { key: string; uri: string };
type Props = { pictures: Picture[]; project?: string; busy?: boolean; add?: (uris: string[]) => void; remove?: (key: string) => void; open?: (key: string) => void };

// Photos of the paper bill of an expense, with buttons to add more
export function BillPhotos({ pictures, project = '', busy = false, add, remove, open }: Props) {
  const left = mostBillPhotos - pictures.length;
  const take = async () => {
    const uri = await takePhoto();
    if (uri) add?.([uri]);
  };
  const choose = async () => {
    const uris = await choosePhotos(left);
    if (uris.length) add?.(uris);
  };
  return (
    <View style={{ gap: space.m }}>
      {pictures.length > 0 && (
        <View style={styles.grid}>
          {pictures.map(({ key, uri }) => (
            <View key={key} style={styles.half}>
              <Press disabled={!open} accessibilityRole="button" accessibilityLabel={words.open} onPress={() => open?.(key)} style={styles.picture}>
                <SitePicture photo={{ id: key, uri, stage: words.title, project }} />
              </Press>
              {remove && (
                <View style={styles.remove}>
                  <IconButton icon={XIcon} color={colors.white} label={words.remove} onPress={() => remove(key)} />
                </View>
              )}
            </View>
          ))}
        </View>
      )}
      {add && left > 0 && (
        <View style={{ flexDirection: 'row', gap: space.m }}>
          <View style={{ flex: 1 }}>
            <Button title={text.photo.camera} kind="small" icon={CameraIcon} busy={busy} onPress={take} />
          </View>
          <View style={{ flex: 1 }}>
            <Button title={text.photo.pictures} kind="small" icon={ImagesIcon} disabled={busy} onPress={choose} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.m },
  half: { width: '48%' },
  picture: { ...box, overflow: 'hidden' },
  remove: { position: 'absolute', top: 6, right: 6, borderRadius: 24, backgroundColor: 'rgba(30, 42, 50, 0.65)', transform: [{ scale: 0.8 }] },
});
