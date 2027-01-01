import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { BuilderArt } from '@/components/Builder';
import { colors, fonts } from '@/theme';

const windows = [0, 1, 2, 3].flatMap((i) => [0, 1].map((floor) => ({ x: 74 + i * 33, y: 166 + floor * 38, on: (i + floor) % 3 !== 1 })));
// The town behind: x, width, height
const town = [[-60, 46, 70], [-10, 30, 104], [24, 30, 58], [262, 26, 76], [330, 34, 112], [368, 44, 66], [416, 30, 92]];
const stars = [[30, -60], [96, -24], [168, -76], [236, -40], [330, -66], [370, -14], [20, 14], [250, -100], [120, -120]];

const Tree = ({ x, size = 1 }: { x: number; size?: number }) => (
  <G transform={`translate(${x} 249) scale(${size})`}>
    <Path d="M-2 0V-22H2V0z" fill="#73572D" />
    <Circle cy={-32} r={15} fill={colors.green} />
    <Circle cx={-9} cy={-24} r={10} fill={colors.green} />
    <Circle cx={9} cy={-24} r={10} fill="#2E8561" />
  </G>
);

// A house being built in the evening, for the login screen. The crane brings the name board and the builder shows his bill.
export function SiteScene() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 390 253" preserveAspectRatio="xMidYMax meet" style={{ overflow: 'visible' }} accessibilityLabel="BuilderDocs">
      <Defs>
        <RadialGradient id="glow">
          <Stop offset="0" stopColor={colors.lightGold} stopOpacity={0.5} />
          <Stop offset="1" stopColor={colors.lightGold} stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* evening sky and the town */}
      {stars.map(([x, y]) => (
        <Circle key={`${x} ${y}`} cx={x} cy={y} r={1.5} fill={colors.onNavy} opacity={0.7} />
      ))}
      <Circle cx={60} cy={150} r={170} fill="url(#glow)" />
      <Circle cx={60} cy={120} r={34} fill={colors.lightGold} />
      <G fill={colors.onNavy} opacity={0.16}>
        <Path d="M-14 66a14 14 0 0 1 26 -6a11 11 0 0 1 20 6a8 8 0 0 1 2 16H-16a8 8 0 0 1 2 -16zM336 92a12 12 0 0 1 23 -5a9 9 0 0 1 17 5a7 7 0 0 1 2 14H334a7 7 0 0 1 2 -14z" />
      </G>
      {town.map(([x, wide, high]) => (
        <G key={x}>
          <Rect x={x} y={250 - high} width={wide} height={high} fill="#3B4C56" />
          {[0, 1, 2].map((row) => high > 64 + row * 16 && <Rect key={row} x={x + (row % 2 ? 8 : wide - 14)} y={260 - high + row * 16} width={6} height={8} fill={colors.lightGold} opacity={0.75} />)}
        </G>
      ))}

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
      <Path d="M186 152H216V250H186z" fill={colors.border} opacity={0.55} />
      <Path d="M50 150H222V158H50zM56 194H216V198H56z" fill={colors.border} />
      {windows.map(({ x, y, on }) => (
        <Rect key={`${x} ${y}`} x={x} y={y} width={22} height={22} rx={2} fill={on ? colors.lightGold : colors.dot} />
      ))}

      {/* scaffold */}
      <Path d="M228 250V140M252 250V140M228 168H252M228 196H252M228 224H252M228 224L252 196M228 196L252 168" stroke={colors.dot} strokeWidth={2.5} fill="none" />

      <Tree x={30} />
      <Tree x={6} size={0.75} />
      <Tree x={384} size={0.9} />

      {/* sand and bricks */}
      <Path d="M322 250Q344 214 368 250z" fill="#D9B26B" />
      <G fill="#B5643C" stroke={colors.navy} strokeWidth={1}>
        <Path d="M36 240h12v9h-12zM48 240h12v9h-12zM42 231h12v9h-12z" />
      </G>

      <G transform="translate(196 116) scale(0.3)">
        <BuilderArt />
      </G>

      <Rect x={-300} y={249} width={990} height={4} fill={colors.primary} />
    </Svg>
  );
}
