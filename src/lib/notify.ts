// Silent local notifications. The module is loaded lazily, only once the user
// turns on a reminder, so the app never touches notifications otherwise.
import { Platform } from 'react-native';

import { PostLive } from '../../modules/post-live';
import { STAGES } from './data';
import { activeFast, State } from './store';
import { formatClock, HOUR } from './time';

type NotificationsModule = typeof import('expo-notifications');

let mod: NotificationsModule | null = null;
let channelsReady = false;
let lastOngoingKey = '';

function load(): NotificationsModule | null {
  if (Platform.OS === 'web') return null;
  if (mod) return mod;
  try {
    // Loaded lazily so the module is only touched once a reminder is enabled.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('expo-notifications') as NotificationsModule;
    mod.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
  } catch {
    mod = null;
  }
  return mod;
}

async function ensureChannels(N: NotificationsModule) {
  if (channelsReady || Platform.OS !== 'android') return;
  await N.setNotificationChannelAsync('post-silent', {
    name: 'Fasting reminders',
    importance: N.AndroidImportance.HIGH,
    sound: null,
    enableVibrate: true,
    vibrationPattern: [0, 180],
  });
  await N.setNotificationChannelAsync('post-ongoing', {
    name: 'Fast in progress',
    importance: N.AndroidImportance.LOW,
    sound: null,
    enableVibrate: false,
  });
  channelsReady = true;
}

/** In the installed Android app the live notification is handled natively (see modules/post-live). */
function ongoingViaExpo(state: State): boolean {
  return state.settings.ongoing && !PostLive;
}

export function anyNotificationsOn(state: State): boolean {
  const s = state.settings;
  return s.notifyEnd || s.notifyStages || s.notifyWater || ongoingViaExpo(state) || s.schedule.enabled;
}

/** Ask for permission. Returns true when notifications may be shown. */
export async function requestNotificationPermission(): Promise<boolean> {
  const N = load();
  if (!N) return false;
  try {
    const current = await N.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await N.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

export async function syncNotifications(state: State): Promise<void> {
  if (Platform.OS === 'web') return;
  const enabled = anyNotificationsOn(state);
  if (!enabled && !mod) return; // never loaded, nothing to clean up
  const N = load();
  if (!N) return;
  try {
    await N.cancelAllScheduledNotificationsAsync();
    if (!enabled) {
      await N.dismissAllNotificationsAsync();
      lastOngoingKey = '';
      return;
    }
    const perm = await N.getPermissionsAsync();
    if (!perm.granted) return;
    await ensureChannels(N);

    const s = state.settings;
    const now = Date.now();
    const fast = activeFast(state);
    const channelId = 'post-silent';
    const date = (ts: number) => ({ type: N.SchedulableTriggerInputTypes.DATE, date: ts, channelId }) as const;

    if (fast && s.notifyEnd && fast.goalHours !== null) {
      const at = fast.start + fast.goalHours * HOUR;
      if (at > now + 1000) {
        await N.scheduleNotificationAsync({
          content: {
            title: 'Goal reached 🎉',
            body: `You completed your ${fast.planName} fast. Open Post to end it or keep going.`,
            sound: false,
          },
          trigger: date(at),
        });
      }
    }

    if (fast && s.notifyStages) {
      for (const stage of STAGES) {
        if (stage.startH === 0) continue;
        const at = fast.start + stage.startH * HOUR;
        if (at <= now + 1000) continue;
        if (fast.goalHours !== null && stage.startH > fast.goalHours) continue;
        await N.scheduleNotificationAsync({
          content: { title: `${stage.emoji} ${stage.name}`, body: stage.summary, sound: false },
          trigger: date(at),
        });
      }
    }

    if (s.notifyWater) {
      await N.scheduleNotificationAsync({
        content: { title: 'Time for some water 💧', body: 'Staying hydrated makes fasting easier.', sound: false },
        trigger: {
          type: N.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: Math.max(1, s.waterIntervalH) * 3600,
          repeats: true,
          channelId,
        },
      });
    }

    if (s.schedule.enabled) {
      for (let d = 0; d < 7; d++) {
        if (!s.schedule.days[d]) continue;
        await N.scheduleNotificationAsync({
          content: {
            title: 'Fasting time ⏱️',
            body: s.schedule.autoStart
              ? 'Your scheduled fast has started in Post.'
              : 'Your scheduled fast is due. Open Post to start it.',
            sound: false,
          },
          trigger: {
            type: N.SchedulableTriggerInputTypes.WEEKLY,
            weekday: d + 1,
            hour: s.schedule.hour,
            minute: s.schedule.minute,
            channelId,
          },
        });
      }
    }

    // Ongoing ("sticky") status notification.
    const showOngoing = !!fast && ongoingViaExpo(state);
    const ongoingKey = fast && showOngoing ? `${fast.id}:${fast.start}:${fast.goalHours}:${s.clock24}` : '';
    if (ongoingKey !== lastOngoingKey) {
      await N.dismissNotificationAsync('post-ongoing').catch(() => {});
      if (fast && showOngoing) {
        const goalText =
          fast.goalHours !== null ? ` · Goal ${formatClock(fast.start + fast.goalHours * HOUR, s.clock24)}` : '';
        await N.scheduleNotificationAsync({
          identifier: 'post-ongoing',
          content: {
            title: `Fasting · ${fast.planName}`,
            body: `Started ${formatClock(fast.start, s.clock24)}${goalText}`,
            sticky: true,
            autoDismiss: false,
            sound: false,
          },
          trigger: Platform.OS === 'android' ? { channelId: 'post-ongoing' } : null,
        });
      }
      lastOngoingKey = ongoingKey;
    }
  } catch {
    // Never let notification problems break the app.
  }
}
