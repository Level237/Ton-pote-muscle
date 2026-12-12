import { api } from '@/lib/api';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDER_CHANNEL_ID = 'training-reminders-v2';
const REMINDER_KIND = 'workout-reminder';
const NOTIFICATION_SOUND = 'notification-chime.wav';

let initialized = false;
let channelPromise: Promise<unknown> | null = null;

export function initLocalNotifications() {
    if (Platform.OS === 'web') {
        return;
    }

    if (!initialized) {
        initialized = true;
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowBanner: true,
                shouldShowList: true,
                shouldPlaySound: true,
                shouldSetBadge: false,
            }),
        });
    }

    if (Platform.OS === 'android' && !channelPromise) {
        channelPromise = Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
            name: 'Rappels d’entraînement',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 200, 120, 200],
            lightColor: '#E6F419',
            sound: NOTIFICATION_SOUND,
        });
    }
}

async function ensureChannel(): Promise<void> {
    initLocalNotifications();
    if (channelPromise) {
        await channelPromise;
    }
}

export async function ensureNotificationPermission(): Promise<boolean> {
    if (Platform.OS === 'web') {
        return false;
    }

    initLocalNotifications();

    const current = await Notifications.getPermissionsAsync();
    if (current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
        return true;
    }

    const requested = await Notifications.requestPermissionsAsync();
    return (
        requested.granted ||
        requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    );
}

async function cancelExistingReminders(): Promise<void> {
    if (Platform.OS === 'web') {
        return;
    }
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const targets = scheduled.filter(
        (item) => item.content.data?.kind === REMINDER_KIND,
    );
    await Promise.all(
        targets.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
    );
}

export async function syncWorkoutReminders(
    enabled: boolean,
    hour = 8,
    minute = 30,
): Promise<boolean> {
    if (Platform.OS === 'web') {
        return false;
    }

    await ensureChannel();
    await cancelExistingReminders();

    if (!enabled) {
        return true;
    }

    const granted = await ensureNotificationPermission();
    if (!granted) {
        return false;
    }
    await ensureChannel();

    await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Ton Pote Musclé',
            body: 'Ta séance du jour est prête. Garde le rythme aujourd’hui.',
            sound: NOTIFICATION_SOUND,
            data: { kind: REMINDER_KIND, route: '/(home)' },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
        },
    });

    return true;
}

export async function scheduleTestWorkoutNotification(): Promise<boolean> {
    if (Platform.OS === 'web') {
        return false;
    }

    const granted = await ensureNotificationPermission();
    if (!granted) {
        return false;
    }
    await ensureChannel();

    await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Ton Pote Musclé',
            body: 'Rappel test : tout est prêt pour ta prochaine séance.',
            sound: NOTIFICATION_SOUND,
            data: { kind: 'workout-test', route: '/(home)' },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 2,
            repeats: false,
            channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
        },
    });

    return true;
}

export async function registerForExpoPushToken(): Promise<string | null> {
    if (Platform.OS === 'web' || !Device.isDevice) {
        return null;
    }

    const granted = await ensureNotificationPermission();
    if (!granted) {
        return null;
    }

    await ensureChannel();

    const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const result = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined,
    );
    return result.data || null;
}

export async function syncPushTokenWithApi(): Promise<void> {
    const token = await registerForExpoPushToken();
    if (!token) {
        return;
    }
    await api.post<{ message: string }>('/me/push-token', {
        expo_push_token: token,
    });
}
