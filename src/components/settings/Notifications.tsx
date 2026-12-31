import React, { useEffect, useState } from 'react';
import { Bell, AlertCircle, Clock, Calendar } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useToast } from '../../contexts/ToastContext';
import { useSettings } from '../../contexts/SettingsContext';
import { getStoredActivePlan, SPLIT_PLAN_LABELS } from '../../lib/splitTemplates';
import {
  DEFAULT_REMINDER_TIME,
  ReminderPermissionState,
  WEEKDAY_OPTIONS,
  cancelScheduledReminder,
  formatNextReminderLabel,
  getDefaultReminderDaysForPlan,
  getNotificationPermissionState,
  requestNotificationPermissionOnEnable,
  scheduleLocalReminder,
} from '../../lib/reminders';

interface NotificationsProps {
  onClose: () => void;
}

export const Notifications: React.FC<NotificationsProps> = () => {
  const { settings, updateSettings } = useSettings();
  const { showToast } = useToast();
  const activePlan = getStoredActivePlan();

  const [enabled, setEnabled] = useState<boolean>(Boolean(settings?.workoutReminders));
  const [days, setDays] = useState<number[]>(() =>
    Array.isArray(settings?.reminderDays) && settings.reminderDays.length > 0
      ? settings.reminderDays
      : getDefaultReminderDaysForPlan(activePlan)
  );
  const [time, setTime] = useState<string>(settings?.reminderTime || DEFAULT_REMINDER_TIME);
  const [permission, setPermission] = useState<ReminderPermissionState>(() =>
    getNotificationPermissionState()
  );
  const [nextAt, setNextAt] = useState<Date | null>(null);

  useEffect(() => {
    setPermission(getNotificationPermissionState());
    if (settings) {
      const nextEnabled = Boolean(settings.workoutReminders);
      const nextDays =
        Array.isArray(settings.reminderDays) && settings.reminderDays.length > 0
          ? settings.reminderDays
          : getDefaultReminderDaysForPlan(activePlan);
      const nextTime = settings.reminderTime || DEFAULT_REMINDER_TIME;
      setEnabled(nextEnabled);
      setDays(nextDays);
      setTime(nextTime);

      if (nextEnabled && getNotificationPermissionState() === 'granted') {
        const res = scheduleLocalReminder({ enabled: true, days: nextDays, time: nextTime });
        setNextAt(res.nextAt);
      } else {
        setNextAt(null);
      }
    }
  }, [settings, activePlan]);

  const persistAndSync = async (nextEnabled: boolean, nextDays: number[], nextTime: string) => {
    await updateSettings({
      workoutReminders: nextEnabled,
      reminderDays: nextDays,
      reminderTime: nextTime,
    });

    if (nextEnabled) {
      const res = scheduleLocalReminder({ enabled: true, days: nextDays, time: nextTime });
      setPermission(res.permission);
      setNextAt(res.nextAt);
      return res;
    }

    cancelScheduledReminder();
    setNextAt(null);
    return { scheduled: false, nextAt: null, permission: getNotificationPermissionState() };
  };

  const handleToggle = async () => {
    const nextEnabled = !enabled;
    setEnabled(nextEnabled);

    if (nextEnabled) {
      // Request notification permission ONLY when the user explicitly turns reminders on.
      const permBefore = getNotificationPermissionState();
      let permAfter = permBefore;
      if (permBefore === 'default') {
        permAfter = await requestNotificationPermissionOnEnable();
      }
      setPermission(permAfter);

      const res = await persistAndSync(true, days, time);
      if (permAfter === 'granted' && res.scheduled) {
        const label = formatNextReminderLabel(res.nextAt);
        showToast(label ? `Reminder set for ${label}` : 'Workout reminders enabled', 'success');
      } else if (permAfter === 'denied') {
        showToast('Notifications are blocked. Settings saved.', 'info');
      } else if (permAfter === 'unsupported') {
        showToast('Notifications unsupported here. Settings saved.', 'info');
      } else {
        showToast('Reminder preference saved (permission not granted).', 'info');
      }
    } else {
      await persistAndSync(false, days, time);
      showToast('Workout reminders disabled', 'info');
    }
  };

  const handleToggleDay = async (dayIndex: number) => {
    const exists = days.includes(dayIndex);
    const nextDays = exists ? days.filter((d) => d !== dayIndex) : [...days, dayIndex].sort();
    setDays(nextDays);
    const res = await persistAndSync(enabled, nextDays, time);
    if (enabled && res.scheduled) {
      const label = formatNextReminderLabel(res.nextAt);
      if (label) showToast(`Updated · next: ${label}`, 'success');
    }
  };

  const handleTimeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = e.target.value || DEFAULT_REMINDER_TIME;
    setTime(nextTime);
    await persistAndSync(enabled, days, nextTime);
  };

  const nextLabel = formatNextReminderLabel(nextAt);

  return (
    <div className="px-4 md:px-6 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] flex flex-col gap-3 max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto w-full">
      {/* Main toggle card */}
      <div className="rounded-[16px] border border-[#26282C] bg-[#17181A] p-4 min-h-[64px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0">
            <Bell size={20} />
          </div>
          <div className="min-w-0">
            <h3 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Workout reminders</h3>
            <p className="text-[0.8125rem] text-[#B5B5B5] mt-0.5 leading-snug">
              Local browser reminder on your scheduled days
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Enable workout reminders"
          onClick={handleToggle}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
        >
          <span
            className={cn(
              'w-12 h-6 rounded-full transition-colors relative border block',
              enabled ? 'bg-[#C87533] border-[#C87533]' : 'bg-[#0E0F10] border-[#26282C]'
            )}
          >
            <span
              className={cn(
                'w-5 h-5 rounded-full absolute top-0.5 transition-all block',
                enabled ? 'left-[25px] bg-[#0E0F10]' : 'left-0.5 bg-[#9A9DA3]'
              )}
            />
          </span>
        </button>
      </div>

      {/* Honest permission / delivery status */}
      {permission === 'unsupported' && (
        <div
          role="status"
          className="rounded-[16px] bg-[#17181A] border border-[#C87533]/60 p-4 flex items-start gap-3"
        >
          <AlertCircle size={18} className="text-[#C87533] shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">Notifications not supported</p>
            <p className="text-[0.8125rem] text-[#B5B5B5] leading-snug">
              This browser cannot deliver local notifications. Your days and time preferences are still saved, and no reminder has been scheduled.
            </p>
          </div>
        </div>
      )}

      {permission === 'denied' && (
        <div
          role="status"
          className="rounded-[16px] bg-[#17181A] border border-[#C87533]/60 p-4 flex items-start gap-3"
        >
          <AlertCircle size={18} className="text-[#C87533] shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">Permission blocked</p>
            <p className="text-[0.8125rem] text-[#B5B5B5] leading-snug">
              Notifications are denied in your browser settings, so reminders cannot be delivered. Your schedule is saved, and no notification is scheduled.
            </p>
          </div>
        </div>
      )}

      {enabled && permission === 'default' && (
        <div
          role="status"
          className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex items-start gap-3"
        >
          <AlertCircle size={18} className="text-[#B5B5B5] shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">Permission needed</p>
            <p className="text-[0.8125rem] text-[#B5B5B5] leading-snug">
              Toggle reminders off and back on to allow notifications. No notification is scheduled yet.
            </p>
          </div>
        </div>
      )}

      {enabled && permission === 'granted' && (
        <div
          role="status"
          className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-1"
        >
          <p className="text-[0.8125rem] font-semibold text-[#C87533]">
            {nextLabel ? `Next local reminder: ${nextLabel}` : 'Select at least one day to schedule'}
          </p>
          <p className="text-[0.75rem] text-[#B5B5B5] leading-snug">
            Scheduled locally on this device only (no server push). Delivery requires the app/browser to remain active.
          </p>
        </div>
      )}

      {/* Scheduled days selector */}
      <div className="rounded-[16px] border border-[#26282C] bg-[#17181A] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-[#C87533]" />
            <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Scheduled days</h4>
          </div>
          <span className="text-[0.75rem] text-[#B5B5B5] truncate">
            {SPLIT_PLAN_LABELS[activePlan]}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reminder days">
          {WEEKDAY_OPTIONS.map((day) => {
            const selected = days.includes(day.dayIndex);
            return (
              <button
                key={day.dayIndex}
                type="button"
                aria-label={day.label}
                aria-pressed={selected}
                onClick={() => handleToggleDay(day.dayIndex)}
                className={cn(
                  'min-w-[44px] min-h-[44px] flex-1 px-2 rounded-[12px] border text-[0.8125rem] font-semibold flex items-center justify-center transition-colors',
                  selected
                    ? 'bg-[#C87533] border-[#C87533] text-[#0E0F10]'
                    : 'bg-[#0E0F10] border-[#26282C] text-[#B5B5B5] hover:text-[#F2F2F0]'
                )}
              >
                {day.shortLabel}
              </button>
            );
          })}
        </div>

        {days.length === 0 && (
          <p className="text-[0.75rem] text-[#B5B5B5]">No days selected — reminders are paused.</p>
        )}
      </div>

      {/* Time picker */}
      <div className="rounded-[16px] border border-[#26282C] bg-[#17181A] p-4 space-y-2">
        <label
          htmlFor="workout-reminder-time"
          className="flex items-center gap-2 text-[0.9375rem] font-semibold text-[#F2F2F0]"
        >
          <Clock size={16} className="text-[#C87533]" />
          <span>Reminder time</span>
        </label>
        <input
          id="workout-reminder-time"
          type="time"
          value={time}
          onChange={handleTimeChange}
          className="text-[16px] w-full h-12 rounded-[12px] bg-[#0E0F10] border border-[#26282C] px-4 text-[0.9375rem] font-medium text-[#F2F2F0] tabular-nums focus:outline-none focus:border-[#C87533]"
        />
      </div>
    </div>
  );
};
