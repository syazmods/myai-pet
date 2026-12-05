import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useT, useTheme } from '../../hooks/useTheme';

const TABS = [['home', 'Home', '🏠'], ['chat', 'Chat', '💬'], ['play', 'Play', '🎮'], ['shop', 'Shop', '🛍️'], ['profile', 'Profile', '🙂']] as const;

export default function TabLayout() {
  const th = useTheme();
  const t = useT();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: th.primary, tabBarInactiveTintColor: th.sub, tabBarStyle: { backgroundColor: th.card, borderTopColor: th.border } }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title: t(title), tabBarAccessibilityLabel: t(title), tabBarIcon: ({ focused }) => <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.6 }}>{icon}</Text> }} />
      ))}
    </Tabs>
  );
}
