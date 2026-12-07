import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { PetAvatar } from '../components/PetAvatar';
import { Button, Card, Screen, Txt } from '../components/ui';
import { PET_COLORS, SPECIES } from '../features/game/catalog';
import { useTheme } from '../hooks/useTheme';
import type { Species } from '../types';

export default function Select() {
  const [picked, setPicked] = useState<Species>('bunny');
  const th = useTheme();
  return (
    <Screen title="Choose your friend">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {(Object.keys(SPECIES) as Species[]).map((id, i) => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={SPECIES[id].label} accessibilityState={{ selected: picked === id }} onPress={() => setPicked(id)} style={{ flexGrow: 1, flexBasis: '45%' }}>
            <Card style={{ alignItems: 'center', borderWidth: 3, borderColor: picked === id ? th.primary : 'transparent' }}>
              <PetAvatar lite species={id} color={PET_COLORS[[0, 1, 2, 4][i]]} size={110} />
              <Txt variant="heading" center>{SPECIES[id].label}</Txt>
              <Txt variant="small" center>{SPECIES[id].blurb}</Txt>
            </Card>
          </Pressable>
        ))}
      </View>
      <Button label="Next" onPress={() => router.push({ pathname: '/customize', params: { species: picked } })} />
    </Screen>
  );
}
