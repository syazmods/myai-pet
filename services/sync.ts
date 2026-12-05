import type { ChatMessage, GameState } from '../types';
import { supabase } from './supabase';

export interface CloudSave { state: GameState; revision: number }

export async function pullCloud(): Promise<CloudSave | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('load_game_state');
  if (error) throw new Error(error.message);
  if (!data) return null;
  const history = await supabase.from('messages').select('id, role, content, source, created_at').order('created_at', { ascending: false }).limit(100);
  if (history.error) throw new Error(history.error.message);
  const messages: ChatMessage[] = history.data.reverse().map((m) => ({ id: m.id, role: m.role, text: m.content, source: m.source ?? undefined, at: Date.parse(m.created_at) }));
  return { revision: data.revision, state: { ...data.state, messages } };
}

/** Server validates the snapshot. Returns the new revision, or "conflict" if another device saved first. */
export async function pushCloud(state: GameState, baseRevision: number): Promise<number | 'conflict'> {
  if (!supabase) throw new Error('Cloud sync is not configured.');
  const { messages: _local, ...snapshot } = state;
  const { data, error } = await supabase.rpc('sync_game_state', { p_state: snapshot, p_base_revision: baseRevision });
  if (error) {
    if (error.message.includes('revision_conflict')) return 'conflict';
    throw new Error(error.message);
  }
  return data as number;
}
