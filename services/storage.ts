import AsyncStorage from '@react-native-async-storage/async-storage';
import { newGame } from '../features/game/logic';
import type { GameState, Settings } from '../types';

export interface Save { state: GameState; revision: number; dirty: boolean }
export interface Prefs { onboarded: boolean; guest: boolean; settings: Settings }

export const defaultPrefs: Prefs = { onboarded: false, guest: false, settings: { language: 'en', theme: 'system', sounds: true, reminders: false, cloudAi: true, pet3d: true } };
const saveKey = (owner: string) => `myaipet:save:${owner}`;
const PREFS = 'myaipet:prefs';

export async function loadPrefs(): Promise<Prefs> {
  const raw = await AsyncStorage.getItem(PREFS);
  if (!raw) return defaultPrefs;
  try {
    const p = JSON.parse(raw);
    return { ...defaultPrefs, ...p, settings: { ...defaultPrefs.settings, ...p.settings } };
  } catch { return defaultPrefs; }
}
export const savePrefs = (p: Prefs) => AsyncStorage.setItem(PREFS, JSON.stringify(p));

/** Throws on a corrupt save so the UI can offer a reset instead of silently erasing the pet. */
export async function loadSave(owner: string): Promise<Save | null> {
  const raw = await AsyncStorage.getItem(saveKey(owner));
  if (!raw) return null;
  const s = JSON.parse(raw) as Save;
  if (s?.state?.version !== 1) throw new Error('This save file could not be read.');
  return { ...s, state: { ...newGame(Date.now()), ...s.state } };
}
export const writeSave = (owner: string, s: Save) => AsyncStorage.setItem(saveKey(owner), JSON.stringify(s));
export const deleteSave = (owner: string) => AsyncStorage.removeItem(saveKey(owner));
