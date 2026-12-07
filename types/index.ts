export type Species = 'bunny' | 'cat' | 'bear' | 'dragon';
export type Personality = 'cheerful' | 'shy' | 'curious' | 'sleepy';
export type StatKey = 'hunger' | 'energy' | 'happiness' | 'cleanliness';
export type Stats = Record<StatKey, number>;
export type CareAction = 'feed' | 'play' | 'clean' | 'sleep' | 'cuddle';
export type Mood = 'ecstatic' | 'happy' | 'content' | 'hungry' | 'sleepy' | 'messy' | 'sad';
export type Trait = 'playful' | 'calm' | 'tidy' | 'foodie' | 'chatty';
export type ItemKind = 'food' | 'accessory' | 'toy' | 'decor';
export type Slot = 'hat' | 'face' | 'neck' | 'toy' | 'wallpaper' | 'rug' | 'plant';

export interface ShopItem {
  id: string; kind: ItemKind; name: string; emoji: string; price: number; minLevel: number;
  slot?: Slot; hunger?: number; happiness?: number; color?: string;
}

export interface Pet {
  name: string; species: Species; color: string; personality: Personality;
  favoriteFood: string; favoriteActivity: string; adoptedAt: number;
}

export interface ChatMessage {
  id: string; role: 'user' | 'pet'; text: string; at: number;
  source?: 'ai' | 'demo';
}

export type Metric = 'feed' | 'play' | 'clean' | 'sleep' | 'cuddle' | 'chat' | 'game' | 'purchase';

export interface DailyState {
  date: string;
  progress: Partial<Record<Metric, number>>;
  claimed: string[];
  gameCoins: number;
}

export interface Settings {
  language: 'en' | 'uz'; theme: 'system' | 'light' | 'dark';
  sounds: boolean; reminders: boolean; cloudAi: boolean; pet3d: boolean;
}

export interface GameState {
  version: 1;
  pet: Pet | null;
  stats: Stats;
  xp: number;
  coins: number;
  bond: number;
  traits: Record<Trait, number>;
  inventory: Record<string, number>;
  equipped: Partial<Record<Slot, string>>;
  achievements: string[];
  lifetime: Partial<Record<Metric, number>>;
  daily: DailyState;
  cooldowns: Partial<Record<CareAction, number>>;
  messages: ChatMessage[];
  memory: string[];
  lastTick: number;
  updatedAt: number;
}
