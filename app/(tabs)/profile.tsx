import { router } from 'expo-router';
import { PetAvatar } from '../../components/PetAvatar';
import { RequirePet } from '../../components/RequirePet';
import { Button, Card, Screen, Txt } from '../../components/ui';
import { levelForXp, bondTier, stageForLevel } from '../../features/game/progression';
import { useGame } from '../../hooks/useGame';

export default function Profile() {
  const { session, sync, syncError, syncNow, notify } = useGame();
  return (
    <RequirePet>{(pet, game) => (
      <Screen title="Profile">
        <Card style={{ alignItems: 'center' }}>
          <PetAvatar name={pet.name} species={pet.species} color={pet.color} equipped={game.equipped} stage={stageForLevel(levelForXp(game.xp)).id} size={150} />
          <Txt variant="heading">{pet.name}</Txt>
          <Txt variant="small">Level {levelForXp(game.xp)} · {bondTier(game.bond).name} · {Math.max(1, Math.ceil((Date.now() - pet.adoptedAt) / 86_400_000))} day(s) together</Txt>
        </Card>
        <Card>
          <Txt variant="heading">{session?.user.email ?? 'Guest'}</Txt>
          <Txt variant="small">{!session ? 'Saved on this device only.' : sync === 'error' ? `Sync problem: ${syncError}` : sync === 'syncing' ? 'Syncing…' : 'Cloud sync is on.'}</Txt>
          {session
            ? <Button variant="soft" label="Sync now" busy={sync === 'syncing'} onPress={() => { syncNow().then(() => notify('Up to date.')).catch((e) => notify(e.message)); }} />
            : <Button variant="soft" label="Create account" onPress={() => router.push('/auth')} />}
        </Card>
        <Txt variant="small">🪙 {game.coins} · ⭐ {game.xp} XP · 🏅 {game.achievements.length} badges · 🎮 {game.lifetime.game ?? 0} games</Txt>
        <Button label="Care" icon="🧴" onPress={() => router.push('/care')} />
        <Button label="Inventory" icon="🎒" onPress={() => router.push('/inventory')} />
        <Button label="Achievements" icon="🏅" onPress={() => router.push('/achievements')} />
        <Button label="Evolution" icon="🌱" onPress={() => router.push('/evolution')} />
        <Button label="Settings" icon="⚙️" variant="soft" onPress={() => router.push('/settings')} />
      </Screen>
    )}</RequirePet>
  );
}
