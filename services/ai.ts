import { demoReply, type PetContext } from '../features/ai/demo';
import { supabase } from './supabase';

export type AiReply =
  | { kind: 'ai'; text: string }
  | { kind: 'demo'; text: string; reason: string }
  | { kind: 'error'; error: string };

/** Never disguises a failure: demo replies carry a reason, failed requests return an error. */
export async function askPet(text: string, ctx: PetContext, opts: { signedIn: boolean; cloudAi: boolean; beforeRequest: () => Promise<void> }): Promise<AiReply> {
  const demo = (reason: string): AiReply => ({ kind: 'demo', text: demoReply(text, ctx), reason });
  if (!supabase) return demo('Supabase is not configured.');
  if (!opts.signedIn) return demo('Guest mode. Sign in to use AI chat.');
  if (!opts.cloudAi) return demo('Cloud AI is turned off in Settings.');
  try {
    await opts.beforeRequest();
    const { data, error } = await supabase.functions.invoke('chat', { body: { text } });
    if (error) {
      const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
      if (body?.code === 'AI_NOT_CONFIGURED') return demo('The server has no AI API key yet.');
      return { kind: 'error', error: body?.error ?? 'The AI service could not be reached.' };
    }
    if (typeof data?.reply !== 'string') return { kind: 'error', error: 'The AI service sent an invalid response.' };
    return { kind: 'ai', text: data.reply };
  } catch (e) {
    return { kind: 'error', error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}
