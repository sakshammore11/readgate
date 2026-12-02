import { describe, it, expect } from 'vitest';
import {
  calculateDwellSeconds,
  createDwellTimer,
  getDwellRemainingSeconds,
  isDwellComplete,
  pauseDwellTimer,
  resumeDwellTimer,
  tickDwellTimer,
} from '../lib/dwellTimer';

describe('dwellTimer', () => {
  it('enforces a minimum of 10 seconds for short text pages', () => {
    expect(calculateDwellSeconds(10, false)).toBe(10);
    expect(calculateDwellSeconds(30, false)).toBe(10);
  });

  it('computes wordCount / 220 wpm in seconds for longer pages', () => {
    // 220 words => 60 seconds
    expect(calculateDwellSeconds(220, false)).toBe(60);
    // 440 words => 120 seconds
    expect(calculateDwellSeconds(440, false)).toBe(120);
  });

  it('uses fixed 15 seconds for scanned or image-only pages', () => {
    expect(calculateDwellSeconds(0, true)).toBe(15);
    expect(calculateDwellSeconds(500, true)).toBe(15);
  });

  it('pauses on hidden tab or idle and resumes cleanly', () => {
    let timer = createDwellTimer(10);
    timer = tickDwellTimer(timer, 4);
    expect(timer.elapsedSeconds).toBe(4);
    expect(getDwellRemainingSeconds(timer)).toBe(6);

    timer = pauseDwellTimer(timer, 'hidden');
    timer = tickDwellTimer(timer, 5);
    expect(timer.elapsedSeconds).toBe(4);
    expect(timer.pauseReason).toBe('hidden');

    timer = pauseDwellTimer(timer, 'idle');
    timer = tickDwellTimer(timer, 5);
    expect(timer.elapsedSeconds).toBe(4);
    expect(timer.pauseReason).toBe('idle');

    timer = resumeDwellTimer(timer);
    timer = tickDwellTimer(timer, 6);
    expect(isDwellComplete(timer)).toBe(true);
    expect(getDwellRemainingSeconds(timer)).toBe(0);
  });
});
