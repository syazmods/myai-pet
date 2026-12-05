import { Text, View } from 'react-native';
import { palette } from '../constants/theme';
import { Bar, Button, Card, Screen, Txt, ui } from '../components/ui';
import { claimMission } from '../features/game/logic';
import { ACHIEVEMENTS, MISSIONS } from '../features/game/progression';
import { useGame } from '../hooks/useGame';

export default function Achievements() {
  const { game, act } = useGame();
  return (
    <Screen title="Achievements" back>
      <Txt variant="heading">Missions</Txt>
      {MISSIONS.map((m) => {
        const n = Math.min(m.goal, game.daily.progress[m.metric] ?? 0);
        const claimed = game.daily.claimed.includes(m.id);
        return (
          <Card key={m.id}>
            <Bar icon="🎯" label={`${m.title} (${n}/${m.goal})`} value={(n / m.goal) * 100} color={palette.lavender} />
            <View style={ui.between}><Txt variant="small">🪙 {m.reward} · ⭐ {m.xp}</Txt><Button label={claimed ? 'Claimed' : 'Claim'} disabled={claimed || n < m.goal} onPress={() => act((s, now) => claimMission(s, m.id, now))} /></View>
          </Card>
        );
      })}
      <Txt variant="heading">Badges</Txt>
      {ACHIEVEMENTS.map((a) => {
        const got = game.achievements.includes(a.id);
        return (
          <Card key={a.id} style={[ui.between, { opacity: got ? 1 : 0.65 }]}>
            <Text style={{ fontSize: 34 }}>{got ? a.emoji : '🔒'}</Text>
            <View style={{ flex: 1 }}><Txt variant="heading">{a.name}</Txt><Txt variant="small">{a.description} · 🪙 {a.reward}{got ? ' · earned' : ''}</Txt></View>
          </Card>
        );
      })}
    </Screen>
  );
}
