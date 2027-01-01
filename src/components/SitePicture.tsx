import { Image, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import type { Photo } from '@/api/photos';
import { text } from '@/en';

// A site photo. The sample data has no real photos, so those show a drawing.
export function SitePicture({ photo: { uri, stage, project } }: { photo: Pick<Photo, 'uri' | 'stage' | 'project'> }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={text.photo.of(stage, project)} style={{ width: '100%', aspectRatio: 1.6, overflow: 'hidden' }}>
      {uri ? <Image source={{ uri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : stage === 'Plastering' ? <Wall /> : <Slab />}
    </View>
  );
}

const Slab = () => (
  <Svg width="100%" height="100%" viewBox="0 0 168 105" preserveAspectRatio="xMidYMid slice">
    <Rect width="168" height="105" fill="#D5E0E6" />
    <Path d="M0 84H168V105H0Z" fill="#C9B48F" />
    <Path d="M26 44H142V52H26Z" fill="#8F8A80" />
    <Path d="M32 52H39V84H32ZM64 52H71V84H64ZM97 52H104V84H97ZM129 52H136V84H129Z" fill="#A9A397" />
    <Path d="M34 44V28M44 44V30M66 44V28M76 44V30M99 44V28M109 44V30M131 44V28" stroke="#8C5A3A" strokeWidth="2" />
    <Path d="M50 84V52M84 84V52M117 84V52" stroke="#B98A4A" strokeWidth="2.5" />
  </Svg>
);

const Wall = () => (
  <Svg width="100%" height="100%" viewBox="0 0 168 105" preserveAspectRatio="xMidYMid slice">
    <Rect width="168" height="105" fill="#D5E0E6" />
    <Path d="M0 88H168V105H0Z" fill="#C9B48F" />
    <Path d="M22 26H146V88H22Z" fill="#CFC9BC" />
    <Path d="M92 26H146V88H92Z" fill="#B5714F" />
    <Path d="M92 36H146M92 46H146M92 56H146M92 66H146M92 76H146M104 26V36M124 26V36M114 36V46M134 36V46M104 46V56M124 46V56M114 56V66M134 56V66M104 66V76M124 66V76" stroke="#D9B39C" strokeWidth="1.5" />
    <Path d="M40 42H66V88H40Z" fill="#66717A" />
  </Svg>
);
