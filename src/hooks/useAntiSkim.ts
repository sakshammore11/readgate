import { useEffect, useRef, useState, useCallback } from 'react';
import { IDLE_TIMEOUT_MS } from '../lib/dwellTimer';

interface UseAntiSkimOptions {
  enabled: boolean; // false when onboarding, checkpoint modal, reward modal, break, or completed
  onViolation: (reason: 'fullscreen' | 'tab') => void;
}

export function useAntiSkim({ enabled, onViolation }: UseAntiSkimOptions) {
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [isIdle, setIsIdle] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  const idleTimerRef = useRef<number | null>(null);
  const wasFullscreenRef = useRef<boolean>(false);
  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;

  const resetIdleTimer = useCallback(() => {
    setIsIdle(false);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      setIsIdle(true);
    }, IDLE_TIMEOUT_MS);
  }, []);

  const requestFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Browser may block fullscreen if not triggered by user gesture
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    resetIdleTimer();
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'wheel'];
    const handleActivity = () => resetIdleTimer();

    events.forEach((ev) => window.addEventListener(ev, handleActivity, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleActivity));
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [resetIdleTimer]);

  useEffect(() => {
    const handleVisibility = () => {
      const hidden = document.hidden;
      setIsTabHidden(hidden);
      if (hidden && enabled) {
        onViolationRef.current('tab');
      }
    };

    const handleFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (wasFullscreenRef.current && !fs && enabled) {
        onViolationRef.current('fullscreen');
      }
      wasFullscreenRef.current = fs;
    };

    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [enabled]);

  return {
    isTabHidden,
    isIdle,
    isFullscreen,
    requestFullscreen,
    toggleFullscreen,
    resetIdleTimer,
  };
}
