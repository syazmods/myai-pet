import type { Mood, Pet, Stats } from '../../types';
import { moodOf } from '../game/logic';
import { bondTier } from '../game/progression';

export interface PetContext { pet: Pet; stats: Stats; bond: number; memory: string[] }

const MOOD_LINE: Record<Mood, string> = {
  ecstatic: "I feel like I could float!", happy: "I'm having a good day.", content: "I'm feeling cozy.",
  hungry: 'My tummy is rumbling...', sleepy: "I'm so sleepy...", messy: 'I think I need a bath.', sad: 'I missed playing with you.',
};

const OPENERS: Record<Pet['personality'], string> = {
  cheerful: 'Yay!', shy: 'Um...', curious: 'Ooh!', sleepy: '*yawn*',
};

/** Deterministic offline replies: the same input and context always give the same output. */
export function demoReply(text: string, ctx: PetContext): string {
  const t = text.toLowerCase();
  const { pet } = ctx;
  const open = OPENERS[pet.personality];
  const close = bondTier(ctx.bond).min >= 80 ? ' You are my favorite person.' : '';
  if (/\b(my name)\b|ismim/.test(t)) {
    const name = ctx.memory.find((m) => m.startsWith('Owner name: '));
    if (name) return `${open} Your name is ${name.slice(12)}!${close}`;
  }
  if (/food|eat|hungry|ovqat/.test(t)) return `${open} I love ${pet.favoriteFood}. ${ctx.stats.hunger < 50 ? 'Could I have some now?' : 'My tummy is okay for now.'}`;
  if (/play|game|o'yna/.test(t)) return `${open} My favorite thing is ${pet.favoriteActivity}. ${ctx.stats.energy < 30 ? 'Maybe after a nap.' : "Let's go!"}`;
  if (/how are|feel|qalay|yaxshimi/.test(t)) return `${open} ${MOOD_LINE[moodOf(ctx.stats)]}${close}`;
  if (/love|miss|yaxshi ko/.test(t)) return `${open} I care about you too.${close}`;
  if (/hello|hi\b|salom/.test(t)) return `${open} Hello! I'm ${pet.name}. ${MOOD_LINE[moodOf(ctx.stats)]}`;
  return `${open} Tell me more! ${MOOD_LINE[moodOf(ctx.stats)]}${close}`;
}
