import { useState } from 'react';
import { useGame } from '../../hooks/useGame';
import { useSound } from '../../hooks/useSound';
import type { CareAction } from '../../types';
import { care } from '../game/logic';

export function useCare() {
  const { act } = useGame();
  const play = useSound();
  const [reaction, setReaction] = useState<{ action: CareAction; id: number } | null>(null);
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const run = (action: CareAction, foodId?: string) => {
    const r = act((s, now) => care(s, action, now, foodId));
    if (!r.ok) return;
    setReaction({ action, id: Date.now() });
    if (r.events.length) { setCelebrate(Date.now()); play('chime'); } else play('pop');
    setTimeout(() => setReaction(null), 2500);
  };
  return { run, reaction, celebrate };
}
