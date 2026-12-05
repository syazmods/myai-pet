import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { newGame, tick, type Result } from '../features/game/logic';
import { defaultPrefs, deleteSave, loadPrefs, loadSave, savePrefs, writeSave, type Prefs, type Save } from '../services/storage';
import { supabase } from '../services/supabase';
import { pullCloud, pushCloud } from '../services/sync';
import type { GameState, Settings } from '../types';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';
interface Ctx {
  ready: boolean; loadError: string | null; game: GameState; prefs: Prefs; session: Session | null;
  sync: SyncStatus; syncError: string | null; notice: { id: number; text: string } | null;
  update: (fn: (s: GameState) => GameState) => void;
  act: (fn: (s: GameState, now: number) => Result) => Result;
  notify: (text: string) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  setSettings: (s: Partial<Settings>) => void;
  syncNow: () => Promise<void>;
  reset: () => Promise<void>;
  retry: () => void;
}
const Context = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefsState] = useState(defaultPrefs);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [save, setSave] = useState<Save>(() => ({ state: newGame(Date.now()), revision: 0, dirty: false }));
  const [loadedOwner, setLoadedOwner] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sync, setSync] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Ctx['notice']>(null);
  const [attempt, setAttempt] = useState(0);
  const saveRef = useRef(save);
  const syncing = useRef<Promise<void> | null>(null);
  const userId = session?.user.id ?? null;
  const owner = userId ?? 'guest';
  const ownerRef = useRef(owner);
  ownerRef.current = owner;

  const commit = useCallback((next: Save) => { saveRef.current = next; setSave(next); }, []);
  const notify = useCallback((text: string) => setNotice({ id: Date.now() + Math.random(), text }), []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session)).finally(() => setAuthReady(true));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    setLoadedOwner(null); setLoadError(null); setSyncError(null); setSync('local');
    (async () => {
      const p = await loadPrefs();
      let local = await loadSave(owner);
      if (userId) {
        try {
          const cloud = await pullCloud();
          if (cloud && (!local || !local.state.pet || cloud.revision !== local.revision)) local = { ...cloud, dirty: false };
          else if (!cloud) {
            // First sign-in: move guest progress into the account (once).
            const guest = local ? null : await loadSave('guest');
            if (guest?.state.pet) { local = { state: guest.state, revision: 0, dirty: true }; await writeSave(owner, local); await deleteSave('guest'); }
            else if (local) local = { ...local, revision: 0, dirty: true };
          }
          if (!cancelled) setSync('synced');
        } catch (e) {
          if (!cancelled) { setSync('error'); setSyncError(e instanceof Error ? e.message : 'Sync failed.'); }
        }
      }
      if (cancelled) return;
      const base = local ?? { state: newGame(Date.now()), revision: 0, dirty: false };
      setPrefsState(p);
      commit({ ...base, state: tick(base.state, Date.now()) });
      setLoadedOwner(owner);
    })().catch((e) => { if (!cancelled) setLoadError(e instanceof Error ? e.message : 'Could not load your pet.'); });
    return () => { cancelled = true; };
  }, [authReady, owner, userId, attempt, commit]);

  const ready = loadedOwner === owner;

  const update = useCallback((fn: (s: GameState) => GameState) => {
    const prev = saveRef.current;
    const state = fn(prev.state);
    if (state !== prev.state) commit({ ...prev, state, dirty: true });
  }, [commit]);

  const act = useCallback((fn: (s: GameState, now: number) => Result) => {
    const result = fn(saveRef.current.state, Date.now());
    if (result.ok) { update(() => result.state); notify([result.message, ...result.events].join('\n')); }
    else notify(result.message);
    return result;
  }, [update, notify]);

  useEffect(() => {
    if (!ready) return;
    writeSave(owner, save).catch(() => notify('Could not save on this device. Check free storage.'));
  }, [save, ready, owner, notify]);

  const syncNow = useCallback(async () => {
    if (!userId) return;
    if (syncing.current) await syncing.current.catch(() => {});
    const run = async () => {
      const sent = saveRef.current;
      if (!sent.dirty || !sent.state.pet) return;
      setSync('syncing');
      try {
        const rev = await pushCloud(sent.state, sent.revision);
        if (ownerRef.current !== userId) return;
        if (rev === 'conflict') {
          const cloud = await pullCloud();
          if (cloud) { commit({ ...cloud, dirty: false }); notify('Loaded newer progress from your other device.'); }
        } else {
          const now = saveRef.current;
          commit({ ...now, revision: rev, dirty: now.state !== sent.state });
        }
        setSync('synced'); setSyncError(null);
      } catch (e) {
        setSync('error'); setSyncError(e instanceof Error ? e.message : 'Sync failed.');
        throw e;
      }
    };
    syncing.current = run();
    return syncing.current;
  }, [userId, commit, notify]);

  useEffect(() => {
    if (!ready || !userId || !save.dirty) return;
    const timer = setTimeout(() => { syncNow().catch(() => {}); }, 4000);
    return () => clearTimeout(timer);
  }, [save, ready, userId, syncNow]);

  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(() => commit({ ...saveRef.current, state: tick(saveRef.current.state, Date.now()) }), 30_000);
    return () => clearInterval(timer);
  }, [ready, commit]);

  const setPrefs = useCallback((patch: Partial<Prefs>) => setPrefsState((p) => {
    const next = { ...p, ...patch };
    savePrefs(next).catch(() => {});
    return next;
  }), []);
  const setSettings = useCallback((patch: Partial<Settings>) => setPrefsState((p) => {
    const next = { ...p, settings: { ...p.settings, ...patch } };
    savePrefs(next).catch(() => {});
    return next;
  }), []);

  /** Guest: erases the local save. Signed in: erases this device's copy and reloads from the cloud. */
  const reset = useCallback(async () => { await deleteSave(owner); setLoadedOwner(null); setAttempt((n) => n + 1); }, [owner]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo<Ctx>(() => ({ ready, loadError, game: save.state, prefs, session, sync, syncError, notice, update, act, notify, setPrefs, setSettings, syncNow, reset, retry }),
    [ready, loadError, save.state, prefs, session, sync, syncError, notice, update, act, notify, setPrefs, setSettings, syncNow, reset, retry]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useGame() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
