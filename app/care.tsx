import { PetAvatar } from '../components/PetAvatar';
import { RequirePet } from '../components/RequirePet';
import { Room } from '../components/Room';
import { StatsCard } from '../components/Stats';
import { Button, Screen, Txt } from '../components/ui';
import { FoodPicker } from '../features/care/FoodPicker';
import { useCare } from '../features/care/useCare';
import { MOOD_LABEL, moodOf } from '../features/game/logic';

export default function Care() {
  const { run, reaction, celebrate } = useCare();
  return (
    <RequirePet>{(pet, game) => (
      <Screen title="Care" back>
        <Room equipped={game.equipped} celebrate={celebrate} asleep={reaction?.action === 'sleep'}>
          <PetAvatar name={pet.name} species={pet.species} color={pet.color} mood={moodOf(game.stats)} equipped={game.equipped} reaction={reaction} onPress={() => run('cuddle')} />
        </Room>
        <Txt center>{pet.name}: {MOOD_LABEL[moodOf(game.stats)]}. Loves {pet.favoriteFood} and {pet.favoriteActivity}.</Txt>
        <StatsCard stats={game.stats} />
        <FoodPicker onPick={(id) => run('feed', id)} />
        <Button label="Give a bath" icon="🛁" onPress={() => run('clean')} />
        <Button label="Tuck in for a nap" icon="🌙" onPress={() => run('sleep')} />
        <Button label="Play" icon="🎾" onPress={() => run('play')} />
        <Button label="Cuddle" icon="💗" variant="soft" onPress={() => run('cuddle')} />
      </Screen>
    )}</RequirePet>
  );
}
