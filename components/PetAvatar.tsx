import { LinearGradient } from 'expo-linear-gradient';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Platform } from 'react-native';
import { itemById } from '../features/game/catalog';
import { useGame } from '../hooks/useGame';
import { Pet3D } from './Pet3D';
import type { PetProps } from './petProps';
import type { CareAction, GameState, Mood, Species } from '../types';


const REACTION_EMOJI: Record<CareAction, string> = { feed: '🍪', play: '🎵', clean: '🫧', sleep: '💤', cuddle: '💗' };

/**
 * 2.5D pet drawn with native views (gradients give volume). This is the fallback renderer;
 * a 3D model renderer can replace it behind the same props (see assets/3d/README.md).
 */
export function PetAvatar2D({ species, color, mood = 'happy', size = 200, equipped = {}, stage = 'teen', reaction, onPress, name = 'Your pet' }: PetProps) {
  const still = useReducedMotion();
  const bob = useSharedValue(0);
  const squash = useSharedValue(1);
  const blink = useSharedValue(1);
  useEffect(() => {
    if (still) return;
    bob.value = withRepeat(withTiming(-8, { duration: mood === 'sleepy' ? 2200 : 1200, easing: Easing.inOut(Easing.quad) }), -1, true);
    blink.value = withRepeat(withSequence(withTiming(1, { duration: 2600 }), withTiming(0.1, { duration: 90 }), withTiming(1, { duration: 110 })), -1);
  }, [still, mood, bob, blink]);
  useEffect(() => {
    if (!reaction || still) return;
    squash.value = withSequence(withTiming(reaction.action === 'sleep' ? 0.94 : 0.85, { duration: 120 }), withSpring(1.1), withSpring(1));
  }, [reaction, still, squash]);
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }, { scaleY: squash.value }, { scaleX: 2 - squash.value }] }));
  const lid = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));

  const u = size / 200;
  const box = (w: number, h: number, left: number, top: number) => ({ position: 'absolute' as const, width: w * u, height: h * u, left: left * u, top: top * u });
  const asleep = mood === 'sleepy' || reaction?.action === 'sleep';
  const sad = mood === 'sad' || mood === 'hungry' || mood === 'messy';
  const earShape = { bunny: [34, 90, 52, -14, 18], cat: [58, 58, 28, 34, 45], bear: [58, 58, 20, 24, 30], dragon: [30, 56, 42, 12, 4] }[species];
  const [ew, eh, ex, ey, er] = earShape;
  const worn = (slot: 'hat' | 'face' | 'neck' | 'toy') => (equipped[slot] ? itemById(equipped[slot]!)?.emoji : null);

  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={`${name}, a ${species}, feeling ${mood}${onPress ? '. Tap to cuddle' : ''}`} style={{ width: size, height: size }}>
      <Animated.View style={[{ width: size, height: size }, body]}>
        {stage === 'adult' && <View style={[box(80, 18, 60, 8), { borderWidth: 5 * u, borderColor: '#FFD35A', borderRadius: 40 * u }]} />}
        {[ex, 200 - ex - ew].map((left, i) => (
          <View key={i} style={[box(ew, eh, left, ey), { backgroundColor: color, ...(species === 'cat' ? { borderRadius: 8 * u } : species === 'dragon' ? { borderRadius: 4 * u, borderTopLeftRadius: ew * u, borderBottomRightRadius: ew * u } : { borderRadius: (ew / 2) * u }), transform: [{ rotate: `${i ? er : -er}deg` }], alignItems: 'center', justifyContent: 'center' }]}>
            <View style={{ width: ew * u * 0.45, height: eh * u * 0.6, borderRadius: (species === 'cat' ? 5 : ew) * u, backgroundColor: species === 'dragon' ? '#FFF1B8' : '#FF9EC4', opacity: 0.7 }} />
          </View>
        ))}
        {species === 'dragon' && [4, 156].map((left) => <View key={left} style={[box(40, 52, left, 90), { backgroundColor: '#AEDBFF', borderRadius: 20 * u }]} />)}
        <LinearGradient colors={['#FFFFFF', color, color]} locations={[0, 0.45, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[box(160, 145, 20, 48), { borderRadius: 72 * u }]} />
        {[58, 112].map((left) => (
          <Animated.View key={left} style={[box(30, asleep ? 6 : 36, left, asleep ? 112 : 94), { backgroundColor: '#2B1D4E', borderRadius: 18 * u }, !asleep && lid]}>
            {!asleep && <><View style={[box(11, 11, 5, 5), s.shine]} /><View style={[box(6, 6, 18, 23), s.shine]} /></>}
          </Animated.View>
        ))}
        {(stage !== 'baby') && [38, 138].map((left) => <View key={left} style={[box(24, 13, left, 132), { backgroundColor: '#FF8FBB', opacity: 0.55, borderRadius: 12 * u }]} />)}
        <View style={[box(28, sad ? 14 : 18, 86, sad ? 144 : 136), sad
          ? { borderTopWidth: 4 * u, borderColor: '#2B1D4E', borderTopLeftRadius: 14 * u, borderTopRightRadius: 14 * u }
          : { backgroundColor: mood === 'ecstatic' || mood === 'happy' ? '#E25C8E' : 'transparent', borderBottomWidth: 4 * u, borderColor: '#2B1D4E', borderBottomLeftRadius: 14 * u, borderBottomRightRadius: 14 * u }]} />
        {mood === 'messy' && <Text style={[box(40, 40, 130, 60), { fontSize: 24 * u }]}>💩</Text>}
        {stage === 'teen' || stage === 'adult' ? <Text style={[box(40, 40, 164, 38), { fontSize: 22 * u }]}>✨</Text> : null}
        {worn('hat') && <Text style={[box(80, 70, 60, 22), s.item, { fontSize: 46 * u }]}>{worn('hat')}</Text>}
        {worn('face') && <Text style={[box(140, 70, 30, 80), s.item, { fontSize: 58 * u }]}>{worn('face')}</Text>}
        {worn('neck') && <Text style={[box(80, 50, 60, 154), s.item, { fontSize: 34 * u }]}>{worn('neck')}</Text>}
        {worn('toy') && <Text style={[box(60, 50, 142, 152), s.item, { fontSize: 32 * u }]}>{worn('toy')}</Text>}
        {reaction && <Text key={reaction.id} style={[box(60, 60, 0, 40), { fontSize: 34 * u }]}>{REACTION_EMOJI[reaction.action]}</Text>}
      </Animated.View>
    </Pressable>
  );
}
const s = StyleSheet.create({ shine: { backgroundColor: '#FFFFFF', borderRadius: 99 }, item: { textAlign: 'center' } });

/** Chooses the 3D renderer when available and enabled; falls back to the 2.5D renderer. */
export function PetAvatar(props: PetProps) {
  const on = useGame().prefs.settings.pet3d;
  const [failed, setFailed] = useState(false);
  if (Platform.OS === 'web' || !on || failed || props.lite) return <PetAvatar2D {...props} />;
  return <Pet3DGuard {...props} onFail={() => setFailed(true)} />;
}

class Guard extends Component<{ onFail: () => void; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.bad ? null : this.props.children; }
}
function Pet3DGuard(props: PetProps & { onFail: () => void }) {
  return <Guard onFail={props.onFail}><Pet3D {...props} /></Guard>;
}
