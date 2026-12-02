import type { DailyProgress } from '../types';

export const DAILY_GOAL_PAGES = 200;
export const CHECKPOINT_INTERVAL = 10;
export const MAX_SESSION_VIOLATIONS = 3;
export const REWIND_PAGES_ON_VIOLATION = 2;

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialDailyProgress(
  dateKey = getLocalDateKey(),
  carryOverDocPage = 1
): DailyProgress {
  return {
    dateKey,
    pagesReadToday: 0,
    unlockedPageInDoc: Math.max(1, carryOverDocPage),
    currentPageInDoc: Math.max(1, carryOverDocPage),
    passedCheckpoints: [],
    claimedCheckpoints: [],
    totalReadingSecondsToday: 0,
    blockStartTimestamp: Date.now(),
    breakMinutesUsedToday: 0,
    sessionViolations: 0,
    quizzesPassedToday: 0,
    quizzesAttemptedToday: 0,
    perfectQuizzesToday: 0,
    coinsEarnedToday: 0,
    completedToday: false,
    deadlineEmailSentForDate: null,
  };
}

/**
 * Resets daily counters when the calendar day changes, while carrying over
 * the PDF page position so the reader continues where they left off.
 */
export function rolloverDailyProgressIfNeeded(
  existing: DailyProgress | null,
  todayKey = getLocalDateKey()
): DailyProgress {
  if (!existing) {
    return createInitialDailyProgress(todayKey, 1);
  }
  if (existing.dateKey === todayKey) {
    return existing;
  }
  return createInitialDailyProgress(todayKey, existing.currentPageInDoc);
}

/**
 * Returns the current 10-page checkpoint block label, e.g. "Pages 1-10" or "Pages 11-20".
 */
export function getCheckpointBlock(pagesReadToday: number): {
  start: number;
  end: number;
  label: string;
} {
  const effectiveIndex = Math.min(pagesReadToday, DAILY_GOAL_PAGES - 1);
  const blockNum = Math.floor(effectiveIndex / CHECKPOINT_INTERVAL);
  const start = blockNum * CHECKPOINT_INTERVAL + 1;
  const end = Math.min(DAILY_GOAL_PAGES, (blockNum + 1) * CHECKPOINT_INTERVAL);
  return { start, end, label: `Pages ${start}-${end}` };
}

export function canJumpToPage(targetPage: number, unlockedPageInDoc: number, totalDocPages: number): boolean {
  return targetPage >= 1 && targetPage <= Math.min(unlockedPageInDoc, totalDocPages);
}

/**
 * Advance one page forward. Handles wrapping if the PDF has fewer than 200 pages
 * by looping back to page 1 after the last page of the PDF, while still counting
 * daily progress toward 200 pages.
 */
export function advancePageProgress(
  progress: DailyProgress,
  totalDocPages: number
): {
  nextProgress: DailyProgress;
  triggeredCheckpoint: number | null;
  reachedDailyGoal: boolean;
} {
  const isViewingPreviousPage = progress.currentPageInDoc < progress.unlockedPageInDoc;

  if (isViewingPreviousPage) {
    return {
      nextProgress: {
        ...progress,
        currentPageInDoc: progress.currentPageInDoc + 1,
      },
      triggeredCheckpoint: null,
      reachedDailyGoal: false,
    };
  }

  const nextPagesRead = Math.min(DAILY_GOAL_PAGES, progress.pagesReadToday + 1);
  const nextDocPage =
    progress.currentPageInDoc >= totalDocPages ? 1 : progress.currentPageInDoc + 1;

  const isCheckpointPage =
    nextPagesRead > 0 &&
    nextPagesRead % CHECKPOINT_INTERVAL === 0 &&
    !progress.passedCheckpoints.includes(nextPagesRead);

  const reachedDailyGoal = nextPagesRead >= DAILY_GOAL_PAGES && !isCheckpointPage;

  return {
    nextProgress: {
      ...progress,
      pagesReadToday: nextPagesRead,
      currentPageInDoc: nextDocPage,
      unlockedPageInDoc: nextDocPage,
      completedToday: reachedDailyGoal ? true : progress.completedToday,
    },
    triggeredCheckpoint: isCheckpointPage ? nextPagesRead : null,
    reachedDailyGoal,
  };
}

/**
 * Rewind progress by N pages (used for >3 fullscreen/tab-switch violations).
 * Never rewinds below 0 daily pages or below the start of the already-passed checkpoint.
 */
export function applyRewindPenalty(
  progress: DailyProgress,
  rewindPages = REWIND_PAGES_ON_VIOLATION,
  totalDocPages = 220
): DailyProgress {
  const lastPassed =
    progress.passedCheckpoints.length > 0
      ? Math.max(...progress.passedCheckpoints)
      : 0;

  const actualRewind = Math.min(rewindPages, Math.max(0, progress.pagesReadToday - lastPassed));
  const newPagesRead = Math.max(lastPassed, progress.pagesReadToday - actualRewind);

  let newDocPage = progress.currentPageInDoc - actualRewind;
  if (newDocPage < 1) {
    newDocPage = Math.max(1, totalDocPages + newDocPage);
  }

  return {
    ...progress,
    pagesReadToday: newPagesRead,
    currentPageInDoc: newDocPage,
    unlockedPageInDoc: newDocPage,
  };
}

/**
 * Rewind the current 10-page block when a checkpoint quiz is failed (< 2/3).
 */
export function rewindFailedCheckpointBlock(
  progress: DailyProgress,
  blockEndPage: number,
  totalDocPages: number
): DailyProgress {
  const blockStartDaily = Math.max(0, blockEndPage - CHECKPOINT_INTERVAL);
  const pagesToRewind = Math.max(0, progress.pagesReadToday - blockStartDaily);
  let newDocPage = progress.currentPageInDoc - pagesToRewind;
  if (newDocPage < 1) {
    newDocPage = Math.max(1, totalDocPages + newDocPage);
  }

  return {
    ...progress,
    pagesReadToday: blockStartDaily,
    currentPageInDoc: newDocPage,
    unlockedPageInDoc: newDocPage,
    blockStartTimestamp: Date.now(),
  };
}
