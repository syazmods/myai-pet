import type { GameState, Metric, Trait } from '../../types';

/** Total XP needed to reach a level (level 1 = 0). Mirrored in SQL: level_for_xp(). */
export const xpForLevel = (level: number) => 25 * (level - 1) * level;
export const levelForXp = (xp: number) => Math.floor((1 + Math.sqrt(1 + (4 * Math.max(0, xp)) / 25)) / 2);
export const levelReward = (level: number) => 25 + level * 5;

export function levelProgress(xp: number) {
  const level = levelForXp(xp);
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  return { level, current: xp - from, needed: to - from, ratio: (xp - from) / (to - from) };
}

export const STAGES = [
  { id: 'baby', name: 'Baby', minLevel: 1, scale: 0.82, perk: 'Learning about the world' },
  { id: 'child', name: 'Little One', minLevel: 4, scale: 0.92, perk: 'Grows rosy cheeks' },
  { id: 'teen', name: 'Explorer', minLevel: 8, scale: 1, perk: 'Gets a sparkle aura' },
  { id: 'adult', name: 'Guardian', minLevel: 14, scale: 1.08, perk: 'Earns a golden halo' },
] as const;

export const stageForLevel = (level: number) => [...STAGES].reverse().find((s) => level >= s.minLevel)!;

export const BOND_TIERS = [
  { min: 0, name: 'New friend' }, { min: 25, name: 'Buddy' },
  { min: 80, name: 'Best friend' }, { min: 200, name: 'Soulmate' },
];
export const bondTier = (bond: number) => [...BOND_TIERS].reverse().find((t) => bond >= t.min)!;

export function dominantTrait(traits: Record<Trait, number>): Trait | null {
  const [top] = (Object.entries(traits) as [Trait, number][]).sort((a, b) => b[1] - a[1]);
  return top && top[1] >= 5 ? top[0] : null;
}

export interface Achievement { id: string; name: string; emoji: string; description: string; reward: number; test: (s: GameState) => boolean }
const count = (m: Metric, n: number) => (s: GameState) => (s.lifetime[m] ?? 0) >= n;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_meal', name: 'First Bite', emoji: '🍽️', description: 'Feed your pet once', reward: 20, test: count('feed', 1) },
  { id: 'playmate', name: 'Playmate', emoji: '🎾', description: 'Play 10 times', reward: 40, test: count('play', 10) },
  { id: 'sparkling', name: 'Sparkling', emoji: '🫧', description: 'Clean 10 times', reward: 40, test: count('clean', 10) },
  { id: 'chatterbox', name: 'Chatterbox', emoji: '💬', description: 'Send 20 messages', reward: 50, test: count('chat', 20) },
  { id: 'gamer', name: 'Game Star', emoji: '🕹️', description: 'Finish 5 mini-games', reward: 50, test: count('game', 5) },
  { id: 'shopper', name: 'Little Shopper', emoji: '🛍️', description: 'Buy 3 things', reward: 30, test: count('purchase', 3) },
  { id: 'level5', name: 'Growing Up', emoji: '🌱', description: 'Reach level 5', reward: 80, test: (s) => levelForXp(s.xp) >= 5 },
  { id: 'bestie', name: 'Besties', emoji: '💞', description: 'Become best friends', reward: 100, test: (s) => s.bond >= 80 },
];

export interface Mission { id: string; title: string; metric: Metric; goal: number; reward: number; xp: number }
export const MISSIONS: Mission[] = [
  { id: 'daily_feed', title: 'Serve 2 meals', metric: 'feed', goal: 2, reward: 25, xp: 15 },
  { id: 'daily_play', title: 'Play together 2 times', metric: 'play', goal: 2, reward: 25, xp: 15 },
  { id: 'daily_chat', title: 'Say 3 things in chat', metric: 'chat', goal: 3, reward: 20, xp: 10 },
  { id: 'daily_game', title: 'Finish a mini-game', metric: 'game', goal: 1, reward: 35, xp: 20 },
];
