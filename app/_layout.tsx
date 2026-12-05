import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button, Empty, Loading } from '../components/ui';
import { GameProvider, useGame } from '../hooks/useGame';
import { useTheme } from '../hooks/useTheme';
import { View } from 'react-native';

function Root() {
  const { ready, loadError, retry, reset } = useGame();
  const th = useTheme();
  if (loadError) return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: th.bg }}>
      <Empty emoji="🧩" title="We couldn't load your pet" body={loadError}>
        <Button label="Try again" onPress={retry} />
        <Button label="Reset data on this device" variant="danger" onPress={() => { reset(); }} />
      </Empty>
    </View>
  );
  if (!ready) return <Loading />;
  return (
    <>
      <StatusBar style={th.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: th.bg }, animation: 'fade_from_bottom' }} />
    </>
  );
}

export default function Layout() {
  return <SafeAreaProvider><GameProvider><Root /></GameProvider></SafeAreaProvider>;
}
