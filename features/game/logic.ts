import type { CareAction, GameState, Metric, Mood, Pet, Slot, StatKey, Stats, Trait } from '../../types';
import { itemById, SPECIES } from './catalog';
import { ACHIEVEMENTS, levelForXp, levelReward, MISSIONS } from './progression';

export const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
export const dayKey = (now: number) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const HOUR = 3_600_000;
const DECAY: Stats = { hunger: 6, energy: 4, happiness: 4, cleanliness: 3 };
export const MAX_DECAY_HOURS = 8;
export const STAT_FLOOR = 25;
export const COOLDOWN_MS: Record<CareAction, number> = { feed: 20_000, play: 30_000, clean: 45_000, sleep: 60_000, cuddle: 8_000 };
export const DAILY_GAME_COIN_CAP = 150;
export const CHAT_PER_MINUTE = 8;
export const MAX_MESSAGES = 200;

export type Result =
  | { ok: true; state: GameState; message: string; events: string[] }
  | { ok: false; state: GameState; message: string };

export function newGame(now: number): GameState {
  return {
    version: 1, pet: null,
    stats: { hunger: 70, energy: 80, happiness: 75, cleanliness: 85 },
    xp: 0, coins: 120, bond: 0,
    traits: { playful: 0, calm: 0, tidy: 0, foodie: 0, chatty: 0 },
    inventory: { apple: 3 }, equipped: {}, achievements: [], lifetime: {},
    daily: { date: dayKey(now), progress: {}, claimed: [], gameCoins: 0 },
    cooldowns: {}, messages: [], memory: [], lastTick: now, updatedAt: now,
  };
}

export function adopt(state: GameState, pet: Omit<Pet, 'favoriteFood' | 'favoriteActivity' | 'adoptedAt'>, now: number): GameState {
  const s = SPECIES[pet.species];
  return { ...state, pet: { ...pet, name: pet.name.trim().slice(0, 20), favoriteFood: s.food, favoriteActivity: s.activity, adoptedAt: now }, lastTick: now, updatedAt: now };
}

/** Applies gentle time decay. Offline time is capped and decay never pushes a stat below STAT_FLOOR. */
export function tick(state: GameState, now: number): GameState {
  const today = dayKey(now);
  const daily = state.daily.date === today ? state.daily : { date: today, progress: {}, claimed: [], gameCoins: 0 };
  const hours = Math.min(MAX_DECAY_HOURS, Math.max(0, now - state.lastTick) / HOUR);
  const stats = { ...state.stats };
  for (const k of Object.keys(DECAY) as StatKey[]) {
    const floor = Math.min(STAT_FLOOR, stats[k]);
    stats[k] = clamp(Math.max(floor, stats[k] - DECAY[k] * hours));
  }
  return { ...state, stats, daily, lastTick: now };
}

export function moodOf(s: Stats): Mood {
  if (s.hunger < 35) return 'hungry';
  if (s.energy < 30) return 'sleepy';
  if (s.cleanliness < 35) return 'messy';
  if (s.happiness < 35) return 'sad';
  const avg = (s.hunger + s.energy + s.happiness + s.cleanliness) / 4;
  return avg >= 85 ? 'ecstatic' : avg >= 65 ? 'happy' : 'content';
}

export const MOOD_LABEL: Record<Mood, string> = {
  ecstatic: 'Over the moon', happy: 'Happy', content: 'Content', hungry: 'Hungry', sleepy: 'Sleepy', messy: 'Needs a bath', sad: 'A bit lonely',
};

/** Adds XP, progress, level rewards and achievements. Every state-changing activity ends here. */
function reward(state: GameState, metric: Metric | null, xp: number, now: number): { state: GameState; events: string[] } {
  const events: string[] = [];
  const before = levelForXp(state.xp);
  let s: GameState = { ...state, xp: state.xp + xp, updatedAt: now };
  if (metric) {
    s = {
      ...s,
      lifetime: { ...s.lifetime, [metric]: (s.lifetime[metric] ?? 0) + 1 },
      daily: { ...s.daily, progress: { ...s.daily.progress, [metric]: (s.daily.progress[metric] ?? 0) + 1 } },
    };
  }
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements.includes(a.id) && a.test(s)) {
      s = { ...s, achievements: [...s.achievements, a.id], coins: s.coins + a.reward };
      events.push(`${a.emoji} Badge unlocked: ${a.name} (+${a.reward} coins)`);
    }
  }
  for (let l = before + 1; l <= levelForXp(s.xp); l++) {
    s = { ...s, coins: s.coins + levelReward(l) };
    events.push(`🎉 Level ${l}! +${levelReward(l)} coins and new shop items`);
  }
  return { state: s, events };
}

const bump = (t: Record<Trait, number>, k: Trait) => ({ ...t, [k]: t[k] + 1 });
const fail = (state: GameState, message: string): Result => ({ ok: false, state, message });

export function care(input: GameState, action: CareAction, now: number, foodId?: string): Result {
  const state = tick(input, now);
  if (!state.pet) return fail(input, 'Adopt a pet first.');
  const wait = (state.cooldowns[action] ?? 0) - now;
  if (wait > 0) return fail(state, `Give ${state.pet.name} ${Math.ceil(wait / 1000)}s before doing that again.`);

  const st = { ...state.stats };
  let { traits, inventory, bond } = state;
  let message = '';
  let xp = 8;
  if (action === 'feed') {
    const item = foodId ? itemById(foodId) : undefined;
    if (!item || item.kind !== 'food' || !(inventory[item.id] > 0)) return fail(state, 'No food of that kind. Visit the shop!');
    if (st.hunger >= 98) return fail(state, `${state.pet.name} is completely full.`);
    const fav = item.name === state.pet.favoriteFood;
    st.hunger = clamp(st.hunger + item.hunger! + (fav ? 8 : 0));
    st.happiness = clamp(st.happiness + (item.happiness ?? 0) + (fav ? 8 : 0));
    inventory = { ...inventory, [item.id]: inventory[item.id] - 1 };
    traits = bump(traits, 'foodie'); bond += fav ? 3 : 1;
    message = fav ? `Yum! ${item.name} is my favorite!` : 'Nom nom, thank you!';
  } else if (action === 'play') {
    if (st.energy < 15) return fail(state, `${state.pet.name} is too tired to play. Try sleep.`);
    const toy = state.equipped.toy ? itemById(state.equipped.toy) : undefined;
    st.happiness = clamp(st.happiness + 18 + (toy?.happiness ?? 0));
    st.energy = clamp(st.energy - 12); st.hunger = clamp(st.hunger - 5); st.cleanliness = clamp(st.cleanliness - 6);
    traits = bump(traits, 'playful'); bond += 2; xp = 12;
    message = 'Wheee! Again, again!';
  } else if (action === 'clean') {
    if (st.cleanliness >= 98) return fail(state, 'Already squeaky clean.');
    st.cleanliness = clamp(st.cleanliness + 35); st.happiness = clamp(st.happiness + 3);
    traits = bump(traits, 'tidy'); bond += 1;
    message = 'So fresh and fluffy!';
  } else if (action === 'sleep') {
    if (st.energy >= 95) return fail(state, `${state.pet.name} is not sleepy yet.`);
    st.energy = clamp(st.energy + 40); st.hunger = clamp(st.hunger - 4);
    traits = bump(traits, 'calm'); bond += 1;
    message = 'Zzz... that was a lovely nap.';
  } else {
    st.happiness = clamp(st.happiness + 6); bond += 2; xp = 4;
    traits = bump(traits, 'calm');
    message = 'Hehe, I love cuddles.';
  }
  const next: GameState = { ...state, stats: st, traits, inventory, bond, cooldowns: { ...state.cooldowns, [action]: now + COOLDOWN_MS[action] } };
  return { ok: true, message, ...reward(next, action, xp, now) };
}

export function buy(input: GameState, itemId: string, now: number): Result {
  const state = tick(input, now);
  const item = itemById(itemId);
  if (!item) return fail(state, 'That item does not exist.');
  if (levelForXp(state.xp) < item.minLevel) return fail(state, `Unlocks at level ${item.minLevel}.`);
  if (item.kind !== 'food' && state.inventory[item.id]) return fail(state, 'You already own this.');
  if (state.coins < item.price) return fail(state, `You need ${item.price - state.coins} more coins.`);
  const next = { ...state, coins: state.coins - item.price, inventory: { ...state.inventory, [item.id]: (state.inventory[item.id] ?? 0) + 1 } };
  return { ok: true, message: `${item.name} added to your inventory.`, ...reward(next, 'purchase', 2, now) };
}

export function toggleEquip(state: GameState, itemId: string, now: number): GameState {
  const item = itemById(itemId);
  if (!item?.slot || !state.inventory[itemId]) return state;
  const slot: Slot = item.slot;
  const equipped = { ...state.equipped };
  if (equipped[slot] === itemId) delete equipped[slot]; else equipped[slot] = itemId;
  return { ...state, equipped, updatedAt: now };
}

export function claimMission(input: GameState, id: string, now: number): Result {
  const state = tick(input, now);
  const m = MISSIONS.find((x) => x.id === id);
  if (!m) return fail(state, 'Unknown mission.');
  if (state.daily.claimed.includes(id)) return fail(state, 'Already claimed today.');
  if ((state.daily.progress[m.metric] ?? 0) < m.goal) return fail(state, 'Not finished yet.');
  const next = { ...state, coins: state.coins + m.reward, daily: { ...state.daily, claimed: [...state.daily.claimed, id] } };
  return { ok: true, message: `+${m.reward} coins`, ...reward(next, null, m.xp, now) };
}

export function finishGame(input: GameState, score: number, now: number): Result {
  const state = tick(input, now);
  if (!state.pet) return fail(state, 'Adopt a pet first.');
  if (!Number.isFinite(score) || score <= 0) return fail(state, 'Score at least one point to earn a reward.');
  const coins = Math.min(40, Math.floor(score * 2), DAILY_GAME_COIN_CAP - state.daily.gameCoins);
  const stats = { ...state.stats, happiness: clamp(state.stats.happiness + 10), energy: clamp(state.stats.energy - 6) };
  const next = { ...state, stats, coins: state.coins + coins, bond: state.bond + 1, traits: bump(state.traits, 'playful'), daily: { ...state.daily, gameCoins: state.daily.gameCoins + coins } };
  const message = coins > 0 ? `You earned ${coins} coins!` : 'Daily game coin limit reached, but that was fun!';
  return { ok: true, message, ...reward(next, 'game', coins > 0 ? 15 : 3, now) };
}

export function canChat(state: GameState, now: number) {
  return state.messages.filter((m) => m.role === 'user' && now - m.at < 60_000).length < CHAT_PER_MINUTE;
}

export function recordUserChat(input: GameState, text: string, id: string, now: number): { state: GameState; events: string[] } {
  const state = tick(input, now);
  const next = { ...state, bond: state.bond + 1, traits: bump(state.traits, 'chatty'), messages: [...state.messages, { id, role: 'user' as const, text, at: now }].slice(-MAX_MESSAGES) };
  return reward(next, 'chat', 3, now);
}
