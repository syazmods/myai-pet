import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../features/game/logic';
import { levelForXp, xpForLevel } from '../features/game/progression';
import { makeDeck, nextCell, resolvePair, scoreTap } from '../features/game/minigames';
import { demoReply } from '../features/ai/demo';
import { updateMemory } from '../features/ai/memory';

const NOW = new Date(2026, 11, 3, 12).getTime();
const base = () => g.adopt(g.newGame(NOW), { name: ' Momo ', species: 'bunny', color: '#fff', personality: 'cheerful' }, NOW);
const withStats = (s: Partial<ReturnType<typeof base>['stats']>) => { const b = base(); return { ...b, stats: { ...b.stats, ...s } }; };
function ok(r: g.Result) { assert.ok(r.ok, r.message); return r as Extract<g.Result, { ok: true }>; }

test('adopting trims the name and sets favorites', () => {
  assert.equal(base().pet?.name, 'Momo');
  assert.equal(base().pet?.favoriteFood, 'Carrot Cake');
});
test('feeding raises hunger, consumes food and grants xp', () => {
  const r = ok(g.care(base(), 'feed', NOW, 'apple'));
  assert.equal(r.state.stats.hunger, 88);
  assert.equal(r.state.inventory.apple, 2);
  assert.equal(r.state.xp, 8);
  assert.ok(r.state.achievements.includes('first_meal'));
});
test('feeding without food fails', () => assert.equal(g.care(base(), 'feed', NOW, 'star_berry').ok, false));
test('playing raises happiness and lowers energy', () => {
  const r = ok(g.care(base(), 'play', NOW));
  assert.equal(r.state.stats.happiness, 93);
  assert.equal(r.state.stats.energy, 68);
});
test('too tired to play', () => assert.equal(g.care(withStats({ energy: 5 }), 'play', NOW).ok, false));
test('sleep and clean restore stats', () => {
  assert.equal(ok(g.care(withStats({ energy: 20 }), 'sleep', NOW)).state.stats.energy, 60);
  assert.equal(ok(g.care(withStats({ cleanliness: 20 }), 'clean', NOW)).state.stats.cleanliness, 55);
});
test('cooldowns rate-limit repeats', () => {
  const s = ok(g.care(base(), 'play', NOW)).state;
  assert.equal(g.care(s, 'play', NOW + 1000).ok, false);
  assert.equal(g.care(s, 'play', NOW + g.COOLDOWN_MS.play + 1).ok, true);
});
test('offline decay is capped and floored', () => {
  const week = g.tick(base(), NOW + 7 * 86_400_000);
  const eight = g.tick(base(), NOW + 8 * 3_600_000);
  assert.deepEqual(week.stats, eight.stats);
  assert.ok(Object.values(week.stats).every((v) => v >= g.STAT_FLOOR));
  assert.equal(g.tick(withStats({ hunger: 10 }), NOW + 86_400_000).stats.hunger, 10);
});
test('clock moving backwards causes no change', () => assert.deepEqual(g.tick(base(), NOW - 99_999).stats, base().stats));
test('level curve is consistent', () => {
  for (let l = 1; l < 60; l++) {
    assert.equal(levelForXp(xpForLevel(l)), l);
    assert.equal(levelForXp(xpForLevel(l + 1) - 1), l);
  }
});
test('level up pays a reward', () => {
  const r = ok(g.care({ ...base(), xp: 45 }, 'play', NOW));
  assert.ok(r.events.some((e) => e.includes('Level 2')));
  assert.equal(r.state.coins, 120 + 35);
});
test('shop validates coins, level and ownership', () => {
  assert.equal(g.buy(base(), 'crown', NOW).ok, false);
  assert.equal(g.buy({ ...base(), coins: 0 }, 'bow', NOW).ok, false);
  const s = ok(g.buy(base(), 'bow', NOW)).state;
  assert.equal(s.coins, 60);
  assert.equal(g.buy({ ...s, coins: 999 }, 'bow', NOW).ok, false);
  const e = g.toggleEquip(s, 'bow', NOW);
  assert.equal(e.equipped.hat, 'bow');
  assert.equal(g.toggleEquip(e, 'bow', NOW).equipped.hat, undefined);
  assert.equal(g.toggleEquip(base(), 'crown', NOW).equipped.hat, undefined);
});
test('missions can be claimed once', () => {
  assert.equal(g.claimMission(base(), 'daily_game', NOW).ok, false);
  const s = ok(g.finishGame(base(), 10, NOW)).state;
  const c = ok(g.claimMission(s, 'daily_game', NOW)).state;
  assert.equal(g.claimMission(c, 'daily_game', NOW).ok, false);
});
test('game coins have a daily cap that resets', () => {
  let s = base();
  for (let i = 0; i < 10; i++) s = ok(g.finishGame(s, 1000, NOW)).state;
  assert.equal(s.daily.gameCoins, g.DAILY_GAME_COIN_CAP);
  assert.equal(g.tick(s, NOW + 86_400_000).daily.gameCoins, 0);
  assert.equal(g.finishGame(s, NaN, NOW).ok, false);
});
test('chat rate limit', () => {
  let s = base();
  for (let i = 0; i < g.CHAT_PER_MINUTE; i++) s = g.recordUserChat(s, 'hi', String(i), NOW).state;
  assert.equal(g.canChat(s, NOW), false);
  assert.equal(g.canChat(s, NOW + 61_000), true);
});
test('mini-game rules', () => {
  const deck = makeDeck(() => 0.4);
  assert.equal(deck.length, 12);
  const mate = deck.findIndex((c) => c.id !== 0 && c.face === deck[0].face);
  assert.equal(resolvePair(deck, 0, mate).match, true);
  assert.equal(resolvePair(deck, 0, 0).match, false);
  for (const r of [0, 0.5, 0.999]) assert.notEqual(nextCell(4, 9, () => r), 4);
  assert.equal(scoreTap(1, '🧦'), 0);
});
test('demo AI is deterministic and memory aware', () => {
  const s = base();
  const memory = updateMemory([], 'Hi, my name is Aziza');
  const ctx = { pet: s.pet!, stats: s.stats, bond: 0, memory };
  assert.equal(demoReply('what is my name?', ctx), demoReply('what is my name?', ctx));
  assert.match(demoReply('what is my name?', ctx), /Aziza/);
  assert.deepEqual(updateMemory(memory, 'my name is Ali'), ['Owner name: Ali']);
});
