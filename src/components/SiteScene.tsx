import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '@/theme';

const shades = {
  tallFront: ['#FFFFFF', '#F3E6CC'],
  tallSide: ['#E3D2AE', '#C4AC7C'],
  goldFront: ['#E6C588', '#A97F43'],
  goldSide: ['#946F3A', '#5F4723'],
  navyFront: ['#52656F', '#2C3941'],
  navySide: ['#2C3941', '#172127'],
};

// One side of a building: a flat wall with windows, slanted so that two of them make a corner
type Wall = { x: number; y: number; width: number; height: number; slant: number; shade: keyof typeof shades; columns: number; rows: number; window: [width: number, height: number]; step: [x: number, y: number]; from: [x: number, y: number]; light: string; dark: string };
const walls: Wall[] = [
  { x: 66, y: 110, width: 52, height: 200, slant: -0.3, shade: 'navyFront', columns: 2, rows: 4, window: [14, 16], step: [21, 30], from: [9, 20], light: '#F0D7A6', dark: '#73858E' },
  { x: 118, y: 94.4, width: 30, height: 200, slant: 0.35, shade: 'navySide', columns: 1, rows: 4, window: [13, 16], step: [20, 30], from: [9, 20], light: '#C9A15B', dark: '#40515B' },
  { x: 228, y: 96, width: 40, height: 204, slant: -0.3, shade: 'goldSide', columns: 1, rows: 4, window: [14, 17], step: [22, 31], from: [20, 22], light: '#F3DCAE', dark: '#5F4723' },
  { x: 268, y: 84, width: 54, height: 210, slant: 0.35, shade: 'goldFront', columns: 2, rows: 4, window: [15, 17], step: [23, 31], from: [9, 22], light: '#FFF7E4', dark: '#73572D' },
  { x: 142, y: 50, width: 54, height: 266, slant: -0.35, shade: 'tallFront', columns: 2, rows: 6, window: [15, 17], step: [23, 31], from: [9, 22], light: '#C9A15B', dark: '#33454F' },
  { x: 196, y: 31.1, width: 42, height: 266, slant: 0.4, shade: 'tallSide', columns: 2, rows: 6, window: [12, 17], step: [18, 31], from: [6, 22], light: '#8C6B38', dark: '#33454F' },
];

function WallOf({ x, y, width, height, slant, shade, columns, rows, window: [wide, high], step, from, light, dark, id }: Wall & { id: string }) {
  return (
    <G transform={`matrix(1 ${slant} 0 1 ${x} ${y})`}>
      <Path d={`M0 0H${width}V${height}H0Z`} fill={`url(#${id}${shade})`} />
      {Array.from({ length: columns * rows }, (_, i) => {
        const column = i % columns;
        const row = Math.floor(i / columns);
        return <Rect key={i} x={from[0] + column * step[0]} y={from[1] + row * step[1]} width={wide} height={high} fill={(row * 2 + column * 3) % 5 < 3 ? light : dark} />;
      })}
    </G>
  );
}

const Tree = ({ x, size }: { x: number; size: number }) => (
  <G transform={`translate(${x} 250) scale(${size})`}>
    <Path d="M0 0V-26" stroke="#73572D" strokeWidth={4} />
    <Circle cy={-36} r={16} fill={colors.green} />
    <Path d="M0 -52A16 16 0 0 1 0 -20Z" fill="#2E8561" />
  </G>
);

// Three buildings in the evening light, above the login form
export function SiteScene() {
  const id = useId().replace(/\W/g, ''); // two pages can be open at once, and each needs its own colours
  return (
    <Svg width="100%" height="100%" viewBox="0 26 390 224" preserveAspectRatio="xMidYMax meet" style={{ overflow: 'visible' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <RadialGradient id={`${id}glow`}>
          <Stop offset="0" stopColor="#F0D7A6" stopOpacity={0.95} />
          <Stop offset="1" stopColor={colors.lightGold} stopOpacity={0} />
        </RadialGradient>
        {Object.entries(shades).map(([name, [top, bottom]]) => (
          <LinearGradient key={name} id={id + name} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={bottom} />
          </LinearGradient>
        ))}
      </Defs>
      <Ellipse cx={195} cy={250} rx={270} ry={150} fill={`url(#${id}glow)`} />
      <Path d="M34 82a13 13 0 0 1 25 -6a11 11 0 0 1 19 6a8 8 0 0 1 2 15H32a8 8 0 0 1 2 -15zM306 60a13 13 0 0 1 25 -6a11 11 0 0 1 19 6a8 8 0 0 1 2 15H304a8 8 0 0 1 2 -15z" fill={colors.white} opacity={0.25} />
      {walls.map((wall) => (
        <WallOf key={wall.shade} id={id} {...wall} />
      ))}
      <Tree x={40} size={0.95} />
      <Tree x={346} size={0.85} />
    </Svg>
  );
}
