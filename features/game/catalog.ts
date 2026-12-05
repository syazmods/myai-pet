import type { Personality, ShopItem, Species } from '../../types';

export const SPECIES: Record<Species, { label: string; emoji: string; food: string; activity: string; blurb: string }> = {
  bunny: { label: 'Mochi Bunny', emoji: '🐰', food: 'Carrot Cake', activity: 'hopping games', blurb: 'Bouncy and sweet.' },
  cat: { label: 'Cloud Cat', emoji: '🐱', food: 'Fish Biscuit', activity: 'chasing yarn', blurb: 'Soft, clever, a bit dramatic.' },
  bear: { label: 'Honey Bear', emoji: '🐻', food: 'Honey Toast', activity: 'cozy naps', blurb: 'A warm hug with ears.' },
  dragon: { label: 'Berry Dragon', emoji: '🐲', food: 'Star Berry', activity: 'treasure hunts', blurb: 'Tiny wings, big dreams.' },
};

export const PERSONALITIES: Record<Personality, string> = {
  cheerful: 'Cheerful', shy: 'Shy', curious: 'Curious', sleepy: 'Dreamy',
};

export const PET_COLORS = ['#C9B6FF', '#FFB7D5', '#AEDBFF', '#FFF4FB', '#BDEFD6', '#FFD9A8'];

export const SHOP: ShopItem[] = [
  { id: 'apple', kind: 'food', name: 'Apple', emoji: '🍎', price: 8, minLevel: 1, hunger: 18, happiness: 2 },
  { id: 'carrot_cake', kind: 'food', name: 'Carrot Cake', emoji: '🍰', price: 20, minLevel: 1, hunger: 30, happiness: 6 },
  { id: 'fish_biscuit', kind: 'food', name: 'Fish Biscuit', emoji: '🐟', price: 20, minLevel: 1, hunger: 30, happiness: 6 },
  { id: 'honey_toast', kind: 'food', name: 'Honey Toast', emoji: '🍯', price: 20, minLevel: 1, hunger: 30, happiness: 6 },
  { id: 'star_berry', kind: 'food', name: 'Star Berry', emoji: '🍓', price: 20, minLevel: 1, hunger: 30, happiness: 6 },
  { id: 'bow', kind: 'accessory', name: 'Pink Bow', emoji: '🎀', price: 60, minLevel: 1, slot: 'hat' },
  { id: 'crown', kind: 'accessory', name: 'Tiny Crown', emoji: '👑', price: 220, minLevel: 5, slot: 'hat' },
  { id: 'glasses', kind: 'accessory', name: 'Round Glasses', emoji: '👓', price: 90, minLevel: 2, slot: 'face' },
  { id: 'scarf', kind: 'accessory', name: 'Cozy Scarf', emoji: '🧣', price: 80, minLevel: 3, slot: 'neck' },
  { id: 'ball', kind: 'toy', name: 'Bouncy Ball', emoji: '⚽', price: 50, minLevel: 1, slot: 'toy', happiness: 6 },
  { id: 'teddy', kind: 'toy', name: 'Mini Teddy', emoji: '🧸', price: 120, minLevel: 3, slot: 'toy', happiness: 10 },
  { id: 'wall_sky', kind: 'decor', name: 'Sky Wallpaper', emoji: '☁️', price: 100, minLevel: 2, slot: 'wallpaper', color: '#AEDBFF' },
  { id: 'wall_rose', kind: 'decor', name: 'Rose Wallpaper', emoji: '🌸', price: 100, minLevel: 4, slot: 'wallpaper', color: '#FFB7D5' },
  { id: 'rug', kind: 'decor', name: 'Cloud Rug', emoji: '🟣', price: 70, minLevel: 1, slot: 'rug', color: '#B79CFF' },
  { id: 'plant', kind: 'decor', name: 'Happy Plant', emoji: '🪴', price: 45, minLevel: 1, slot: 'plant' },
];

export const itemById = (id: string) => SHOP.find((i) => i.id === id);
