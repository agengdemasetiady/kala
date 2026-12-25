import type { ClassSession, NotifPrefs, TaskItem } from '../types';
import { getDayIndexMon0, getTodayIso } from './format';

const FIRED_NOTIFS_KEY = 'kala_fired_notifs_v1';
let lastManualOsPushTs = 0;

function getFiredMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(FIRED_NOTIFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

function markNotifFired(key: string) {
  try {
    const map = getFiredMap();
    const now = Date.now();
    // Prune entries older than 7 days
    const pruned: Record<string, number> = {};
    for (const [k, ts] of Object.entries(map)) {
      if (now - ts < 7 * 86_400_000) {
        pruned[k] = ts;
      }
    }
    pruned[key] = now;
    localStorage.setItem(FIRED_NOTIFS_KEY, JSON.stringify(pruned));
  } catch {
    // ignore storage errors
  }
}

export function getNotificationSupportStatus(): 'unsupported' | NotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const res = await Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

/**
 * Dispatches a real OS-level notification via ServiceWorkerRegistration (required on Android Chrome & iOS PWA),
 * falling back to window.Notification on desktop browsers without an active SW controller.
 */
export async function sendNativeDeviceNotification(opts: {
  title: string;
  body: string;
  tag?: string;
  taskId?: string;
  isManualTest?: boolean;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  // Rate-limit manual browser OS test pushes (15s cooldown) so Chrome Android never flags origin as spam
  const now = Date.now();
  if (opts.isManualTest && now - lastManualOsPushTs < 15_000) {
    return false;
  }
  if (opts.isManualTest) {
    lastManualOsPushTs = now;
  }

  const tag = opts.tag || 'kala-deadline';

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(opts.title, {
          body: opts.body,
          icon: '/pwa-192.svg',
          badge: '/favicon.svg',
          tag,
          data: {
            url: '/#ruang-kerja',
            taskId: opts.taskId || null
          }
        });
        return true;
      }
    }
  } catch {
    // fallback to desktop Notification constructor below
  }

  try {
    const n = new Notification(opts.title, {
      body: opts.body,
      icon: '/pwa-192.svg',
      tag
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

function parseTaskDeadlineMs(task: TaskItem): number | null {
  const time = task.dueTime && /^\d{2}:\d{2}$/.test(task.dueTime) ? task.dueTime : '23:59';
  const dt = new Date(`${task.dueDate}T${time}:00`);
  const ms = dt.getTime();
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Evaluates pending tasks & today's class schedule against user notification preferences.
 * Fires native OS/phone notifications once per threshold window (H-1 / 24h, H-2h, Morning recap).
 */
export async function checkAndDispatchDeadlineNotifications(params: {
  tasks: TaskItem[];
  schedule: ClassSession[];
  notifPrefs: NotifPrefs;
  onInAppAlert?: (payload: { title: string; body: string; taskId?: string }) => void;
}): Promise<void> {
  const { tasks, schedule, notifPrefs, onInAppAlert } = params;
  const now = Date.now();
  const fired = getFiredMap();
  const pending = tasks.filter((t) => t.status !== 'done');

  for (const task of pending) {
    const dueMs = parseTaskDeadlineMs(task);
    if (!dueMs) continue;
    const diffHours = (dueMs - now) / 3_600_000;

    // 1. Urgent <= 2 hours window (between 0 and 2.2 hours remaining)
    if (notifPrefs.h2 && diffHours > 0 && diffHours <= 2.2) {
      const key = `h2_${task.id}_${task.dueDate}`;
      if (!fired[key]) {
        markNotifFired(key);
        const minsLeft = Math.max(1, Math.round((dueMs - now) / 60_000));
        const label = minsLeft >= 60 ? `${Math.round(diffHours)} jam lagi` : `${minsLeft} menit lagi`;
        const title = `Tenggat ${label}!`;
        const body = `${task.title} harus dikumpulkan pukul ${task.dueTime || '23:59'}.`;
        const pushed = await sendNativeDeviceNotification({
          title,
          body,
          tag: key,
          taskId: task.id
        });
        if (!pushed) {
          onInAppAlert?.({ title, body, taskId: task.id });
        }
        return;
      }
    }

    // 2. H-1 / Tomorrow deadline window (between 2.2h and 28h remaining)
    if (notifPrefs.h24 && diffHours > 2.2 && diffHours <= 28) {
      const key = `h24_${task.id}_${task.dueDate}`;
      if (!fired[key]) {
        markNotifFired(key);
        const todayIso = getTodayIso();
        const whenWord = task.dueDate === todayIso ? 'Hari ini' : 'Besok';
        const title = `Pengingat Tenggat ${whenWord}`;
        const body = `${task.title} - batas kumpul pukul ${task.dueTime || '23:59'}.`;
        const pushed = await sendNativeDeviceNotification({
          title,
          body,
          tag: key,
          taskId: task.id
        });
        if (!pushed) {
          onInAppAlert?.({ title, body, taskId: task.id });
        }
        return;
      }
    }
  }

  // 3. Morning Recap (06:00 - 10:30 local time, once per day)
  const currentHour = new Date().getHours();
  if (notifPrefs.morning && currentHour >= 6 && currentHour <= 10) {
    const todayIso = getTodayIso();
    const morningKey = `morning_${todayIso}`;
    if (!fired[morningKey]) {
      const todayIdx = getDayIndexMon0(todayIso);
      const todayClasses = schedule.filter((s) => s.day === todayIdx).length;
      const dueToday = pending.filter((t) => t.dueDate === todayIso).length;
      if (todayClasses > 0 || dueToday > 0) {
        markNotifFired(morningKey);
        const title = 'Rekap Kuliah Hari Ini';
        const body = `Ada ${todayClasses} sesi kelas dan ${dueToday} tenggat tugas hari ini.`;
        await sendNativeDeviceNotification({
          title,
          body,
          tag: morningKey
        });
      }
    }
  }
}
