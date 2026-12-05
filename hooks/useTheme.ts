import { useColorScheme } from 'react-native';
import { uz } from '../constants/i18n';
import { dark, light, type Theme } from '../constants/theme';
import { useGame } from './useGame';

export function useTheme(): Theme {
  const system = useColorScheme();
  const pref = useGame().prefs.settings.theme;
  return (pref === 'system' ? system === 'dark' : pref === 'dark') ? dark : light;
}
export function useT() {
  const lang = useGame().prefs.settings.language;
  return (s: string) => (lang === 'uz' ? uz[s] ?? s : s);
}
