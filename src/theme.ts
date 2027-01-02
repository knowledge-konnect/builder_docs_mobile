// Same colours as the BuilderDocs web app (src/index.css there)
export const colors = {
  page: '#FAF8F4',
  card: '#FFFFFF',
  border: '#D8D2C4',
  line: '#ECE8DF', // between rows, behind a progress bar, and while a page loads
  fieldBorder: '#928D80',
  placeholder: '#6F6B61',
  text: '#1E2A32',
  muted: '#5E6870',
  white: '#FFFFFF',
  navy: '#1E2A32', // top of every screen
  navySoft: '#2C3941', // boxes on navy
  onNavy: '#D8D2C4', // quiet words on navy
  primary: '#8C6B38', // main buttons and progress
  primaryText: '#73572D', // links and icons
  soft: '#F3EFE7', // behind icons
  lightGold: '#C9A15B',
  nameGold: '#D9B877', // Docs in the name, on navy
  dot: '#A69E8E',
  green: '#226C4E',
  amber: '#79500F',
  red: '#973A3A',
  chartIn: '#27835D', // bars: money in and money out. Also different for colour-blind people.
  chartOut: '#B98A3E',
};

export const status = {
  good: { text: colors.green, back: '#EAF4EE' },
  soon: { text: colors.amber, back: '#F8F0E1' },
  late: { text: colors.red, back: '#F8EDED' },
  plain: { text: colors.muted, back: '#F1EEE7' },
};

export const gradients = {
  navy: 'linear-gradient(180deg, #172127 0%, #1E2A32 30%, #33454F 60%, #8C6B38 100%)', // behind the login picture
  home: 'linear-gradient(180deg, #1E2A32 20%, #33454F 100%)', // starts in the colour behind the clock
};

export const space = { xs: 4, s: 8, m: 12, l: 20, xl: 32 };

export const maxWidth = 600; // on a tablet the screens stay in the middle

export const radius = { s: 8, m: 12, l: 18 };

// A white box on the page
export const box = {
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: radius.l,
  backgroundColor: colors.card,
};

export const fonts = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heading: 'Manrope_800ExtraBold',
};
