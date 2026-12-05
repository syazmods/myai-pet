import { LinearGradient } from 'expo-linear-gradient';
import { useNetworkState } from 'expo-network';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, shadow, space } from '../constants/theme';
import { useGame } from '../hooks/useGame';
import { useT, useTheme } from '../hooks/useTheme';

export function Txt({ children, variant = 'body', color, center }: { children: ReactNode; variant?: 'title' | 'heading' | 'body' | 'small'; color?: string; center?: boolean }) {
  const th = useTheme();
  return <Text accessibilityRole={variant === 'title' ? 'header' : undefined} style={[text[variant], { color: color ?? (variant === 'small' ? th.sub : th.text) }, center && { textAlign: 'center' }]}>{children}</Text>;
}

export function Screen({ children, title, back, scroll = true }: { children: ReactNode; title?: string; back?: boolean; scroll?: boolean }) {
  const th = useTheme();
  const t = useT();
  const net = useNetworkState();
  const Body = scroll ? ScrollView : View;
  return (
    <LinearGradient colors={th.gradient} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        {net.isConnected === false && <View accessibilityLiveRegion="polite" style={[ui.banner, { backgroundColor: th.soft }]}><Txt variant="small" center>📡 Offline. Progress is saved on this device.</Txt></View>}
        {(title || back) && (
          <View style={ui.header}>
            {back && <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={[ui.round, { backgroundColor: th.card }]}><Txt variant="heading">‹</Txt></Pressable>}
            {title && <Txt variant="title">{t(title)}</Txt>}
          </View>
        )}
        <Body style={{ flex: 1 }} {...(scroll ? { contentContainerStyle: ui.content, keyboardShouldPersistTaps: 'handled' as const } : {})}>
          {scroll ? children : <View style={[ui.content, { flex: 1 }]}>{children}</View>}
        </Body>
        <Toast />
      </SafeAreaView>
    </LinearGradient>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const th = useTheme();
  return <View style={[ui.card, shadow, { backgroundColor: th.card }, style]}>{children}</View>;
}

export function Button({ label, onPress, variant = 'primary', disabled, busy, icon, style }: { label: string; onPress: () => void; variant?: 'primary' | 'soft' | 'danger'; disabled?: boolean; busy?: boolean; icon?: string; style?: StyleProp<ViewStyle> }) {
  const th = useTheme();
  const t = useT();
  const bg = variant === 'primary' ? th.primary : th.soft;
  const fg = variant === 'primary' ? th.onPrimary : variant === 'danger' ? th.danger : th.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t(label)} accessibilityState={{ disabled: !!disabled, busy: !!busy }} disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [ui.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[ui.buttonText, { color: fg }]}>{icon ? `${icon}  ` : ''}{t(label)}</Text>}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const th = useTheme();
  const t = useT();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t(label)} accessibilityState={{ selected }} onPress={onPress} style={[ui.chip, { backgroundColor: selected ? th.primary : th.soft }]}>
      <Text style={{ fontWeight: '700', color: selected ? th.onPrimary : th.text }}>{t(label)}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const th = useTheme();
  const t = useT();
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="small">{t(props.label)}</Txt>
      <TextInput accessibilityLabel={t(props.label)} placeholderTextColor={th.sub} {...props} style={[ui.input, { color: th.text, backgroundColor: th.soft, borderColor: th.border }]} />
    </View>
  );
}

export function Bar({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  const th = useTheme();
  const t = useT();
  const v = Math.round(Math.max(0, Math.min(100, value)));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`${t(label)} ${v} percent`} style={{ gap: space.xs }}>
      <View style={ui.between}><Txt variant="small">{icon} {t(label)}</Txt><Txt variant="small">{v}%</Txt></View>
      <View style={[ui.track, { backgroundColor: th.soft }]}><View style={{ width: `${v}%`, height: '100%', borderRadius: radius.pill, backgroundColor: color }} /></View>
    </View>
  );
}

export function Empty({ emoji, title, body, children }: { emoji: string; title: string; body: string; children?: ReactNode }) {
  return <Card style={{ alignItems: 'center' }}><Text style={{ fontSize: 48 }}>{emoji}</Text><Txt variant="heading" center>{title}</Txt><Txt variant="small" center>{body}</Txt>{children}</Card>;
}

export function Loading({ label = 'Waking up your pet…' }: { label?: string }) {
  const th = useTheme();
  return <LinearGradient colors={th.gradient} style={ui.center}><ActivityIndicator size="large" color={th.primary} /><Txt>{label}</Txt></LinearGradient>;
}

function Toast() {
  const { notice } = useGame();
  const th = useTheme();
  const [visible, setVisible] = useState<number | null>(null);
  useEffect(() => {
    if (!notice || Date.now() - notice.id > 3200) return;
    setVisible(notice.id);
    const timer = setTimeout(() => setVisible(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);
  if (!notice || visible !== notice.id) return null;
  return <View pointerEvents="none" accessibilityLiveRegion="polite" style={[ui.toast, shadow, { backgroundColor: th.card, borderColor: th.primary }]}><Txt center>{notice.text}</Txt></View>;
}

export const ui = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.sm },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl, width: '100%', maxWidth: 560, alignSelf: 'center' },
  card: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  button: { minHeight: 48, borderRadius: radius.pill, paddingHorizontal: space.lg, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 15, fontWeight: '800' },
  chip: { minHeight: 40, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: 'center' },
  input: { minHeight: 48, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space.lg, fontSize: 16 },
  track: { height: 12, borderRadius: radius.pill, overflow: 'hidden' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl },
  round: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  banner: { padding: space.sm },
  toast: { position: 'absolute', left: space.lg, right: space.lg, bottom: space.lg, borderRadius: radius.md, borderWidth: 1, padding: space.md },
});
const text = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '900' }, heading: { fontSize: 19, fontWeight: '800' },
  body: { fontSize: 16, lineHeight: 22 }, small: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
});
