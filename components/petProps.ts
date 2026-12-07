import type { CareAction, GameState, Mood, Species } from '../types';

export interface PetProps {
  species: Species; color: string; mood?: Mood; size?: number; equipped?: GameState['equipped']; stage?: string;
  reaction?: { action: CareAction; id: number } | null; onPress?: () => void; name?: string;
  /** Mouth moves and the pet nods while true (used when the pet is replying). */
  talking?: boolean;
  /** Forces the light 2.5D renderer (lists and previews with many pets). */
  lite?: boolean;
}
