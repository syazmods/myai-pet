import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { PetAvatar } from '../components/PetAvatar';
import { Button, Card, Chip, Field, Screen, Txt, ui } from '../components/ui';
import { itemById, PERSONALITIES, PET_COLORS, SPECIES } from '../features/game/catalog';
import { adopt, toggleEquip } from '../features/game/logic';
import { useGame } from '../hooks/useGame';
import { useTheme } from '../hooks/useTheme';
import type { Personality, Species } from '../types';

export default function Customize() {
  const { game, update, notify } = useGame();
  const params = useLocalSearchParams<{ species?: string }>();
  const th = useTheme();
  const editing = !!game.pet;
  const species: Species = game.pet?.species ?? (params.species && params.species in SPECIES ? (params.species as Species) : 'bunny');
  const [name, setName] = useState(game.pet?.name ?? '');
  const [color, setColor] = useState(game.pet?.color ?? PET_COLORS[0]);
  const [personality, setPersonality] = useState<Personality>(game.pet?.personality ?? 'cheerful');
  const accessories = Object.keys(game.inventory).map(itemById).filter((i) => i?.kind === 'accessory');

  function save() {
    if (name.trim().length < 1) return notify('Your pet needs a name.');
    if (editing) update((s) => ({ ...s, pet: { ...s.pet!, name: name.trim(), color, personality }, updatedAt: Date.now() }));
    else update((s) => adopt(s, { name, species, color, personality }, Date.now()));
    router.replace('/home');
  }

  return (
    <Screen title="Make it yours" back>
      <Card style={{ alignItems: 'center' }}><PetAvatar species={species} color={color} equipped={game.equipped} name={name || undefined} /></Card>
      <Card>
        <Field label="Name" value={name} onChangeText={setName} maxLength={20} placeholder="Mochi" />
        <Txt variant="small">Color</Txt>
        <View style={ui.row}>
          {PET_COLORS.map((c, i) => <Pressable key={c} accessibilityRole="button" accessibilityLabel={`Color ${i + 1}`} accessibilityState={{ selected: c === color }} onPress={() => setColor(c)} style={[ui.round, { backgroundColor: c, borderWidth: 4, borderColor: c === color ? th.primary : th.border }]} />)}
        </View>
        <Txt variant="small">Personality</Txt>
        <View style={ui.row}>
          {(Object.keys(PERSONALITIES) as Personality[]).map((p) => <Chip key={p} label={PERSONALITIES[p]} selected={p === personality} onPress={() => setPersonality(p)} />)}
        </View>
        <Txt variant="small">Accessories</Txt>
        {accessories.length === 0 && <Txt variant="small">Find bows, glasses and scarves in the Shop after adopting.</Txt>}
        <View style={ui.row}>
          {accessories.map((a) => <Chip key={a!.id} label={`${a!.emoji} ${a!.name}`} selected={game.equipped[a!.slot!] === a!.id} onPress={() => update((s) => toggleEquip(s, a!.id, Date.now()))} />)}
        </View>
      </Card>
      <Button label={editing ? 'Save' : 'Adopt'} onPress={save} disabled={!name.trim()} />
    </Screen>
  );
}
