import { router } from 'expo-router';
import { Button, Card, Screen, Txt } from '../../components/ui';
import { DAILY_GAME_COIN_CAP } from '../../features/game/logic';
import { useGame } from '../../hooks/useGame';

export default function Play() {
  const { game } = useGame();
  return (
    <Screen title="Play">
      <Card><Txt variant="heading">🍪 Treat Catch</Txt><Txt>Tap the cookies as they hop around. Avoid the socks!</Txt><Button label="Play Treat Catch" onPress={() => router.push('/games/catch')} /></Card>
      <Card><Txt variant="heading">🧠 Memory Match</Txt><Txt>Find all six pairs in as few moves as you can.</Txt><Button label="Play Memory Match" onPress={() => router.push('/games/memory')} /></Card>
      <Txt variant="small" center>Game coins today: {game.daily.gameCoins}/{DAILY_GAME_COIN_CAP}</Txt>
    </Screen>
  );
}
