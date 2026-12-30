// src/features/reminder/notification-phone.ts
// Android's side of the reminder: the permission, and planning notifications that the phone makes by itself. Nothing is sent from a server.
import * as Notifications from 'expo-notifications';
// The namespace above does not show this one to the lint rules.
import { AndroidImportance } from 'expo-notifications';

import type { NotificationPhone, Permission } from './reminders';
import { sayReminder } from './words';

const CHANNEL = 'reminder';

type Status = Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>;
const toPermission = ({ granted, canAskAgain }: Status): Permission => (granted ? 'granted' : canAskAgain ? 'canAsk' : 'refused');

// Without this, a reminder that comes while the app is open would not be shown.
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

export const notificationPhone: NotificationPhone = {
  permission: async () => toPermission(await Notifications.getPermissionsAsync()),

  async ask() {
    // Android shows its question only when the app has a channel already.
    await openChannel();
    const answer = await Notifications.requestPermissionsAsync();
    return answer.granted ? 'granted' : 'refused';
  },

  async plan(reminders, account) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (reminders.length === 0) return;
    await openChannel();
    for (const { day, at } of reminders) {
      await Notifications.scheduleNotificationAsync({
        content: { ...sayReminder(day), data: { day, account } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
  },

  async clear() {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  },
};

const openChannel = () => Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Evening reminder', importance: AndroidImportance.DEFAULT });
