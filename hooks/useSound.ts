import { useAudioPlayer } from 'expo-audio';
import { useCallback } from 'react';
import { useGame } from './useGame';

export function useSound() {
  const pop = useAudioPlayer(require('../assets/sounds/pop.wav'));
  const chime = useAudioPlayer(require('../assets/sounds/chime.wav'));
  const enabled = useGame().prefs.settings.sounds;
  return useCallback((name: 'pop' | 'chime') => {
    if (!enabled) return;
    const p = name === 'pop' ? pop : chime;
    p.seekTo(0); p.play();
  }, [enabled, pop, chime]);
}
