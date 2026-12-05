export const palette = { lavender: '#B79CFF', pink: '#FFB7D5', blue: '#AEDBFF', mint: '#BDEFD6', peach: '#FFD9A8', white: '#FFFFFF', ink: '#35285C' };
export const light = {
  dark: false, bg: '#F7F3FF', card: '#FFFFFF', text: '#35285C', sub: '#6E638F', primary: '#7B5CD6', onPrimary: '#FFFFFF',
  soft: '#EEE7FF', border: '#E6DCFA', danger: '#B8325F', gradient: ['#EADFFF', '#FFE3F0', '#E0F1FF'] as const,
};
export const dark = {
  dark: true, bg: '#17122A', card: '#251D42', text: '#F4EFFF', sub: '#BDB2DD', primary: '#B79CFF', onPrimary: '#1C1438',
  soft: '#32285A', border: '#3B3066', danger: '#FF8FB4', gradient: ['#241B45', '#3A234A', '#1B2C4A'] as const,
};
export type Theme = Omit<typeof light, 'dark' | 'gradient'> & { dark: boolean; gradient: readonly [string, string, string] };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 12, md: 18, lg: 28, pill: 999 };
export const shadow = { shadowColor: '#4B2E9B', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3 };
