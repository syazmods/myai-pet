import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Button, Card, Screen, Txt, ui } from '../../components/ui';
import { finishGame } from '../../features/game/logic';
import { makeDeck, memoryScore, resolvePair } from '../../features/game/minigames';
import { useGame } from '../../hooks/useGame';
import { useSound } from '../../hooks/useSound';
import { useTheme } from '../../hooks/useTheme';

export default function Memory() {
  const { act } = useGame();
  const th = useTheme();
  const sound = useSound();
  const [deck, setDeck] = useState(() => makeDeck());
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const won = deck.every((c) => c.matched);

  useEffect(() => {
    if (open.length !== 2) return;
    const result = resolvePair(deck, open[0], open[1]);
    const timer = setTimeout(() => {
      setDeck(result.deck); setOpen([]);
      if (result.match) sound('pop');
      if (result.deck.every((c) => c.matched)) { act((s, now) => finishGame(s, memoryScore(moves), now)); sound('chime'); }
    }, result.match ? 300 : 800);
    return () => clearTimeout(timer);
  }, [open]);

  const flip = (id: number) => {
    if (open.length >= 2 || open.includes(id) || deck[id].matched) return;
    if (open.length === 1) setMoves((m) => m + 1);
    setOpen([...open, id]);
  };
  return (
    <Screen title="Memory Match" back>
      <Txt variant="heading">Moves: {moves}</Txt>
      <Card style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {deck.map((c) => {
          const shown = c.matched || open.includes(c.id);
          return (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={shown ? `Card ${c.id + 1}, ${c.face}` : `Card ${c.id + 1}, hidden`} onPress={() => flip(c.id)}
              style={[ui.center, { flex: 0, padding: 0, width: '23%', aspectRatio: 0.8, borderRadius: 16, backgroundColor: shown ? th.soft : th.primary, opacity: c.matched ? 0.6 : 1 }]}>
              <Text style={{ fontSize: 30 }}>{shown ? c.face : '🐾'}</Text>
            </Pressable>
          );
        })}
      </Card>
      {won && <Button label="Play again" onPress={() => { setDeck(makeDeck()); setOpen([]); setMoves(0); }} />}
    </Screen>
  );
}
