import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Chip, Field, Screen, Txt, ui } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { useTheme } from '../hooks/useTheme';
import { supabase } from '../services/supabase';

export default function Auth() {
  const { setPrefs, session, game } = useGame();
  const th = useTheme();
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const next = () => router.replace(game.pet ? '/home' : '/select');
  useEffect(() => { if (session) next(); }, [session]);

  async function submit() {
    if (!supabase) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim()) || password.length < 8) return setMessage({ text: 'Enter a valid email and a password of at least 8 characters.', error: true });
    setBusy(true); setMessage(null);
    const creds = { email: email.trim(), password };
    const { data, error } = mode === 'signup' ? await supabase.auth.signUp(creds) : await supabase.auth.signInWithPassword(creds);
    setBusy(false);
    if (error) setMessage({ text: error.message, error: true });
    else if (!data.session) setMessage({ text: 'Check your email to confirm your account, then log in.', error: false });
  }

  return (
    <Screen title="MyAI Pet">
      <Card>
        <View style={ui.row}>
          <Chip label="Sign up" selected={mode === 'signup'} onPress={() => setMode('signup')} />
          <Chip label="Log in" selected={mode === 'login'} onPress={() => setMode('login')} />
        </View>
        {!supabase && <Txt variant="small" color={th.danger}>Accounts are unavailable: Supabase is not configured (see .env.example). Guest mode works fully.</Txt>}
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        {message && <Txt variant="small" color={message.error ? th.danger : th.primary}>{message.text}</Txt>}
        <Button label={mode === 'signup' ? 'Sign up' : 'Log in'} onPress={submit} busy={busy} disabled={!supabase} />
      </Card>
      <Button label="Continue as guest" variant="soft" onPress={() => { setPrefs({ guest: true }); next(); }} />
      <Txt variant="small" center>Guest progress stays on this device.</Txt>
    </Screen>
  );
}
