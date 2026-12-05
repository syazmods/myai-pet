import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { PetAvatar } from '../../components/PetAvatar';
import { RequirePet } from '../../components/RequirePet';
import { Room } from '../../components/Room';
import { StatsCard } from '../../components/Stats';
import { Bar, Button, Card, Screen, Txt, ui } from '../../components/ui';
import { FoodPicker } from '../../features/care/FoodPicker';
import { useCare } from '../../features/care/useCare';
import { MOOD_LABEL, moodOf } from '../../features/game/logic';
import { levelProgress, stageForLevel } from '../../features/game/progression';
import { useT, useTheme } from '../../hooks/useTheme';

export default function Home() {
  const { run, reaction, celebrate } = useCare();
  const [food, setFood] = useState(false);
  const t = useT();
  const th = useTheme();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <RequirePet>{(pet, game) => {
      const mood = moodOf(game.stats);
      const xp = levelProgress(game.xp);
      return (
        <Screen>
          <View style={ui.between}>
            <View style={{ flex: 1 }}><Txt variant="small">{t(greeting)} 👋</Txt><Txt variant="title">{pet.name}</Txt><Txt variant="small">{t('Level')} {xp.level} · {MOOD_LABEL[mood]}</Txt></View>
            <Card style={{ paddingVertical: 8 }}><Txt variant="heading">🪙 {game.coins}</Txt></Card>
          </View>
          <Room equipped={game.equipped} celebrate={celebrate} asleep={reaction?.action === 'sleep'}>
            <PetAvatar name={pet.name} species={pet.species} color={pet.color} mood={mood} equipped={game.equipped} stage={stageForLevel(xp.level).id} reaction={reaction} onPress={() => run('cuddle')} />
          </Room>
          <Bar icon="⭐" label={`XP ${xp.current}/${xp.needed}`} value={xp.ratio * 100} color={th.primary} />
          <View style={ui.row}>
            {([['Feed', '🍎', () => setFood((v) => !v)], ['Play', '🎾', () => run('play')], ['Clean', '🫧', () => run('clean')], ['Sleep', '🌙', () => run('sleep')]] as const).map(([label, icon, onPress]) => (
              <Button key={label} label={label} icon={icon} onPress={onPress} style={{ flexGrow: 1, flexBasis: '45%' }} />
            ))}
          </View>
          {food && <FoodPicker onPick={(id) => { run('feed', id); setFood(false); }} />}
          <StatsCard stats={game.stats} />
          <View style={ui.row}>
            <Button variant="soft" label="Care" icon="🧴" onPress={() => router.push('/care')} />
            <Button variant="soft" label="Decorate room" icon="🛋️" onPress={() => router.push('/inventory')} />
            <Button variant="soft" label="Missions" icon="🏅" onPress={() => router.push('/achievements')} />
          </View>
        </Screen>
      );
    }}</RequirePet>
  );
}
