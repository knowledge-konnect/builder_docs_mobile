import { Image } from 'expo-image';
import { View } from 'react-native';
import type { Photo } from '@/api/photos';
import { text } from '@/en';
import { colors } from '@/theme';

// A site photo. One from the server is kept on the phone by its id, because its address changes each time.
export function SitePicture({ photo: { id, uri, stage, project } }: { photo: Pick<Photo, 'uri' | 'stage' | 'project'> & { id?: string } }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={text.photo.of(stage, project)} style={{ width: '100%', aspectRatio: 1.6, overflow: 'hidden', backgroundColor: colors.line }}>
      <Image source={{ uri, cacheKey: id && uri.startsWith('http') ? id : undefined }} recyclingKey={id} contentFit="cover" transition={200} style={{ width: '100%', height: '100%' }} />
    </View>
  );
}
