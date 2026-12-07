import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { Button, Card, Chip, Screen, Txt, ui } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { useT, useTheme } from '../hooks/useTheme';
import { setDailyReminder } from '../services/reminders';
import { deleteSave } from '../services/storage';
import { supabase } from '../services/supabase';

export default function SettingsScreen() {
  const { prefs, setSettings, setPrefs, session, game, update, notify, reset, syncNow } = useGame();
  const { settings } = prefs;
  const t = useT();
  const th = useTheme();
  const [confirm, setConfirm] = useState<'chat' | 'reset' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);

  const toggle = (label: string, value: boolean, onValueChange: (v: boolean) => void) => (
    <View style={ui.between}><Txt>{t(label)}</Txt><Switch accessibilityLabel={t(label)} value={value} onValueChange={onValueChange} trackColor={{ true: th.primary, false: th.border }} /></View>
  );

  async function run() {
    setBusy(true);
    try {
      if (confirm === 'chat') {
        if (session && supabase) {
          const { error } = await supabase.from('conversations').delete().eq('user_id', session.user.id);
          if (error) throw error;
        }
        update((s) => ({ ...s, messages: [], memory: [], updatedAt: Date.now() }));
        notify('Chat history and memory cleared.');
      } else if (confirm === 'reset') {
        await reset(); router.replace('/');
      } else if (confirm === 'delete' && supabase && session) {
        const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
        if (error) throw new Error('Account was not deleted. Check your connection and that the delete-account function is deployed.');
        await deleteSave(session.user.id);
        await supabase.auth.signOut({ scope: 'local' });
        setPrefs({ guest: false }); router.replace('/auth');
      }
      setConfirm(null);
    } catch (e) { notify((e as Error).message); }
    setBusy(false);
  }

  async function signOut() {
    try { await syncNow(); } catch { return notify('Could not sync your latest progress. Try again when online.'); }
    const { error } = await supabase!.auth.signOut();
    if (error) return notify(error.message);
    setPrefs({ guest: false }); router.replace('/auth');
  }

  return (
    <Screen title="Settings" back>
      <Card>
        <Txt variant="heading">{t('Language')}</Txt>
        <View style={ui.row}><Chip label="English" selected={settings.language === 'en'} onPress={() => setSettings({ language: 'en' })} /><Chip label="O‘zbekcha" selected={settings.language === 'uz'} onPress={() => setSettings({ language: 'uz' })} /></View>
        <Txt variant="heading">{t('Theme')}</Txt>
        <View style={ui.row}>{(['system', 'light', 'dark'] as const).map((v) => <Chip key={v} label={v} selected={settings.theme === v} onPress={() => setSettings({ theme: v })} />)}</View>
      </Card>
      <Card>
        {toggle('Sounds', settings.sounds, (sounds) => setSettings({ sounds }))}
        {toggle('3D pet', settings.pet3d, (pet3d) => setSettings({ pet3d }))}
        {toggle('Daily reminder', settings.reminders, (reminders) => { setDailyReminder(reminders, game.pet?.name ?? 'Your pet').then(() => setSettings({ reminders })).catch((e) => notify(e.message)); })}
        <Txt variant="small">Notification: one friendly reminder at 18:00.</Txt>
      </Card>
      <Card>
        <Txt variant="heading">{t('Privacy')}</Txt>
        {toggle('Cloud AI chat', settings.cloudAi, (cloudAi) => setSettings({ cloudAi }))}
        <Txt variant="small">When on and signed in, your messages, pet details and remembered facts are sent through our server to an AI provider. When off, replies are scripted on this device. Signed-in progress is stored in Supabase.</Txt>
        <Txt variant="small">Remembered: {game.memory.length ? game.memory.join('; ') : 'nothing yet'}</Txt>
        <Button variant="soft" label="Clear chat and memory" onPress={() => setConfirm('chat')} />
      </Card>
      <Card>
        <Txt variant="heading">{t('Account')}</Txt>
        <Txt variant="small">{session?.user.email ?? 'Guest mode'}</Txt>
        {session ? <><Button variant="soft" label="Sign out" onPress={signOut} /><Button variant="danger" label="Delete account" onPress={() => setConfirm('delete')} /></>
          : <><Button variant="soft" label="Create account" onPress={() => router.push('/auth')} /><Button variant="danger" label="Start over" onPress={() => setConfirm('reset')} /></>}
      </Card>
      {confirm && (
        <Card style={{ borderWidth: 2, borderColor: th.danger }}>
          <Txt variant="heading">Are you sure?</Txt>
          <Txt>{confirm === 'chat' ? 'This erases the chat history and what your pet remembers.' : confirm === 'reset' ? 'This erases your pet and all guest progress.' : 'This permanently deletes your account and cloud data.'}</Txt>
          <Button variant="danger" label="Yes, continue" busy={busy} onPress={run} />
          <Button variant="soft" label="Cancel" onPress={() => setConfirm(null)} />
        </Card>
      )}
    </Screen>
  );
}
