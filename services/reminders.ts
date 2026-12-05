import { Platform } from 'react-native';

/** One gentle local notification per day. Loaded lazily so unsupported runtimes fail with a message. */
export async function setDailyReminder(enabled: boolean, petName: string): Promise<void> {
  if (Platform.OS === 'web') throw new Error('Reminders are not available on web.');
  const N = await import('expo-notifications');
  await N.cancelAllScheduledNotificationsAsync();
  if (!enabled) return;
  if (Platform.OS === 'android') await N.setNotificationChannelAsync('daily', { name: 'Daily reminder', importance: N.AndroidImportance.DEFAULT });
  const { granted } = await N.requestPermissionsAsync();
  if (!granted) throw new Error('Notification permission was not granted.');
  await N.scheduleNotificationAsync({
    content: { title: `${petName} says hi 💜`, body: 'Come visit whenever you like.' },
    trigger: { type: N.SchedulableTriggerInputTypes.DAILY, hour: 18, minute: 0, channelId: 'daily' },
  });
}
