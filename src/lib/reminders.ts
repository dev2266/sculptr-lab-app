import { SplitPlan, UserSettings } from '../types';
import { SPLIT_DAYS, isEffectiveRestDay } from './splitTemplates';

export const NEXT_REMINDER_AT_KEY = 'sculptr_next_reminder_at';

export const WEEKDAY_OPTIONS: ReadonlyArray<{ dayIndex: number; shortLabel: string; label: string }> = [
  { dayIndex: 1, shortLabel: 'M', label: 'Monday' },
  { dayIndex: 2, shortLabel: 'T', label: 'Tuesday' },
  { dayIndex: 3, shortLabel: 'W', label: 'Wednesday' },
  { dayIndex: 4, shortLabel: 'T', label: 'Thursday' },
  { dayIndex: 5, shortLabel: 'F', label: 'Friday' },
  { dayIndex: 6, shortLabel: 'S', label: 'Saturday' },
  { dayIndex: 0, shortLabel: 'S', label: 'Sunday' },
];

export const DEFAULT_REMINDER_TIME = '18:00';

export type ReminderPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

let activeReminderTimerId: number | null = null;

export function getDefaultReminderDaysForPlan(plan: SplitPlan): number[] {
  // SPLIT_DAYS maps Day 1 -> Mon (1) .. Day 6 -> Sat (6), Day 7 -> Sun (0)
  const dayMap = [1, 2, 3, 4, 5, 6, 0];
  const scheduled: number[] = [];
  SPLIT_DAYS.forEach((splitDay, idx) => {
    if (!isEffectiveRestDay(plan, splitDay)) {
      scheduled.push(dayMap[idx]);
    }
  });
  return scheduled.length > 0 ? scheduled : [1, 3, 5];
}

export function getNotificationPermissionState(): ReminderPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  const perm = Notification.permission;
  if (perm === 'granted' || perm === 'denied' || perm === 'default') {
    return perm;
  }
  return 'unsupported';
}

export async function requestNotificationPermissionOnEnable(): Promise<ReminderPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    if (result === 'granted' || result === 'denied' || result === 'default') {
      return result;
    }
    return 'unsupported';
  } catch {
    return getNotificationPermissionState();
  }
}

export function parseReminderTime(timeStr?: string): { hours: number; minutes: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec((timeStr || '').trim());
  if (!match) return { hours: 18, minutes: 0 };
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return { hours, minutes };
}

export function getNextReminderDate(
  days: readonly number[],
  timeStr: string,
  now: Date = new Date()
): Date | null {
  const validDays = Array.from(new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)));
  if (validDays.length === 0) return null;

  const { hours, minutes } = parseReminderTime(timeStr);
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);
    if (validDays.includes(candidate.getDay()) && candidate.getTime() > now.getTime()) {
      return candidate;
    }
  }
  return null;
}

export function cancelScheduledReminder(): void {
  if (activeReminderTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeReminderTimerId);
    activeReminderTimerId = null;
  }
  try {
    window.localStorage.removeItem(NEXT_REMINDER_AT_KEY);
  } catch {
    // ignore storage errors
  }
}

async function deliverLocalNotification(title: string, body: string): Promise<boolean> {
  if (getNotificationPermissionState() !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          tag: 'sculptr-workout-reminder',
          renotify: true,
        } as NotificationOptions);
        return true;
      }
    }
  } catch {
    // fall through to direct Notification API
  }

  try {
    new Notification(title, { body, tag: 'sculptr-workout-reminder' });
    return true;
  } catch {
    return false;
  }
}

export interface ScheduleResult {
  scheduled: boolean;
  nextAt: Date | null;
  permission: ReminderPermissionState;
}

/**
 * Schedules a local browser notification only when reminders are enabled AND permission is already granted.
 * Never requests permission and never fakes scheduling when denied/unsupported.
 */
export function scheduleLocalReminder(params: {
  enabled: boolean;
  days: readonly number[];
  time: string;
}): ScheduleResult {
  cancelScheduledReminder();

  const permission = getNotificationPermissionState();
  if (!params.enabled || permission !== 'granted') {
    return { scheduled: false, nextAt: null, permission };
  }

  const nextAt = getNextReminderDate(params.days, params.time);
  if (!nextAt) {
    return { scheduled: false, nextAt: null, permission };
  }

  try {
    window.localStorage.setItem(NEXT_REMINDER_AT_KEY, String(nextAt.getTime()));
  } catch {
    // ignore storage errors
  }

  const delayMs = nextAt.getTime() - Date.now();
  // Browser setTimeout clamps above ~24.8 days (2^31 - 1 ms); all weekly reminders are <= 7 days.
  if (delayMs > 0 && delayMs <= 8 * 24 * 60 * 60 * 1000) {
    activeReminderTimerId = window.setTimeout(async () => {
      await deliverLocalNotification(
        'Time to train — Sculptr Lab',
        'Your scheduled workout is ready whenever you are.'
      );
      // Re-arm for the next scheduled day
      scheduleLocalReminder(params);
    }, delayMs);
  }

  return { scheduled: true, nextAt, permission };
}

/**
 * Re-checks persisted reminder settings on app open.
 * Never prompts for permission.
 */
export function syncReminderOnAppOpen(
  settings: UserSettings | null,
  fallbackPlan: SplitPlan
): ScheduleResult {
  if (!settings?.workoutReminders) {
    cancelScheduledReminder();
    return {
      scheduled: false,
      nextAt: null,
      permission: getNotificationPermissionState(),
    };
  }
  const days =
    Array.isArray(settings.reminderDays) && settings.reminderDays.length > 0
      ? settings.reminderDays
      : getDefaultReminderDaysForPlan(fallbackPlan);
  const time = settings.reminderTime || DEFAULT_REMINDER_TIME;
  return scheduleLocalReminder({ enabled: true, days, time });
}

export function formatNextReminderLabel(date: Date | null): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  const day = date.toLocaleDateString(undefined, { weekday: 'short' });
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${day} at ${time}`;
}
