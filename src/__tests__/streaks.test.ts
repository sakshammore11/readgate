import { describe, it, expect } from 'vitest';
import {
  evaluateStreakOnLoad,
  isStreakAtRisk,
  updateStreakOnCompletion,
} from '../lib/streaks';

describe('streaks & deadline risk', () => {
  it('keeps streak when last completed date was yesterday or today', () => {
    expect(evaluateStreakOnLoad(4, '2026-12-01', '2026-12-02')).toBe(4);
    expect(evaluateStreakOnLoad(4, '2026-12-02', '2026-12-02')).toBe(4);
  });

  it('resets streak to 0 when a day is missed', () => {
    expect(evaluateStreakOnLoad(5, '2026-11-30', '2026-12-02')).toBe(0);
    expect(evaluateStreakOnLoad(5, null, '2026-12-02')).toBe(0);
  });

  it('increments streak on consecutive day completion', () => {
    const res = updateStreakOnCompletion(3, '2026-12-01', '2026-12-02');
    expect(res.streak).toBe(4);
    expect(res.lastCompletedDate).toBe('2026-12-02');
  });

  it('flags streak at risk when deadline is within 2 hours and incomplete', () => {
    const nowNear = new Date(2026, 11, 2, 20, 45, 0); // 20:45, deadline 22:00 (75 mins left)
    const near = isStreakAtRisk({
      completedToday: false,
      dailyDeadline: '22:00',
      now: nowNear,
    });
    expect(near.atRisk).toBe(true);
    expect(near.pastDeadline).toBe(false);

    const nowSafe = new Date(2026, 11, 2, 14, 0, 0);
    const safe = isStreakAtRisk({
      completedToday: false,
      dailyDeadline: '22:00',
      now: nowSafe,
    });
    expect(safe.atRisk).toBe(false);

    const done = isStreakAtRisk({
      completedToday: true,
      dailyDeadline: '22:00',
      now: nowNear,
    });
    expect(done.atRisk).toBe(false);
  });
});
