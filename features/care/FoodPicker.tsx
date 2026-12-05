import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Card, Txt, ui } from '../../components/ui';
import { useGame } from '../../hooks/useGame';
import { SHOP } from '../game/catalog';

export function FoodPicker({ onPick }: { onPick: (id: string) => void }) {
  const { game } = useGame();
  const foods = SHOP.filter((i) => i.kind === 'food' && game.inventory[i.id] > 0);
  return (
    <Card>
      <Txt variant="heading">What&apos;s on the menu?</Txt>
      {foods.length === 0 && <Txt variant="small">The pantry is empty.</Txt>}
      <View style={ui.row}>
        {foods.map((f) => <Button key={f.id} variant="soft" icon={f.emoji} label={`${f.name} ×${game.inventory[f.id]}`} onPress={() => onPick(f.id)} />)}
        <Button label="Shop" icon="🛍️" onPress={() => router.push('/shop')} />
      </View>
    </Card>
  );
}
