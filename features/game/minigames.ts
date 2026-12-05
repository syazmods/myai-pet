export interface Card { id: number; face: string; matched: boolean }
const FACES = ['🍓', '🧸', '🌙', '⭐', '🍩', '🌈'];

export function makeDeck(rand: () => number = Math.random): Card[] {
  const faces = [...FACES, ...FACES];
  for (let i = faces.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [faces[i], faces[j]] = [faces[j], faces[i]];
  }
  return faces.map((face, id) => ({ id, face, matched: false }));
}

export function resolvePair(deck: Card[], a: number, b: number) {
  const match = a !== b && deck[a].face === deck[b].face;
  return { match, deck: match ? deck.map((c) => (c.id === a || c.id === b ? { ...c, matched: true } : c)) : deck };
}

export const memoryScore = (moves: number) => Math.max(5, 26 - moves);

export const CATCH_SECONDS = 30;
export const nextCell = (current: number, cells: number, rand: () => number = Math.random) =>
  (current + 1 + Math.floor(rand() * (cells - 1))) % cells;
export const rollTreat = (rand: () => number = Math.random) => (rand() < 0.2 ? '🧦' : '🍪');
export const scoreTap = (score: number, treat: string) => (treat === '🧦' ? Math.max(0, score - 2) : score + 1);
