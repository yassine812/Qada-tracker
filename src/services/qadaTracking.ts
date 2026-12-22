import { DateTime } from 'luxon';
import { loadFastingState, FASTING_CHANGED } from '../storage/fastingState.js';
import type { PrayerCounters } from '../types/index.js';

export interface QadaTracking {
  hasRemaining: boolean;
  lastVisit?: string;
  hasFasting?: boolean;
  // Older clients sent prayer dates. New app versions leave this list empty.
  completedDates: string[];
}

const storageKey = 'qada:prayer-tracking:v1';
export const QADA_TRACKING_CHANGED = 'qada-prayer-tracking-changed';
const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export function qadaTrackingSnapshot(ready: boolean, counters: PrayerCounters | null, fastingDays: number, visit: string): QadaTracking {
  return {
    hasRemaining: ready && Boolean(counters && prayers.some(prayer => counters[prayer]?.remaining > 0)),
    completedDates: [],
    ...(ready ? { lastVisit: visit, hasFasting: fastingDays > 0 } : {}),
  };
}

// Only a foreground visit counts. A tab that stays visible over midnight also
// counts for the new local day. Background activity never marks a visit.
export function watchQadaVisits(ready: boolean, counters: PrayerCounters | null) {
  let rollover: number | undefined;
  const refresh = () => {
    window.clearTimeout(rollover);
    if (document.visibilityState !== 'visible') return;
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    rollover = window.setTimeout(refresh, midnight.getTime() - now.getTime() + 100);
    try {
      publishQadaTracking(qadaTrackingSnapshot(ready, counters, loadFastingState().remainingDays, DateTime.fromJSDate(now).toISODate()!));
    } catch (error) {
      console.warn('Could not update daily visit reminder', error);
    }
  };
  refresh();
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener(FASTING_CHANGED, refresh);
  const onStorage = (event: StorageEvent) => {
    if (event.key === 'qada_fasting_state') refresh();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    window.clearTimeout(rollover);
    document.removeEventListener('visibilitychange', refresh);
    window.removeEventListener('pageshow', refresh);
    window.removeEventListener('focus', refresh);
    window.removeEventListener(FASTING_CHANGED, refresh);
    window.removeEventListener('storage', onStorage);
  };
}

export function readQadaTracking(): QadaTracking | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (typeof value?.hasRemaining !== 'boolean' || !Array.isArray(value.completedDates)) return;
    return {
      hasRemaining: value.hasRemaining,
      ...(typeof value.lastVisit === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.lastVisit)
        ? { lastVisit: value.lastVisit, hasFasting: value.hasFasting === true } : {}),
      completedDates: value.completedDates.filter((date: unknown) => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)).slice(-32),
    };
  } catch { return; }
}

export function publishQadaTracking(snapshot: QadaTracking): void {
  const value = JSON.stringify(snapshot);
  if (localStorage.getItem(storageKey) === value) return;
  localStorage.setItem(storageKey, value);
  window.dispatchEvent(new Event(QADA_TRACKING_CHANGED));
}
