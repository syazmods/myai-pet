import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { PetAvatar } from '../components/PetAvatar';
import { Button, Card, Screen, Txt, ui } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { useTheme } from '../hooks/useTheme';
import type { Species } from '../types';

const SLIDES: { species: Species; color: string; title: string; body: string }[] = [
  { species: 'bunny', color: '#FFB7D5', title: 'Adopt a tiny friend', body: 'Pick a creature, give it a name and make it yours.' },
  { species: 'cat', color: '#AEDBFF', title: 'Care and play', body: 'Meals, baths, naps and mini-games help your pet grow.' },
  { species: 'dragon', color: '#C9B6FF', title: 'Chat and bond', body: 'Talk together and watch a personality develop.' },
];

export default function Onboarding() {
  const [i, setI] = useState(0);
  const { setPrefs } = useGame();
  const th = useTheme();
  const slide = SLIDES[i];
  const done = () => { setPrefs({ onboarded: true }); router.replace('/auth'); };
  return (
    <Screen>
      <Animated.View key={i} entering={FadeInRight}>
        <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
          <PetAvatar lite species={slide.species} color={slide.color} size={210} />
          <Txt variant="title" center>{slide.title}</Txt>
          <Txt center>{slide.body}</Txt>
        </Card>
      </Animated.View>
      <View accessibilityLabel={`Slide ${i + 1} of 3`} style={[ui.row, { justifyContent: 'center' }]}>
        {SLIDES.map((_, n) => <View key={n} style={{ width: n === i ? 26 : 10, height: 10, borderRadius: 5, backgroundColor: n === i ? th.primary : th.border }} />)}
      </View>
      <Button label={i < 2 ? 'Next' : 'Get started'} onPress={() => (i < 2 ? setI(i + 1) : done())} />
      {i < 2 && <Button label="Skip" variant="soft" onPress={done} />}
    </Screen>
  );
}
