import { View } from 'react-native';
import { PetAvatar } from '../components/PetAvatar';
import { RequirePet } from '../components/RequirePet';
import { Bar, Card, Screen, Txt, ui } from '../components/ui';
import { palette } from '../constants/theme';
import { PERSONALITIES } from '../features/game/catalog';
import { bondTier, dominantTrait, levelForXp, STAGES, stageForLevel } from '../features/game/progression';
import type { Trait } from '../types';

export default function Evolution() {
  return (
    <RequirePet>{(pet, game) => {
      const level = levelForXp(game.xp);
      const now = stageForLevel(level);
      const top = dominantTrait(game.traits);
      const max = Math.max(20, ...Object.values(game.traits));
      return (
        <Screen title="Evolution" back>
          <Card><Txt variant="heading">{PERSONALITIES[pet.personality]}{top ? ` and ${top}` : ''}</Txt><Txt variant="small">Bond: {bondTier(game.bond).name} ({game.bond})</Txt>
            {(Object.entries(game.traits) as [Trait, number][]).map(([k, v]) => <Bar key={k} icon="✨" label={`${k} (${v})`} value={(v / max) * 100} color={palette.pink} />)}
          </Card>
          {STAGES.map((s) => (
            <Card key={s.id} style={[ui.between, { opacity: level >= s.minLevel ? 1 : 0.55 }]}>
              <PetAvatar lite species={pet.species} color={pet.color} stage={s.id} size={90 * s.scale} name={s.name} />
              <View style={{ flex: 1 }}><Txt variant="heading">{s.name}{s.id === now.id ? ' ← now' : ''}</Txt><Txt variant="small">Level {s.minLevel}+ · {s.perk}</Txt></View>
            </Card>
          ))}
        </Screen>
      );
    }}</RequirePet>
  );
}
