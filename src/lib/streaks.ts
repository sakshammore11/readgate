import { getLocalDateKey } from './progress';

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

/**
 * Evaluates whether the streak should be reset because a full day was missed.
 * If lastCompletedDate is neither today nor yesterday, streak resets to 0.
 */
export function evaluateStreakOnLoad(
  currentStreak: number,
  lastCompletedDate: string | null,
  todayKey = getLocalDateKey()
): number {
  if (!lastCompletedDate || currentStreak <= 0) return 0;
  if (lastCompletedDate === todayKey) return currentStreak;
  const yesterdayKey = getPreviousDateKey(todayKey);
  if (lastCompletedDate === yesterdayKey) return currentStreak;
  return 0;
}

/**
 * Updates streak when today's 200-page goal is completed.
 */
export function updateStreakOnCompletion(
  currentStreak: number,
  lastCompletedDate: string | null,
  todayKey = getLocalDateKey()
): { streak: number; lastCompletedDate: string } {
  if (lastCompletedDate === todayKey) {
    return { streak: currentStreak, lastCompletedDate };
  }
  const yesterdayKey = getPreviousDateKey(todayKey);
  const nextStreak = lastCompletedDate === yesterdayKey ? currentStreak + 1 : 1;
  return { streak: nextStreak, lastCompletedDate: todayKey };
}

/**
 * Checks if the streak is at risk: deadline is within 2 hours (or already passed)
 * and today's 200-page goal is still incomplete.
 */
export function isStreakAtRisk(opts: {
  completedToday: boolean;
  dailyDeadline: string; // "HH:mm"
  now?: Date;
}): { atRisk: boolean; pastDeadline: boolean; minutesUntilDeadline: number } {
  if (opts.completedToday) {
    return { atRisk: false, pastDeadline: false, minutesUntilDeadline: 999 };
  }

  const now = opts.now ?? new Date();
  const [hh, mm] = opts.dailyDeadline.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(hh) || Number.isNaN(mm)) {
    return { atRisk: false, pastDeadline: false, minutesUntilDeadline: 999 };
  }

  const deadlineDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hh,
    mm,
    0,
    0
  );

  const diffMinutes = Math.round((deadlineDate.getTime() - now.getTime()) / 60_000);
  const pastDeadline = diffMinutes < 0;
  const atRisk = diffMinutes <= 120; // within 2 hours or past deadline

  return { atRisk, pastDeadline, minutesUntilDeadline: diffMinutes };
}
