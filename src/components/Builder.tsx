import Svg, { G, Path } from 'react-native-svg';

// The BuilderDocs builder with his bill, the same drawing as the app icon. Fills a 512 by 512 box.
export const BuilderArt = () => (
  <G>
    <Path d="M172 196H340V258A84 84 0 0 1 172 258Z" fill="#C98E62" />
    <Path d="M172 212A25 25 0 0 0 172 262ZM340 212A25 25 0 0 1 340 262Z" fill="#B57B50" />
    <Path d="M206 245a14 14 0 1 0 28 0a14 14 0 1 0 -28 0ZM278 245a14 14 0 1 0 28 0a14 14 0 1 0 -28 0Z" fill="#1E2A32" />
    <Path d="M256 276C236 260 206 268 192 294C220 305 244 300 256 289C268 300 292 305 320 294C306 268 276 260 256 276Z" fill="#1E2A32" />
    <Path d="M152 196C152 118 198 70 256 70S360 118 360 196Z" fill="#F2B544" />
    <Path d="M294 78C336 96 360 138 360 196H326C326 146 316 106 294 78Z" fill="#C98A1E" opacity={0.45} />
    <Path d="M184 176C186 142 198 118 216 104" stroke="#FFE3A0" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M232 74Q232 58 248 58H264Q280 58 280 74V150Q280 160 270 160H242Q232 160 232 150Z" fill="#FFFDF8" />
    <Path d="M140 186H372A16 16 0 0 1 372 218H140A16 16 0 0 1 140 186Z" fill="#F2B544" />
    <Path d="M138 212H374Q362 226 348 226H164Q150 226 138 212Z" fill="#C98A1E" />
    <Path d="M138 312H374V450L344.500 430L315 450L285.500 430L256 450L226.500 430L197 450L167.500 430L138 450Z" fill="#FFFDF8" />
    <Path d="M168 338H212M168 356H212M168 338H182A17.500 17.500 0 0 1 182 373H168L200 410" stroke="#27835D" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M240 346H344M240 384H344" stroke="#1E2A32" strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M124 350Q124 332 142 332H158V376H142Q124 376 124 358ZM388 350Q388 332 370 332H354V376H370Q388 376 388 358Z" fill="#C98E62" />
  </G>
);

// On its own, without words for screen readers because the text beside it says what matters
export const Builder = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="52 48 408 408" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <BuilderArt />
  </Svg>
);
