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
};

export const space = { xs: 4, s: 8, m: 12, l: 20, xl: 24 };
export const lift = { card: '0 1px 2px rgba(30, 42, 50, 0.04), 0 4px 14px rgba(30, 42, 50, 0.05)', high: '0 2px 4px rgba(30, 42, 50, 0.05), 0 14px 32px rgba(30, 42, 50, 0.12)', gold: '0 1px 2px rgba(115, 87, 45, 0.25), 0 6px 16px rgba(140, 107, 56, 0.22)' };

export const maxWidth = 600; // on a tablet the screens stay in the middle

export const radius = { s: 10, m: 16, l: 22 };

// A white box on the page
export const box = {
  borderWidth: 1,
  borderColor: colors.line,
  boxShadow: lift.card,
  borderRadius: radius.l,
  backgroundColor: colors.card,
};

export const fonts = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heading: 'Manrope_800ExtraBold',
};
