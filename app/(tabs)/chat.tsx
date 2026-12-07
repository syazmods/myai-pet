import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { PetAvatar } from '../../components/PetAvatar';
import { RequirePet } from '../../components/RequirePet';
import { Button, Card, Empty, Field, Screen, Txt, ui } from '../../components/ui';
import { updateMemory } from '../../features/ai/memory';
import { canChat, moodOf, MAX_MESSAGES, recordUserChat } from '../../features/game/logic';
import { useGame } from '../../hooks/useGame';
import { useTheme } from '../../hooks/useTheme';
import { makeId } from '../../lib/id';
import { askPet } from '../../services/ai';

export default function Chat() {
  const { game, session, prefs, update, notify, syncNow } = useGame();
  const th = useTheme();
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<{ text: string; retry: string } | null>(null);
  const [demoReason, setDemoReason] = useState<string | null>(null);
  const [talk, setTalk] = useState(false);
  const list = useRef<ScrollView>(null);
  const busy = useRef(false);
  useEffect(() => { list.current?.scrollToEnd({ animated: true }); }, [game.messages.length, typing]);

  async function request(text: string) {
    busy.current = true; setTyping(true); setError(null);
    const snapshot = latest.current;
    const reply = await askPet(text, { pet: snapshot.pet!, stats: snapshot.stats, bond: snapshot.bond, memory: snapshot.memory }, { signedIn: !!session, cloudAi: prefs.settings.cloudAi, beforeRequest: syncNow });
    if (reply.kind === 'error') setError({ text: reply.error, retry: text });
    else {
      if (reply.kind === 'demo') await new Promise((r) => setTimeout(r, 500));
      setDemoReason(reply.kind === 'demo' ? reply.reason : null);
      setTalk(true); setTimeout(() => setTalk(false), 2600);
      update((s) => ({ ...s, messages: [...s.messages, { id: makeId(), role: 'pet' as const, text: reply.text, at: Date.now(), source: reply.kind }].slice(-MAX_MESSAGES), updatedAt: Date.now() }));
    }
    busy.current = false; setTyping(false);
  }

  const latest = useRef(game);
  latest.current = game;

  function send() {
    const text = draft.trim();
    if (!text || busy.current) return;
    if (!canChat(game, Date.now())) return notify("Let's take a tiny breather. Try again in a minute.");
    const r = recordUserChat(game, text, makeId(), Date.now());
    const next = { ...r.state, memory: updateMemory(r.state.memory, text) };
    latest.current = next;
    update(() => next);
    if (r.events.length) notify(r.events.join('\n'));
    setDraft('');
    request(text);
  }

  const expectDemo = !session || !prefs.settings.cloudAi;
  return (
    <RequirePet>{(pet, g) => (
      <Screen title="Chat" scroll={false}>
        {(expectDemo || demoReason) && <View style={[ui.banner, { backgroundColor: th.soft, borderRadius: 12 }]}><Txt variant="small" center>🧪 DEMO MODE: scripted replies, not AI. {demoReason ?? (session ? 'Cloud AI is turned off.' : 'Sign in to use AI chat.')}</Txt></View>}
        <View style={{ alignItems: 'center' }}><PetAvatar name={pet.name} species={pet.species} color={pet.color} mood={moodOf(g.stats)} equipped={g.equipped} size={150} talking={talk} /></View>
        <KeyboardAvoidingView style={{ flex: 1, gap: 12 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={{ gap: 8 }}>
            {game.messages.length === 0 && <Empty emoji="💬" title={`Say hi to ${pet.name}`} body={`Try asking what ${pet.name} likes to eat.`} />}
            {game.messages.map((m) => (
              <View key={m.id} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                <Card style={{ padding: 12, gap: 2, backgroundColor: m.role === 'user' ? th.soft : th.card }}>
                  <Txt>{m.text}</Txt>
                  {m.role === 'pet' && <Txt variant="small">{pet.name}{m.source === 'demo' ? ' · demo' : ' · AI'}</Txt>}
                </Card>
              </View>
            ))}
            {typing && <Txt variant="small">{pet.name} is typing…</Txt>}
            {error && <Card><Txt variant="small" color={th.danger}>⚠️ No reply: {error.text}</Txt><Button variant="soft" label="Try again" onPress={() => request(error.retry)} /></Card>}
          </ScrollView>
          <Field label="Message" value={draft} onChangeText={setDraft} maxLength={500} placeholder={`Talk to ${pet.name}`} onSubmitEditing={send} returnKeyType="send" />
          <Button label="Send" onPress={send} disabled={!draft.trim() || typing} />
        </KeyboardAvoidingView>
      </Screen>
    )}</RequirePet>
  );
}
