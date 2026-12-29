import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-BsHdmns0.js";
import { ai as useAuth, u as useToast, aq as useTheme, f as cn, a as useSettings, m as getStoredActivePlan, ar as getDefaultReminderDaysForPlan, as as DEFAULT_REMINDER_TIME, at as getNotificationPermissionState, au as scheduleLocalReminder, av as formatNextReminderLabel, w as SPLIT_PLAN_LABELS, aw as WEEKDAY_OPTIONS, ax as requestNotificationPermissionOnEnable, ay as cancelScheduledReminder, d as dbService, U as UI_TOKENS, j as useTimer, R as Reveal, h as haptics, aj as BACKUP_STORE_NAMES, ak as BACKUP_STORE_LABELS, az as APP_VERSION, al as DELETE_CONFIRM_TEXT, am as isDeleteConfirmationValid, ao as getBackupFilename, ap as formatBackupCountsSummary, S as SHEET_MOTION_PROPS } from "./index-Cv-0MUm5.js";
import { u as updateProfile } from "./vendor-firebase-DwDfExCd.js";
import { b as Camera$1, c as CameraSource, e as CameraResultType } from "./vendor-capacitor-ashYXjaP.js";
import { x as Camera, a7 as Save, Y as Moon, a8 as Sun, a9 as Lock, aa as Bell, i as CircleAlert, d as Calendar, r as Clock, v as Shield, A as Activity, ab as Database, ac as Server, ad as Key, X, ae as User, a5 as LogIn, m as ChevronRight, af as Smartphone, h as Timer, a4 as Calculator, b as RotateCcw, a0 as Upload, o as Trash2, w as FileText, ag as CircleQuestionMark, I as Info, ah as LogOut, C as Check, ai as BookOpen, $ as Cloud, a1 as Download, a3 as ArrowLeft } from "./vendor-icons-VTX4UHP2.js";
import { m as motion } from "./vendor-motion-GsQo6U4H.js";
import "./vendor-utils-BlsH02dj.js";
import "./vendor-data-1YGRjFJz.js";
const ProfileEditor = ({ onClose }) => {
  const { user } = useAuth();
  const [displayName, setDisplayName] = reactExports.useState((user == null ? void 0 : user.displayName) || "");
  const [photoURL, setPhotoURL] = reactExports.useState((user == null ? void 0 : user.photoURL) || "");
  const [loading, setLoading] = reactExports.useState(false);
  const [photoLoading, setPhotoLoading] = reactExports.useState(false);
  const { showToast } = useToast();
  const handlePhoto = async () => {
    try {
      setPhotoLoading(true);
      const image = await Camera$1.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt
      });
      if (image.dataUrl) {
        setPhotoURL(image.dataUrl);
        showToast("Photo updated", "success");
      }
    } catch (error) {
      if (error.message !== "User cancelled photos app") {
        showToast("Failed to capture photo", "error");
      }
    } finally {
      setPhotoLoading(false);
    }
  };
  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateProfile(user, {
        displayName,
        photoURL: photoURL || null
      });
      showToast("Profile saved", "success");
      onClose();
    } catch {
      showToast("Failed to update profile", "error");
    } finally {
      setLoading(false);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] flex flex-col max-w-[640px] mx-auto w-full min-h-full", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-28 h-28 rounded-[16px] bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[#C87533] font-semibold text-[1.375rem] overflow-hidden", children: [
            photoURL ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: photoURL,
                alt: "Profile",
                loading: "lazy",
                decoding: "async",
                className: "w-full h-full object-cover",
                referrerPolicy: "no-referrer"
              }
            ) : displayName[0] || "U",
            photoLoading && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-[#0E0F10]/70 flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-6 h-6 border-2 border-[#26282C] border-t-[#C87533] rounded-full animate-spin" }) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: handlePhoto,
              disabled: photoLoading,
              "aria-label": "Change photo",
              className: "absolute -bottom-2 -right-2 w-[44px] h-[44px] flex items-center justify-center bg-[#C87533] text-[#0E0F10] rounded-full border border-[#0E0F10] disabled:opacity-40",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 20 })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-3 text-[0.8125rem] text-[#9A9DA3]", children: "Profile photo" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "text-[0.8125rem] font-medium text-[#9A9DA3]", children: "Display name" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: "text",
            value: displayName,
            onChange: (e) => setDisplayName(e.target.value),
            className: "w-full h-[48px] px-4 bg-[#17181A] border border-[#26282C] rounded-[12px] focus:border-[#C87533] focus:outline-none text-[0.9375rem] font-medium text-[#F2F2F0] placeholder:text-[#9A9DA3]",
            placeholder: "Your name"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        onClick: handleSave,
        disabled: loading,
        className: "w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem] flex items-center justify-center gap-2 disabled:opacity-40 transition-colors",
        children: loading ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-5 h-5 border-2 border-[#0E0F10]/20 border-t-[#0E0F10] rounded-full animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Save, { size: 16 }),
          "Save changes"
        ] })
      }
    ) })
  ] });
};
const PrivacySecurity = () => {
  const { theme, setTheme } = useTheme();
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-4 pt-2 pb-3 flex flex-col max-w-[640px] mx-auto w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] border border-[#26282C] bg-[#17181A] p-4 flex flex-col gap-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0", children: theme === "dark" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { size: 20 }) : theme === "light" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { size: 20 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 20 }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Interface theme" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] mt-0.5 capitalize", children: [
          "Current: ",
          theme
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-1.5 p-1 rounded-full bg-[#0E0F10] border border-[#26282C]", children: ["system", "light", "dark"].map((t) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        onClick: () => setTheme(t),
        className: cn(
          "flex-1 min-h-[44px] min-w-[44px] rounded-full text-[0.8125rem] font-semibold capitalize transition-colors",
          theme === t ? "bg-[#C87533] text-[#0E0F10]" : "text-[#9A9DA3] hover:text-[#F2F2F0]"
        ),
        children: t
      },
      t
    )) })
  ] }) });
};
const Notifications = () => {
  const { settings, updateSettings } = useSettings();
  const { showToast } = useToast();
  const activePlan = getStoredActivePlan();
  const [enabled, setEnabled] = reactExports.useState(Boolean(settings == null ? void 0 : settings.workoutReminders));
  const [days, setDays] = reactExports.useState(
    () => Array.isArray(settings == null ? void 0 : settings.reminderDays) && settings.reminderDays.length > 0 ? settings.reminderDays : getDefaultReminderDaysForPlan(activePlan)
  );
  const [time, setTime] = reactExports.useState((settings == null ? void 0 : settings.reminderTime) || DEFAULT_REMINDER_TIME);
  const [permission, setPermission] = reactExports.useState(
    () => getNotificationPermissionState()
  );
  const [nextAt, setNextAt] = reactExports.useState(null);
  reactExports.useEffect(() => {
    setPermission(getNotificationPermissionState());
    if (settings) {
      const nextEnabled = Boolean(settings.workoutReminders);
      const nextDays = Array.isArray(settings.reminderDays) && settings.reminderDays.length > 0 ? settings.reminderDays : getDefaultReminderDaysForPlan(activePlan);
      const nextTime = settings.reminderTime || DEFAULT_REMINDER_TIME;
      setEnabled(nextEnabled);
      setDays(nextDays);
      setTime(nextTime);
      if (nextEnabled && getNotificationPermissionState() === "granted") {
        const res = scheduleLocalReminder({ enabled: true, days: nextDays, time: nextTime });
        setNextAt(res.nextAt);
      } else {
        setNextAt(null);
      }
    }
  }, [settings, activePlan]);
  const persistAndSync = async (nextEnabled, nextDays, nextTime) => {
    await updateSettings({
      workoutReminders: nextEnabled,
      reminderDays: nextDays,
      reminderTime: nextTime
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
      const permBefore = getNotificationPermissionState();
      let permAfter = permBefore;
      if (permBefore === "default") {
        permAfter = await requestNotificationPermissionOnEnable();
      }
      setPermission(permAfter);
      const res = await persistAndSync(true, days, time);
      if (permAfter === "granted" && res.scheduled) {
        const label = formatNextReminderLabel(res.nextAt);
        showToast(label ? `Reminder set for ${label}` : "Workout reminders enabled", "success");
      } else if (permAfter === "denied") {
        showToast("Notifications are blocked. Settings saved.", "info");
      } else if (permAfter === "unsupported") {
        showToast("Notifications unsupported here. Settings saved.", "info");
      } else {
        showToast("Reminder preference saved (permission not granted).", "info");
      }
    } else {
      await persistAndSync(false, days, time);
      showToast("Workout reminders disabled", "info");
    }
  };
  const handleToggleDay = async (dayIndex) => {
    const exists = days.includes(dayIndex);
    const nextDays = exists ? days.filter((d) => d !== dayIndex) : [...days, dayIndex].sort();
    setDays(nextDays);
    const res = await persistAndSync(enabled, nextDays, time);
    if (enabled && res.scheduled) {
      const label = formatNextReminderLabel(res.nextAt);
      if (label) showToast(`Updated · next: ${label}`, "success");
    }
  };
  const handleTimeChange = async (e) => {
    const nextTime = e.target.value || DEFAULT_REMINDER_TIME;
    setTime(nextTime);
    await persistAndSync(enabled, days, nextTime);
  };
  const nextLabel = formatNextReminderLabel(nextAt);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] flex flex-col gap-3 max-w-[640px] mx-auto w-full", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] border border-[#26282C] bg-[#17181A] p-4 min-h-[64px] flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Bell, { size: 20 }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Workout reminders" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] mt-0.5 leading-snug", children: "Local browser reminder on your scheduled days" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          role: "switch",
          "aria-checked": enabled,
          "aria-label": "Enable workout reminders",
          onClick: handleToggle,
          className: "min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: cn(
                "w-12 h-6 rounded-full transition-colors relative border block",
                enabled ? "bg-[#C87533] border-[#C87533]" : "bg-[#0E0F10] border-[#26282C]"
              ),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                "span",
                {
                  className: cn(
                    "w-5 h-5 rounded-full absolute top-0.5 transition-all block",
                    enabled ? "left-[25px] bg-[#0E0F10]" : "left-0.5 bg-[#9A9DA3]"
                  )
                }
              )
            }
          )
        }
      )
    ] }),
    permission === "unsupported" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        role: "status",
        className: "rounded-[16px] bg-[#17181A] border border-[#C87533]/60 p-4 flex items-start gap-3",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 18, className: "text-[#C87533] shrink-0 mt-0.5" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "Notifications not supported" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-snug", children: "This browser cannot deliver local notifications. Your days and time preferences are still saved, and no reminder has been scheduled." })
          ] })
        ]
      }
    ),
    permission === "denied" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        role: "status",
        className: "rounded-[16px] bg-[#17181A] border border-[#C87533]/60 p-4 flex items-start gap-3",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 18, className: "text-[#C87533] shrink-0 mt-0.5" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "Permission blocked" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-snug", children: "Notifications are denied in your browser settings, so reminders cannot be delivered. Your schedule is saved, and no notification is scheduled." })
          ] })
        ]
      }
    ),
    enabled && permission === "default" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        role: "status",
        className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 flex items-start gap-3",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 18, className: "text-[#9A9DA3] shrink-0 mt-0.5" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-0.5 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.9375rem] font-medium text-[#F2F2F0]", children: "Permission needed" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-snug", children: "Toggle reminders off and back on to allow notifications. No notification is scheduled yet." })
          ] })
        ]
      }
    ),
    enabled && permission === "granted" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        role: "status",
        className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-1",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] font-semibold text-[#C87533]", children: nextLabel ? `Next local reminder: ${nextLabel}` : "Select at least one day to schedule" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3] leading-snug", children: "Scheduled locally on this device only (no server push). Delivery requires the app/browser to remain active." })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] border border-[#26282C] bg-[#17181A] p-4 space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { size: 16, className: "text-[#C87533]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Scheduled days" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.75rem] text-[#9A9DA3] truncate", children: SPLIT_PLAN_LABELS[activePlan] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", role: "group", "aria-label": "Reminder days", children: WEEKDAY_OPTIONS.map((day) => {
        const selected = days.includes(day.dayIndex);
        return /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            "aria-label": day.label,
            "aria-pressed": selected,
            onClick: () => handleToggleDay(day.dayIndex),
            className: cn(
              "min-w-[44px] min-h-[44px] flex-1 px-2 rounded-[12px] border text-[0.8125rem] font-semibold flex items-center justify-center transition-colors",
              selected ? "bg-[#C87533] border-[#C87533] text-[#0E0F10]" : "bg-[#0E0F10] border-[#26282C] text-[#9A9DA3] hover:text-[#F2F2F0]"
            ),
            children: day.shortLabel
          },
          day.dayIndex
        );
      }) }),
      days.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.75rem] text-[#9A9DA3]", children: "No days selected — reminders are paused." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] border border-[#26282C] bg-[#17181A] p-4 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "label",
        {
          htmlFor: "workout-reminder-time",
          className: "flex items-center gap-2 text-[0.9375rem] font-semibold text-[#F2F2F0]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 16, className: "text-[#C87533]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Reminder time" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          id: "workout-reminder-time",
          type: "time",
          value: time,
          onChange: handleTimeChange,
          className: "w-full h-12 rounded-[12px] bg-[#0E0F10] border border-[#26282C] px-4 text-[0.9375rem] font-medium text-[#F2F2F0] tabular-nums focus:outline-none focus:border-[#C87533]"
        }
      )
    ] })
  ] });
};
const VaultDetails = ({ onClose }) => {
  const [stats, setStats] = reactExports.useState(null);
  reactExports.useEffect(() => {
    const loadStats = async () => {
      const s = await dbService.getDatabaseStats();
      setStats(s);
    };
    loadStats();
  }, []);
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-4 pt-2 pb-3 flex flex-col max-w-[640px] mx-auto w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-[#17181A] border border-[#26282C] rounded-[16px] p-4 space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 20, className: "text-[#C87533]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Encryption" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: (stats == null ? void 0 : stats.encryption) || "AES-GCM 256" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-[#17181A] border border-[#26282C] rounded-[16px] p-4 space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 20, className: "text-[#C87533]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Integrity" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: (stats == null ? void 0 : stats.integrity) || "Verified" })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#9A9DA3] flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Database, { size: 14 }),
        "Saved records"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-[#17181A] border border-[#26282C] rounded-[16px] divide-y divide-[#26282C] overflow-hidden", children: (stats == null ? void 0 : stats.storeCounts) && Object.entries(stats.storeCounts).map(([name, count]) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between items-center px-4 py-2 min-h-[56px] max-h-[64px]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-medium text-[#9A9DA3] capitalize", children: name.replace("_", " ") }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.9375rem] font-semibold text-[#C87533] tabular-nums", children: count })
      ] }, name)) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#9A9DA3] flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Server, { size: 14 }),
        "Database info"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-[#17181A] border border-[#26282C] rounded-[16px] p-4 space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Version" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums", children: [
              "v",
              (stats == null ? void 0 : stats.version) || "7"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-right", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Last backup" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: (stats == null ? void 0 : stats.lastBackup) || "Never" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-px bg-[#26282C]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 bg-[#0E0F10] border border-[#26282C] rounded-[12px] flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Key, { size: 20, className: "text-[#C87533]" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Local encryption key" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Stored on this device" })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 border border-dashed border-[#26282C] rounded-[16px] text-center space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 20, className: "mx-auto text-[#9A9DA3]" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "Your training and recovery logs are encrypted locally on this device." })
    ] })
  ] }) });
};
const HealthConnectDialog = ({ onClose }) => {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: "fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "health-connect-dialog-title",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 animate-sheet-slide-up", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-[12px] bg-[#0E0F10] border border-[#26282C] flex items-center justify-center text-[#C87533] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 20 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "h3",
                {
                  id: "health-connect-dialog-title",
                  className: "text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight",
                  children: "Health Connect"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] mt-0.5", children: "Status: Not connected" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              "aria-label": "Close Health Connect dialog",
              className: UI_TOKENS.iconCircle,
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] p-3 space-y-2 text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: "Health Connect cannot be connected from this web/PWA build. Connecting requires the native Android app with Android Health Connect read permissions enabled for weight and sleep on your device." }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: "No health data is currently being read from or written to Health Connect. You can continue logging weight, sleep, and recovery manually inside Sculptr Lab." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onClose,
            className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] font-semibold text-[0.9375rem]",
            children: "Close"
          }
        )
      ] })
    }
  );
};
const SettingsRow = ({
  icon: Icon,
  title,
  description,
  onClick,
  rightElement,
  value,
  danger = false
}) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
  "button",
  {
    type: "button",
    onClick,
    className: "w-full flex items-center px-4 py-2 min-h-[56px] max-h-[64px] hover:bg-[#26282C]/40 transition-colors text-left",
    children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: cn(
            "w-9 h-9 rounded-[12px] mr-3 flex items-center justify-center bg-[#0E0F10] border shrink-0",
            danger ? "border-[#C87533]/50 text-[#C87533]" : "border-[#26282C] text-[#C87533]"
          ),
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 20 })
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 pr-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: cn(
              "text-[0.9375rem] font-medium leading-tight truncate",
              danger ? "text-[#C87533]" : "text-[#F2F2F0]"
            ),
            children: title
          }
        ),
        description && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] leading-snug mt-0.5 truncate", children: description })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
        value && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#C87533] tabular-nums", children: value }),
        rightElement || /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 18, className: danger ? "text-[#C87533]" : "text-[#9A9DA3]" })
      ] })
    ]
  }
);
const SwitchToggle = ({ enabled, onToggle }) => /* @__PURE__ */ jsxRuntimeExports.jsx(
  "div",
  {
    role: "switch",
    "aria-checked": enabled,
    tabIndex: 0,
    onClick: (e) => {
      e.stopPropagation();
      onToggle();
    },
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }
    },
    className: cn(
      "min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
    ),
    children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: cn(
          "w-11 h-6 rounded-full transition-colors relative border",
          enabled ? "bg-[#C87533] border-[#C87533]" : "bg-[#0E0F10] border-[#26282C]"
        ),
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: cn(
              "w-5 h-5 rounded-full absolute top-0.5 transition-all",
              enabled ? "left-[21px] bg-[#0E0F10]" : "left-0.5 bg-[#9A9DA3]"
            )
          }
        )
      }
    )
  }
);
const SettingsDashboard = ({
  onNavigate,
  onReplaySetup,
  onLocalDataCleared
}) => {
  var _a;
  const { user, isGuest, signIn, logout } = useAuth();
  const { showToast } = useToast();
  const { settings, updateSetting, refreshSettings, resetSettingsLocal } = useSettings();
  const { stopTimer, stopWorkoutTimer } = useTimer();
  const [showTempoSheet, setShowTempoSheet] = reactExports.useState(false);
  const [showHelpSheet, setShowHelpSheet] = reactExports.useState(false);
  const [showHealthConnectDialog, setShowHealthConnectDialog] = reactExports.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = reactExports.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = reactExports.useState("");
  const [lastBackupReport, setLastBackupReport] = reactExports.useState(null);
  const [pendingImport, setPendingImport] = reactExports.useState(null);
  const fileInputRef = reactExports.useRef(null);
  const smartValues = (settings == null ? void 0 : settings.smartValuesFrequency) || 3;
  const tempo = (settings == null ? void 0 : settings.tempoSignature) || 1;
  const plateCalc = (settings == null ? void 0 : settings.plateCalculatorEnabled) !== false;
  const TEMPO_OPTIONS = [
    { level: 1, label: "Level 1 · Standard", detail: "2s lower · 0s pause · 1s lift" },
    { level: 2, label: "Level 2 · Controlled", detail: "3s lower · 1s pause · 1s lift" },
    { level: 3, label: "Level 3 · Slow eccentric", detail: "4s lower · 1s pause · 1s lift" }
  ];
  const cycleSmartValues = async () => {
    const next = smartValues % 5 + 1;
    await updateSetting("smartValuesFrequency", next);
    showToast(`Quick-log suggestions: ${next}x`, "success");
  };
  const selectTempo = async (level) => {
    await updateSetting("tempoSignature", level);
    setShowTempoSheet(false);
    haptics.light();
    showToast(`Tempo guide set to Level ${level}`, "success");
  };
  const togglePlateCalc = async () => {
    const newState = !plateCalc;
    await updateSetting("plateCalculatorEnabled", newState);
    showToast(`Plate calculator ${newState ? "enabled" : "disabled"}`, "success");
  };
  const handleExport = async () => {
    try {
      const payload = await dbService.exportAllData();
      const fileName = getBackupFilename();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1e3);
      haptics.success();
      setLastBackupReport({ action: "export", fileName, counts: payload.counts });
      showToast(`Exported backup (${formatBackupCountsSummary(payload.counts)})`, "success", 6e3);
    } catch (err) {
      showToast((err == null ? void 0 : err.message) || "Export failed. No backup file was created.", "error");
    }
  };
  const handleFileSelected = async (e) => {
    var _a2;
    const file = (_a2 = e.target.files) == null ? void 0 : _a2[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = dbService.validateBackupPayload(parsed);
      if (!check.valid || !check.counts) {
        showToast(check.error || "Invalid backup file. Existing data unchanged.", "error");
        return;
      }
      haptics.light();
      setPendingImport({
        raw: parsed,
        fileName: file.name,
        counts: check.counts
      });
    } catch {
      showToast("Could not parse JSON backup file. Existing data unchanged.", "error");
    }
  };
  const confirmImport = async () => {
    if (!pendingImport) return;
    const { raw, fileName } = pendingImport;
    try {
      const res = await dbService.importAllData(raw);
      haptics.success();
      setPendingImport(null);
      setLastBackupReport({ action: "import", fileName, counts: res.counts });
      await refreshSettings();
      showToast(`Imported backup (${formatBackupCountsSummary(res.counts)})`, "success", 6e3);
    } catch (err) {
      showToast((err == null ? void 0 : err.message) || "Import failed. Existing data unchanged.", "error");
    }
  };
  const closeDeleteDialog = () => {
    setDeleteConfirmText("");
    setShowDeleteConfirm(false);
  };
  const confirmDeleteAll = async () => {
    if (!isDeleteConfirmationValid(deleteConfirmText)) return;
    try {
      haptics.warning();
      await dbService.clearAllData();
      stopTimer();
      stopWorkoutTimer();
      resetSettingsLocal();
      setLastBackupReport(null);
      closeDeleteDialog();
      showToast(
        user && !isGuest ? "Local data deleted. Cloud copies in your Google account were not deleted." : "All local data deleted.",
        "success",
        5e3
      );
      onLocalDataCleared == null ? void 0 : onLocalDataCleared();
    } catch {
      showToast("Failed to clear local data", "error");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto bg-[#0E0F10] px-4 pt-2 pb-4 no-scrollbar space-y-3 max-w-[640px] w-full mx-auto", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", index: 0, className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#9A9DA3]", children: "Account" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: isGuest ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: signIn,
          className: "w-full flex items-center px-4 py-2 min-h-[56px] max-h-[64px] hover:bg-[#26282C]/40 transition-colors text-left",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center mr-3 shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(User, { size: 18, className: "text-[#9A9DA3]" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 pr-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight truncate", children: "Guest mode" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[0.8125rem] font-medium text-[#C87533] mt-0.5 flex items-center gap-1 leading-tight truncate", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(LogIn, { size: 13, className: "shrink-0" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: "Sign in with Google" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 16, className: "text-[#9A9DA3] shrink-0" })
          ]
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => onNavigate("profile"),
          className: "w-full flex items-center px-4 py-2 min-h-[56px] max-h-[64px] hover:bg-[#26282C]/40 transition-colors text-left",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-10 rounded-full bg-[#0E0F10] border border-[#26282C] flex items-center justify-center mr-3 overflow-hidden shrink-0", children: (user == null ? void 0 : user.photoURL) ? /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: user.photoURL,
                alt: "Profile",
                loading: "lazy",
                decoding: "async",
                className: "w-full h-full object-cover",
                referrerPolicy: "no-referrer"
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[1.0625rem] font-semibold text-[#C87533]", children: ((_a = user == null ? void 0 : user.displayName) == null ? void 0 : _a[0]) || "U" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 pr-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight truncate", children: (user == null ? void 0 : user.displayName) || "User" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] truncate leading-tight mt-0.5", children: (user == null ? void 0 : user.email) || "Signed in" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { size: 16, className: "text-[#9A9DA3] shrink-0" })
          ]
        }
      ) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", index: 1, className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#9A9DA3]", children: "Training preferences" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Smartphone,
            title: "Quick-log suggestions",
            description: "Number of recent exercise tiles",
            onClick: cycleSmartValues,
            value: `${smartValues}x`
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Timer,
            title: "Tempo guide",
            description: "Rep pacing cadence",
            onClick: () => {
              haptics.light();
              setShowTempoSheet(true);
            },
            value: `Level ${tempo}`
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Calculator,
            title: "Plate calculator",
            description: "Show barbell plate breakdown in workouts",
            onClick: togglePlateCalc,
            rightElement: /* @__PURE__ */ jsxRuntimeExports.jsx(SwitchToggle, { enabled: plateCalc, onToggle: togglePlateCalc })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Bell,
            title: "Workout reminders",
            description: "Scheduled days & local reminder time",
            onClick: () => {
              haptics.light();
              onNavigate("notifications");
            },
            value: (settings == null ? void 0 : settings.workoutReminders) ? `${settings.reminderTime || "18:00"}${Array.isArray(settings.reminderDays) && settings.reminderDays.length > 0 ? ` · ${settings.reminderDays.length}d` : ""}` : "Off"
          }
        ),
        onReplaySetup && /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: RotateCcw,
            title: "Replay setup",
            description: "Update goal, training days, and bodyweight",
            onClick: () => {
              haptics.light();
              onReplaySetup();
            }
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", index: 2, className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "input",
        {
          ref: fileInputRef,
          type: "file",
          accept: "application/json,.json",
          onChange: handleFileSelected,
          className: "hidden"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#9A9DA3]", children: "Data & storage" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Database,
            title: "Export all data (JSON)",
            description: "Download complete workouts, nutrition & recovery backup",
            onClick: handleExport
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Upload,
            title: "Import backup (JSON)",
            description: "Restore workouts, recovery, and settings from a file",
            onClick: () => {
              var _a2;
              return (_a2 = fileInputRef.current) == null ? void 0 : _a2.click();
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Shield,
            title: "Storage & security",
            description: "View local database counts and encryption",
            onClick: () => onNavigate("vault")
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Trash2,
            title: "Delete all local data",
            description: "Erase all workouts, nutrition, photos & settings",
            danger: true,
            onClick: () => {
              haptics.warning();
              setDeleteConfirmText("");
              setShowDeleteConfirm(true);
            }
          }
        )
      ] }),
      lastBackupReport && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          role: "status",
          "aria-live": "polite",
          className: "rounded-[16px] bg-[#17181A] border border-[#C87533]/50 p-3 space-y-2",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] font-semibold text-[#F2F2F0]", children: lastBackupReport.action === "export" ? "Export complete" : "Import complete" }),
                lastBackupReport.fileName && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] text-[#9A9DA3] break-words", children: lastBackupReport.fileName })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setLastBackupReport(null),
                  "aria-label": "Dismiss backup summary",
                  className: "w-[44px] h-[44px] -my-2 -mr-2 flex items-center justify-center text-[#9A9DA3] hover:text-[#F2F2F0] shrink-0",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 gap-x-3 gap-y-1 text-[0.75rem]", children: BACKUP_STORE_NAMES.map((store) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-1 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#9A9DA3] truncate", children: BACKUP_STORE_LABELS[store] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-semibold tabular-nums shrink-0", children: lastBackupReport.counts[store] })
            ] }, store)) })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", index: 3, className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#9A9DA3]", children: "Integrations" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          role: "button",
          tabIndex: 0,
          onClick: () => {
            haptics.light();
            setShowHealthConnectDialog(true);
          },
          onKeyDown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              haptics.light();
              setShowHealthConnectDialog(true);
            }
          },
          className: "w-full flex items-center px-4 py-2 min-h-[60px] hover:bg-[#26282C]/40 transition-colors text-left gap-3 cursor-pointer",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-[12px] flex items-center justify-center bg-[#0E0F10] border border-[#26282C] text-[#C87533] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 20 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate", children: "Health Connect" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] leading-snug mt-0.5 truncate", children: "Not connected" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: (e) => {
                  e.stopPropagation();
                  haptics.light();
                  setShowHealthConnectDialog(true);
                },
                className: "min-h-[44px] px-3.5 rounded-[12px] bg-[#0E0F10] border border-[#C87533] text-[#C87533] text-[0.9375rem] font-semibold shrink-0",
                children: "Connect"
              }
            )
          ]
        }
      ) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Reveal, { as: "section", index: 4, className: "space-y-1.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#9A9DA3]", children: "Appearance, legal & support" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Shield,
            title: "Appearance",
            description: "Theme preference",
            onClick: () => onNavigate("privacy")
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: Shield,
            title: "Privacy",
            description: "Local storage, cloud sync, export & deletion",
            onClick: () => {
              haptics.light();
              onNavigate("privacy-policy");
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: FileText,
            title: "Terms",
            description: "Personal use & health disclaimer",
            onClick: () => {
              haptics.light();
              onNavigate("terms");
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsRow,
          {
            icon: CircleQuestionMark,
            title: "Training guide & FAQ",
            description: "Splits, progression targets, and rest timers",
            onClick: () => {
              haptics.light();
              setShowHelpSheet(true);
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full flex items-center px-4 py-2 min-h-[56px]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-[12px] mr-3 flex items-center justify-center bg-[#0E0F10] border border-[#26282C] text-[#C87533] shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 20 }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 min-w-0 pr-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-medium text-[#F2F2F0] leading-tight truncate", children: "App version" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[0.8125rem] font-semibold text-[#9A9DA3] tabular-nums shrink-0", children: APP_VERSION })
        ] })
      ] })
    ] }),
    !isGuest && /* @__PURE__ */ jsxRuntimeExports.jsx(Reveal, { as: "section", index: 5, className: "pb-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: logout,
        className: "w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] flex items-center justify-center gap-2 text-[#C87533] transition-colors font-semibold text-[0.9375rem]",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(LogOut, { size: 16 }),
          "Sign out"
        ]
      }
    ) }),
    showTempoSheet && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 animate-sheet-slide-up", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Tempo guide" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3]", children: "Choose your rep pacing speed" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setShowTempoSheet(false),
            "aria-label": "Close tempo selector",
            className: UI_TOKENS.iconCircle,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: TEMPO_OPTIONS.map((opt) => {
        const selected = tempo === opt.level;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => selectTempo(opt.level),
            className: cn(
              "w-full min-h-[56px] max-h-[64px] px-4 py-2 rounded-[12px] border flex items-center justify-between gap-3 text-left transition-colors",
              selected ? "bg-[#0E0F10] border-[#C87533]" : "bg-[#0E0F10] border-[#26282C] hover:border-[#9A9DA3]"
            ),
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0] leading-tight", children: opt.label }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.8125rem] text-[#9A9DA3] leading-snug mt-0.5 line-clamp-2 whitespace-normal break-words", children: opt.detail })
              ] }),
              selected && /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 18, className: "text-[#C87533] shrink-0" })
            ]
          },
          opt.level
        );
      }) })
    ] }) }),
    showHelpSheet && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 max-h-[80vh] overflow-y-auto no-scrollbar animate-sheet-slide-up", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(BookOpen, { size: 18, className: "text-[#C87533]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Training guide" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setShowHelpSheet(false),
            "aria-label": "Close training guide",
            className: UI_TOKENS.iconCircle,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "divide-y divide-[#26282C] border-t border-[#26282C] text-[0.8125rem] text-[#9A9DA3]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-3 space-y-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Splits & free sessions" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: "Switch between plans and days in Train. On rest days, tap Start free session to add any exercise." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-3 space-y-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Automatic target progression" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: "Hit or exceed your target weight and reps on working sets and your next session load increases by 2.5 kg." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-3 space-y-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Rest timers & warm-up sets" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: "Tap a set number (1, 2, 3) to mark warm-up sets, duplicate, or remove. Checking off a set starts the rest timer." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pt-3 space-y-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Local encryption & backups" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: "Your workouts, nutrition logs, and recovery stats stay encrypted locally. Export a JSON backup anytime." })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => setShowHelpSheet(false),
          className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] font-semibold text-[0.9375rem]",
          children: "Got it"
        }
      )
    ] }) }),
    pendingImport && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "import-confirm-title",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md max-h-[85dvh] overflow-y-auto no-scrollbar rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 animate-sheet-slide-up", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { id: "import-confirm-title", className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0]", children: "Import backup?" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] break-words", children: [
              "File: ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: pendingImport.fileName })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "Records are upserted by stable ID so re-importing the same file will not double counts." }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-[12px] bg-[#0E0F10] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: BACKUP_STORE_NAMES.map((store) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3 py-1.5 flex items-center justify-between gap-2 text-[0.75rem]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#9A9DA3] truncate", children: BACKUP_STORE_LABELS[store] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-semibold tabular-nums shrink-0", children: pendingImport.counts[store] })
            ] }, store)) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: confirmImport,
                className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] font-semibold text-[0.9375rem]",
                children: "Restore backup"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setPendingImport(null),
                className: "w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] font-medium text-[0.9375rem]",
                children: "Cancel"
              }
            )
          ] })
        ] })
      }
    ),
    showDeleteConfirm && /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "fixed inset-0 z-[650] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 animate-backdrop-fade",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "delete-local-data-title",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md max-h-[85dvh] overflow-y-auto no-scrollbar rounded-t-[16px] sm:rounded-[16px] bg-[#17181A] border border-[#C87533] p-4 pt-2 pb-[max(env(safe-area-inset-bottom),16px)] space-y-3 animate-sheet-slide-up", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: UI_TOKENS.sheetHandle }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { id: "delete-local-data-title", className: "text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#C87533]", children: "Delete all local data?" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: closeDeleteDialog,
                "aria-label": "Close delete confirmation",
                className: UI_TOKENS.iconCircle,
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: "This permanently erases all 11 local data stores (workouts, nutrition, recovery, body measurements, check-in photos, custom images, custom foods, custom exercises, targets, frequency, and settings), your local encryption key, local preferences, and browser caches for Sculptr Lab." }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: user && !isGuest ? "Because you are signed in, this does NOT delete cloud copies already synced to your Google account in Cloud Firestore." : "Guest mode data is local only. Export a JSON backup first if you want to keep a copy." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { htmlFor: "settings-delete-confirm-input", className: "text-[0.75rem] text-[#9A9DA3] block", children: [
              "Type ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-semibold", children: DELETE_CONFIRM_TEXT }),
              " to enable deletion"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                id: "settings-delete-confirm-input",
                type: "text",
                value: deleteConfirmText,
                onChange: (e) => setDeleteConfirmText(e.target.value),
                autoComplete: "off",
                autoCapitalize: "characters",
                spellCheck: false,
                placeholder: DELETE_CONFIRM_TEXT,
                className: "w-full h-[48px] px-3 rounded-[12px] bg-[#0E0F10] border border-[#26282C] focus:border-[#C87533] focus:outline-none text-[0.9375rem] text-[#F2F2F0]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: confirmDeleteAll,
                disabled: !isDeleteConfirmationValid(deleteConfirmText),
                className: "w-full h-[48px] rounded-[12px] bg-[#C87533] text-[#0E0F10] font-semibold text-[0.9375rem] disabled:opacity-40 disabled:cursor-not-allowed",
                children: "Delete everything"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: closeDeleteDialog,
                className: "w-full h-[48px] rounded-[12px] bg-[#0E0F10] border border-[#26282C] text-[#F2F2F0] font-medium text-[0.9375rem]",
                children: "Cancel"
              }
            )
          ] })
        ] })
      }
    ),
    showHealthConnectDialog && /* @__PURE__ */ jsxRuntimeExports.jsx(HealthConnectDialog, { onClose: () => setShowHealthConnectDialog(false) })
  ] });
};
const PrivacyPage = ({ onBack }) => {
  const { isGuest, user } = useAuth();
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-3 pb-6 flex flex-col gap-3 max-w-[640px] mx-auto w-full", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 18, className: "text-[#C87533] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0]", children: "Privacy overview" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "Sculptr Lab is built to work locally on your device. This page explains exactly what is stored in your browser, what syncs when you sign in, and how export and deletion work in this build." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] text-[#9A9DA3]", children: [
        "Current session:",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-medium", children: isGuest || !user ? "Guest mode (local only)" : `Signed in as ${user.email || "Google account"}` })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Database, { size: 16, className: "text-[#C87533] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Stored locally on this device" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
        "Your browser saves app records in local IndexedDB storage (database",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "elite-growth-db" }),
        "):"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed space-y-1 pl-4 list-disc", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Workouts and logged sets (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "workouts" }),
          ")"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Nutrition entries (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "nutrition" }),
          ")"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Recovery logs (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "recovery" }),
          ") and body measurements (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "body_measurements" }),
          ")"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Check-in photos (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "pump_images" }),
          ") and custom exercise images (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "custom_assets" }),
          ")"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Custom foods (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "custom_foods" }),
          "), custom exercises (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "custom_exercises" }),
          "), and progression targets (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "targets" }),
          ")"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
          "Preferences/settings (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "settings" }),
          ") and quick-log frequency (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "frequency" }),
          ")"
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
        "Most IndexedDB stores above (all except ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "frequency" }),
        ") are encrypted with AES-GCM 256 using a random key kept in your browser's",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "localStorage" }),
        ". Active session drafts, split/day selections, timers, reminder schedule metadata, and custom exercise cache are stored unencrypted in ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "localStorage" }),
        " and",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "sessionStorage" }),
        ". Because the local encryption key lives in the same browser profile, local encryption only obscures stored entries from casual inspection and does not protect against someone who has full access to your device or browser."
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Cloud, { size: 16, className: "text-[#C87533] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Guest mode vs signed-in sync" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-medium", children: "Guest mode:" }),
        " Data stays strictly local on this device. Nothing is uploaded to or synced with Firebase Firestore."
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-medium", children: "Signed in with Google:" }),
        " Authentication uses Firebase Auth. When you save or delete supported records while signed in, Sculptr Lab syncs these collections to your user path in Cloud Firestore:",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "workouts" }),
        ",",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "nutrition" }),
        ",",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "recovery" }),
        ",",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "settings" }),
        ",",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "custom_foods" }),
        ",",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "custom_exercises" }),
        ", and",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "body_measurements" }),
        ". On sign-in, existing cloud copies of those collections are downloaded to this device."
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
        "Cloud Firestore records are stored as standard account-scoped documents (not encrypted with your local browser key). Check-in photos (",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "pump_images" }),
        "), custom exercise images (",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "custom_assets" }),
        "),",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "targets" }),
        ", ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "frequency" }),
        ", and in-progress workout drafts are kept locally only and are not synced to Firestore."
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { size: 16, className: "text-[#C87533] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Health Connect" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "Health Connect is not connected in this web/PWA build. No health data is currently read from or written to Health Connect." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { size: 16, className: "text-[#C87533] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Exporting your data" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
        "From Settings, tap ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "Export all data (JSON)" }),
        " to download a complete, unencrypted JSON backup containing all 11 local data stores listed above so you can keep a copy or restore it later via",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "Import backup (JSON)" }),
        ". Keep exported files safe because they are plain JSON."
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 16, className: "text-[#C87533] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "Deleting your data" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
        "From Settings, ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "Delete all local data" }),
        " requires typing ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-semibold", children: "DELETE" }),
        " to confirm. It erases all 11 local IndexedDB stores (including check-in photos, custom images, and settings), the app's local encryption key, app keys in",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "localStorage" }),
        " and",
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "sessionStorage" }),
        ", and this app's browser Cache Storage entries."
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0] font-medium", children: "Limitation for signed-in accounts:" }),
        " ",
        "Deleting all local data does ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#F2F2F0]", children: "not" }),
        " delete records already synced to Cloud Firestore under a signed-in Google account, and does not delete your Google/Firebase Auth account. If you sign in again later, synced cloud records will be pulled back onto this device unless removed individually inside the app while signed in or by deleting the account's cloud data separately."
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        onClick: onBack,
        className: "w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-semibold text-[#F2F2F0]",
        children: "Back to settings"
      }
    )
  ] });
};
const TermsPage = ({ onBack }) => {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pt-3 pb-6 flex flex-col gap-3 max-w-[640px] mx-auto w-full", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { size: 18, className: "text-[#C87533] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0]", children: "Terms of use" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[0.75rem] text-[#9A9DA3]", children: [
        "Sculptr Lab · Version ",
        APP_VERSION
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "rounded-[16px] bg-[#17181A] border border-[#26282C] divide-y divide-[#26282C] overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "1. Personal use" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "Sculptr Lab is provided for your personal fitness logging, workout planning, and nutrition tracking. You may use the app to record, review, export, and restore your own training data." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "2. Health and fitness disclaimer" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "Sculptr Lab is not medical advice, physical therapy, or clinical nutrition guidance. Estimated 1RMs, macro targets, recovery indicators, and progression suggestions are general informational tools only. Consult a qualified healthcare professional before starting or changing an exercise or diet programme, especially if you have an injury or medical condition. Stop any activity that causes pain, dizziness, or discomfort." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "3. Your data and responsibility" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "You are responsible for the accuracy of the workouts, weights, reps, body metrics, and nutrition entries you log, and for safeguarding any exported JSON backups. Because browser storage can be cleared by your device or browser settings, export periodic backups if you want an extra copy of local-only records." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "4. Health Connect availability" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "Health Connect is not connected in this web/PWA build. Reading from or writing to Health Connect requires a native Android build with Health Connect permissions granted on the device." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-[0.9375rem] font-semibold text-[#F2F2F0]", children: "5. Availability and changes" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[0.8125rem] text-[#9A9DA3] leading-relaxed", children: "The app is provided as-is without guarantees of uninterrupted availability. Features, local storage formats, and cloud sync behaviour may be updated or discontinued over time as Sculptr Lab evolves. Continued use after updates means you accept the revised terms." })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        onClick: onBack,
        className: "w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-semibold text-[#F2F2F0]",
        children: "Back to settings"
      }
    )
  ] });
};
const VIEW_TITLES = {
  main: "Settings",
  profile: "Edit profile",
  privacy: "Appearance",
  notifications: "Notifications",
  vault: "Storage details",
  "privacy-policy": "Privacy",
  terms: "Terms"
};
const SettingsOverlay = ({
  onClose,
  onReplaySetup,
  onLocalDataCleared
}) => {
  const [activeView, setActiveView] = reactExports.useState("main");
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      ...SHEET_MOTION_PROPS,
      className: "fixed inset-0 z-[500] bg-[#0E0F10] flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] overflow-x-hidden",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 px-4 h-[56px] border-b border-[#26282C] bg-[#0E0F10] shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0 flex-1", children: [
            activeView !== "main" && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setActiveView("main"),
                "aria-label": "Back to settings",
                className: "w-[44px] h-[44px] rounded-full bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[#F2F2F0] hover:border-[#C87533] transition-colors shrink-0",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { size: 20 })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#9A9DA3] leading-none", children: "Sculptr Lab" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0] leading-tight truncate mt-0.5", children: VIEW_TITLES[activeView] })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              "aria-label": "Close settings",
              className: "w-[44px] h-[44px] rounded-full bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[#F2F2F0] hover:border-[#C87533] transition-colors shrink-0",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
            }
          )
        ] }),
        activeView === "main" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          SettingsDashboard,
          {
            onNavigate: setActiveView,
            onReplaySetup,
            onLocalDataCleared: () => {
              onClose();
              onLocalDataCleared == null ? void 0 : onLocalDataCleared();
            }
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto overflow-x-hidden no-scrollbar", children: [
          activeView === "profile" && /* @__PURE__ */ jsxRuntimeExports.jsx(ProfileEditor, { onClose: () => setActiveView("main") }),
          activeView === "privacy" && /* @__PURE__ */ jsxRuntimeExports.jsx(PrivacySecurity, { onClose: () => setActiveView("main") }),
          activeView === "notifications" && /* @__PURE__ */ jsxRuntimeExports.jsx(Notifications, { onClose: () => setActiveView("main") }),
          activeView === "vault" && /* @__PURE__ */ jsxRuntimeExports.jsx(VaultDetails, { onClose: () => setActiveView("main") }),
          activeView === "privacy-policy" && /* @__PURE__ */ jsxRuntimeExports.jsx(PrivacyPage, { onBack: () => setActiveView("main") }),
          activeView === "terms" && /* @__PURE__ */ jsxRuntimeExports.jsx(TermsPage, { onBack: () => setActiveView("main") })
        ] })
      ]
    }
  );
};
export {
  SettingsOverlay
};
