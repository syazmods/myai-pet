import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { useGame } from '../hooks/useGame';
import type { GameState, Pet } from '../types';

export function RequirePet({ children }: { children: (pet: Pet, game: GameState) => ReactNode }) {
  const { game } = useGame();
  if (!game.pet) return <Redirect href="/" />;
  return <>{children(game.pet, game)}</>;
}
