import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { radius, shadow } from '../constants/theme';
import { itemById } from '../features/game/catalog';
import { useTheme } from '../hooks/useTheme';
import type { GameState } from '../types';

export function Room({ equipped, children, celebrate, asleep }: { equipped: GameState['equipped']; children: ReactNode; celebrate?: number | null; asleep?: boolean }) {
  const th = useTheme();
  const wall = (equipped.wallpaper && itemById(equipped.wallpaper)?.color) || (th.dark ? '#3C2F6B' : '#D9CBFF');
  const rug = equipped.rug ? itemById(equipped.rug)?.color : null;
  return (
    <View style={[s.room, shadow]}>
      <LinearGradient colors={[wall, th.dark ? '#2A2150' : '#FFF0F8']} style={StyleSheet.absoluteFill} />
      <View style={[s.floor, { backgroundColor: th.dark ? '#4A3564' : '#FFD9C7' }]} />
      <Text style={s.window}>{asleep || th.dark ? '🌙' : '🌤️'}</Text>
      {rug && <View style={[s.rug, { backgroundColor: rug }]} />}
      {equipped.plant && <Text style={s.plant}>🪴</Text>}
      {children}
      {celebrate && Platform.OS !== 'web' ? <View pointerEvents="none" style={StyleSheet.absoluteFill}><LottieView key={celebrate} source={require('../assets/lottie/sparkles.json')} autoPlay loop={false} style={{ flex: 1 }} /></View> : null}
    </View>
  );
}
const s = StyleSheet.create({
  room: { height: 290, borderRadius: radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 18 },
  floor: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 78 },
  window: { position: 'absolute', top: 18, right: 22, fontSize: 38 },
  rug: { position: 'absolute', bottom: 12, width: 210, height: 44, borderRadius: 105, opacity: 0.75 },
  plant: { position: 'absolute', bottom: 46, left: 18, fontSize: 48 },
});
