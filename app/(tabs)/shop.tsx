import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Chip, Screen, Txt, ui } from '../../components/ui';
import { SHOP } from '../../features/game/catalog';
import { buy } from '../../features/game/logic';
import { levelForXp } from '../../features/game/progression';
import { useGame } from '../../hooks/useGame';
import type { ItemKind } from '../../types';

const KINDS: [ItemKind, string][] = [['food', 'Food'], ['accessory', 'Accessories'], ['toy', 'Toys'], ['decor', 'Decor']];

export default function Shop() {
  const { game, act } = useGame();
  const [kind, setKind] = useState<ItemKind>('food');
  const level = levelForXp(game.xp);
  return (
    <Screen title="Shop">
      <View style={ui.between}><Txt variant="heading">🪙 {game.coins}</Txt><Button variant="soft" label="Inventory" icon="🎒" onPress={() => router.push('/inventory')} /></View>
      <View style={ui.row}>{KINDS.map(([k, label]) => <Chip key={k} label={label} selected={k === kind} onPress={() => setKind(k)} />)}</View>
      {SHOP.filter((i) => i.kind === kind).map((i) => {
        const owned = game.inventory[i.id] ?? 0;
        const locked = level < i.minLevel;
        const done = kind !== 'food' && owned > 0;
        return (
          <Card key={i.id} style={ui.between}>
            <Text style={{ fontSize: 36 }}>{i.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Txt variant="heading">{i.name}</Txt>
              <Txt variant="small">{locked ? `🔒 Level ${i.minLevel}` : `🪙 ${i.price}${kind === 'food' ? ` · you have ${owned}` : ''}`}</Txt>
            </View>
            <Button label={done ? 'Owned' : 'Buy'} disabled={locked || done || game.coins < i.price} onPress={() => act((s, now) => buy(s, i.id, now))} />
          </Card>
        );
      })}
    </Screen>
  );
}
