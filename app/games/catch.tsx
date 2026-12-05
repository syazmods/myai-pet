import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Screen, Txt, ui } from '../../components/ui';
import { CATCH_SECONDS, nextCell, rollTreat, scoreTap } from '../../features/game/minigames';
import { finishGame } from '../../features/game/logic';
import { useGame } from '../../hooks/useGame';
import { useSound } from '../../hooks/useSound';
import { useTheme } from '../../hooks/useTheme';

export default function Catch() {
  const { act } = useGame();
  const th = useTheme();
  const sound = useSound();
  const [phase, setPhase] = useState<'ready' | 'on' | 'done'>('ready');
  const [left, setLeft] = useState(CATCH_SECONDS);
  const [score, setScore] = useState(0);
  const [target, setTarget] = useState({ cell: 4, treat: '🍪', turn: 0 });
  const hop = () => setTarget((t) => ({ cell: nextCell(t.cell, 9), treat: rollTreat(), turn: t.turn + 1 }));

  useEffect(() => {
    if (phase !== 'on') return;
    const timer = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    if (phase !== 'on') return;
    const timer = setTimeout(hop, 900);
    return () => clearTimeout(timer);
  }, [phase, target.turn]);
  useEffect(() => {
    if (phase === 'on' && left === 0) { setPhase('done'); act((s, now) => finishGame(s, score, now)); sound('chime'); }
  }, [left, phase]);

  const start = () => { setScore(0); setLeft(CATCH_SECONDS); setPhase('on'); hop(); };
  return (
    <Screen title="Treat Catch" back>
      <View style={ui.between}><Txt variant="heading">⏱ {left}s</Txt><Txt variant="heading">⭐ {score}</Txt></View>
      <Card style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {Array.from({ length: 9 }, (_, i) => {
          const here = phase === 'on' && target.cell === i;
          return (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={here ? (target.treat === '🧦' ? 'Sock, avoid' : 'Cookie, tap') : 'Empty spot'}
              onPress={() => { if (!here) return; setScore((s) => scoreTap(s, target.treat)); sound('pop'); hop(); }}
              style={{ width: '31%', aspectRatio: 1, borderRadius: 22, backgroundColor: th.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 42 }}>{here ? target.treat : ''}</Text>
            </Pressable>
          );
        })}
      </Card>
      {phase !== 'on' && <Button label={phase === 'ready' ? 'Start' : 'Play again'} onPress={start} />}
    </Screen>
  );
}
