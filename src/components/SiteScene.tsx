import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { BuilderArt } from '@/components/Builder';
import { colors, fonts } from '@/theme';

const windows = [0, 1, 2, 3].flatMap((i) => [0, 1].map((floor) => ({ x: 74 + i * 33, y: 166 + floor * 38, on: (i + floor) % 3 !== 1 })));

// A house being built, for the login screen. The crane brings the name board and the builder shows his bill.
export function SiteScene() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 390 253" preserveAspectRatio="xMidYMax meet" accessibilityLabel="BuilderDocs">
      <Circle cx={52} cy={66} r={24} fill={colors.lightGold} />
      <Path d="M0 250V204H34V182H56V250zM336 250V190H362V212H390V250z" fill={colors.navySoft} />

      {/* crane */}
      <G stroke={colors.lightGold} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" fill="none">
        <Path d="M300 250V34M314 250V34M300 34L307 14L314 34" />
        <Path d="M132 34H350M132 34L307 14L350 34" strokeWidth={3} />
        <Path d="M300 250L314 226L300 202L314 178L300 154L314 130L300 106L314 82L300 58L314 34" strokeWidth={2} />
        <Path d="M190 34V58M190 58L142 74M190 58L238 74" strokeWidth={2} />
      </G>
      <Rect x={334} y={34} width={20} height={18} rx={2} fill={colors.primary} />
      <Rect x={296} y={248} width={22} height={4} fill={colors.lightGold} />

      {/* name board */}
      <Rect x={112} y={74} width={156} height={38} rx={8} fill={colors.white} />
      <SvgText x={190} y={100} textAnchor="middle" fontFamily={fonts.heading} fontSize={20} fill={colors.navy}>
        BuilderDocs
      </SvgText>

      {/* two floors done, the third going up */}
      <Path d="M70 154V130M84 154V134M128 154V130M142 154V134M186 154V130M200 154V134" stroke={colors.primary} strokeWidth={2.5} />
      <Rect x={56} y={152} width={160} height={98} fill={colors.page} />
      <Path d="M50 150H222V158H50zM56 194H216V198H56z" fill={colors.border} />
      {windows.map(({ x, y, on }) => (
        <Rect key={`${x} ${y}`} x={x} y={y} width={22} height={22} rx={2} fill={on ? colors.lightGold : colors.dot} />
      ))}

      {/* scaffold */}
      <Path d="M228 250V140M252 250V140M228 168H252M228 196H252M228 224H252M228 224L252 196M228 196L252 168" stroke={colors.dot} strokeWidth={2.5} fill="none" />

      <G transform="translate(200 124) scale(0.28)">
        <BuilderArt />
      </G>

      <Rect x={-300} y={249} width={990} height={4} fill={colors.primary} />
    </Svg>
  );
}
