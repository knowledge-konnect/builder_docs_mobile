import { Image, View } from 'react-native';
import type { Photo } from '@/api/photos';
import { text } from '@/en';
import { colors } from '@/theme';

// A site photo
export function SitePicture({ photo: { uri, stage, project } }: { photo: Pick<Photo, 'uri' | 'stage' | 'project'> }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={text.photo.of(stage, project)} style={{ width: '100%', aspectRatio: 1.6, overflow: 'hidden', backgroundColor: colors.line }}>
      <Image source={{ uri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
    </View>
  );
}
