export const READING_WPM = 220;
export const MIN_DWELL_SECONDS = 10;
export const SCANNED_PAGE_DWELL_SECONDS = 15;
export const IDLE_TIMEOUT_MS = 30_000;

export interface DwellTimerState {
  requiredSeconds: number;
  elapsedSeconds: number;
  isPaused: boolean;
  pauseReason: 'hidden' | 'idle' | 'break' | 'modal' | null;
}

/**
 * Compute minimum dwell time in seconds for a page:
 * - Image-only or scanned pages: fixed 15 seconds.
 * - Text pages: ceil((wordCount / 220) * 60), minimum 10 seconds.
 */
export function calculateDwellSeconds(
  wordCount: number,
  isScannedOrImageOnly: boolean
): number {
  if (isScannedOrImageOnly) {
    return SCANNED_PAGE_DWELL_SECONDS;
  }
  const rawSeconds = Math.ceil((Math.max(0, wordCount) / READING_WPM) * 60);
  return Math.max(MIN_DWELL_SECONDS, rawSeconds);
}

export function createDwellTimer(requiredSeconds: number): DwellTimerState {
  return {
    requiredSeconds: Math.max(1, requiredSeconds),
    elapsedSeconds: 0,
    isPaused: false,
    pauseReason: null,
  };
}

export function tickDwellTimer(state: DwellTimerState, deltaSeconds = 1): DwellTimerState {
  if (state.isPaused || state.elapsedSeconds >= state.requiredSeconds) {
    return state;
  }
  return {
    ...state,
    elapsedSeconds: Math.min(state.requiredSeconds, state.elapsedSeconds + deltaSeconds),
  };
}

export function pauseDwellTimer(
  state: DwellTimerState,
  reason: NonNullable<DwellTimerState['pauseReason']>
): DwellTimerState {
  return {
    ...state,
    isPaused: true,
    pauseReason: reason,
  };
}

export function resumeDwellTimer(state: DwellTimerState): DwellTimerState {
  return {
    ...state,
    isPaused: false,
    pauseReason: null,
  };
}

export function isDwellComplete(state: DwellTimerState): boolean {
  return state.elapsedSeconds >= state.requiredSeconds;
}

export function getDwellRemainingSeconds(state: DwellTimerState): number {
  return Math.max(0, Math.ceil(state.requiredSeconds - state.elapsedSeconds));
}
