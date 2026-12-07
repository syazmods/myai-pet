import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { PetAvatar } from '../components/PetAvatar';
import { Txt, ui } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { useTheme } from '../hooks/useTheme';

export default function Splash() {
  const { game, prefs, session } = useGame();
  const th = useTheme();
  const scale = useSharedValue(0.4);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  useEffect(() => {
    scale.value = withSpring(1, { damping: 9 });
    const timer = setTimeout(() => {
      router.replace(!prefs.onboarded ? '/onboarding' : !session && !prefs.guest ? '/auth' : game.pet ? '/home' : '/select');
    }, 1600);
    return () => clearTimeout(timer);
  }, []);
  return (
    <LinearGradient colors={th.gradient} style={ui.center}>
      <Animated.View style={[{ alignItems: 'center', gap: 12 }, style]}>
        <PetAvatar lite species={game.pet?.species ?? 'bunny'} color={game.pet?.color ?? '#C9B6FF'} size={180} />
        <Txt variant="title">MyAI Pet</Txt>
        <Txt variant="small">Your little friend, always happy to see you</Txt>
      </Animated.View>
    </LinearGradient>
  );
}
