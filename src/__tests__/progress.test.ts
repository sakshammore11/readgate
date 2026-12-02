import { describe, it, expect } from 'vitest';
import {
  advancePageProgress,
  applyRewindPenalty,
  canJumpToPage,
  createInitialDailyProgress,
  getCheckpointBlock,
  rewindFailedCheckpointBlock,
  rolloverDailyProgressIfNeeded,
} from '../lib/progress';

describe('progress & checkpoint flow', () => {
  it('computes checkpoint block labels accurately', () => {
    expect(getCheckpointBlock(0).label).toBe('Pages 1-10');
    expect(getCheckpointBlock(10).label).toBe('Pages 11-20');
    expect(getCheckpointBlock(199).label).toBe('Pages 191-200');
  });

  it('blocks skipping ahead past unlocked page', () => {
    expect(canJumpToPage(1, 5, 220)).toBe(true);
    expect(canJumpToPage(5, 5, 220)).toBe(true);
    expect(canJumpToPage(6, 5, 220)).toBe(false);
    expect(canJumpToPage(0, 5, 220)).toBe(false);
  });

  it('triggers checkpoint every 10 pages', () => {
    let progress = createInitialDailyProgress('2026-12-02', 1);
    for (let i = 0; i < 9; i++) {
      const res = advancePageProgress(progress, 220);
      expect(res.triggeredCheckpoint).toBeNull();
      progress = res.nextProgress;
    }
    const tenth = advancePageProgress(progress, 220);
    expect(tenth.nextProgress.pagesReadToday).toBe(10);
    expect(tenth.triggeredCheckpoint).toBe(10);
  });

  it('rewinds 2 pages on violation without crossing passed checkpoints', () => {
    let progress = createInitialDailyProgress('2026-12-02', 1);
    progress.pagesReadToday = 13;
    progress.currentPageInDoc = 14;
    progress.unlockedPageInDoc = 14;
    progress.passedCheckpoints = [10];

    const rewound = applyRewindPenalty(progress, 2, 220);
    expect(rewound.pagesReadToday).toBe(11);
    expect(rewound.currentPageInDoc).toBe(12);

    // Should not rewind below passed checkpoint 10
    const rewoundAgain = applyRewindPenalty(rewound, 2, 220);
    expect(rewoundAgain.pagesReadToday).toBe(10);
  });

  it('rewinds entire 10-page block when checkpoint quiz fails', () => {
    const progress = createInitialDailyProgress('2026-12-02', 1);
    progress.pagesReadToday = 20;
    progress.currentPageInDoc = 21;
    progress.unlockedPageInDoc = 21;
    progress.passedCheckpoints = [10];

    const failed = rewindFailedCheckpointBlock(progress, 20, 220);
    expect(failed.pagesReadToday).toBe(10);
    expect(failed.currentPageInDoc).toBe(11);
    expect(failed.unlockedPageInDoc).toBe(11);
  });

  it('resets daily progress on new day while carrying over PDF position', () => {
    const yesterday = createInitialDailyProgress('2026-12-01', 1);
    yesterday.pagesReadToday = 55;
    yesterday.currentPageInDoc = 56;
    yesterday.unlockedPageInDoc = 56;

    const today = rolloverDailyProgressIfNeeded(yesterday, '2026-12-02');
    expect(today.dateKey).toBe('2026-12-02');
    expect(today.pagesReadToday).toBe(0);
    expect(today.currentPageInDoc).toBe(56);
    expect(today.unlockedPageInDoc).toBe(56);
  });
});
