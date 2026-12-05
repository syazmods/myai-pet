import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { PetAvatar } from '../components/PetAvatar';
import { RequirePet } from '../components/RequirePet';
import { Room } from '../components/Room';
import { Button, Card, Empty, Screen, Txt, ui } from '../components/ui';
import { itemById } from '../features/game/catalog';
import { toggleEquip } from '../features/game/logic';
import { useGame } from '../hooks/useGame';

export default function Inventory() {
  const { update } = useGame();
  return (
    <RequirePet>{(pet, game) => {
      const owned = Object.entries(game.inventory).filter(([id, n]) => n > 0 && itemById(id));
      return (
        <Screen title="Inventory" back>
          <Room equipped={game.equipped}><PetAvatar name={pet.name} species={pet.species} color={pet.color} equipped={game.equipped} size={180} /></Room>
          <Button variant="soft" label="Change color or name" icon="🎨" onPress={() => router.push('/customize')} />
          {owned.length === 0 && <Empty emoji="🎒" title="Nothing here yet" body="Treats and decorations you buy appear here."><Button label="Shop" onPress={() => router.push('/shop')} /></Empty>}
          {owned.map(([id, n]) => {
            const i = itemById(id)!;
            const on = i.slot && game.equipped[i.slot] === id;
            return (
              <Card key={id} style={ui.between}>
                <Text style={{ fontSize: 34 }}>{i.emoji}</Text>
                <View style={{ flex: 1 }}><Txt variant="heading">{i.name}</Txt><Txt variant="small">{i.kind === 'food' ? `×${n} · use it from Feed` : on ? 'In use' : 'In your bag'}</Txt></View>
                {i.slot && <Button label={on ? 'Remove' : 'Equip'} variant={on ? 'soft' : 'primary'} onPress={() => update((s) => toggleEquip(s, id, Date.now()))} />}
              </Card>
            );
          })}
        </Screen>
      );
    }}</RequirePet>
  );
}
