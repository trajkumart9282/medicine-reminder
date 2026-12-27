import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () =>
    ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }) as Notifications.NotificationBehavior,
});

export async function setupNotifications(): Promise<boolean> {
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("doses", {
        name: "Dose reminders",
        // eslint-disable-next-line import/namespace
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#2F6FED",
        sound: "default",
        enableVibrate: true,
        showBadge: false,
      });
    } catch (e) {
      console.warn("Could not create notification channel", e);
    }
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== "granted") {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  return status === "granted";
}

export async function scheduleDoseReminder(
  medicineName: string,
  dose: string,
  time: string,
): Promise<string> {
  const [hour, minute] = time.split(":").map(Number);
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Time for your medicine",
      body: `${medicineName} \u00b7 ${dose}`,
      sound: true,
    },
    trigger: {
      type: "daily",
      hour,
      minute,
      channelId: "doses",
    } as Notifications.NotificationTriggerInput,
  });
}

export async function cancelReminders(ids: string[]) {
  for (const id of ids) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
}

// One-time reminders at 9:00 AM: 30 days before, 7 days before, and on expiry day
export async function scheduleExpiryReminders(
  medicineName: string,
  expiry: string, // 'YYYY-MM-DD'
): Promise<string[]> {
  const [y, m, d] = expiry.split("-").map(Number);
  const points = [
    { daysBefore: 30, text: "expires in 30 days" },
    { daysBefore: 7, text: "expires in 7 days" },
    { daysBefore: 0, text: "expires today" },
  ];

  const ids: string[] = [];
  for (const p of points) {
    const when = new Date(y, m - 1, d - p.daysBefore, 9, 0, 0);
    if (when.getTime() <= Date.now()) continue; // already in the past

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Medicine expiry",
        body: `${medicineName} ${p.text}.`,
        sound: true,
      },
      trigger: {
        type: "date",
        date: when,
        channelId: "doses",
      } as Notifications.NotificationTriggerInput,
    });
    ids.push(id);
  }
  return ids;
}
