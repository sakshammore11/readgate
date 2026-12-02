import { useEffect } from 'react';

interface ShortcutHandlers {
  enabled: boolean;
  canGoNext: boolean;
  onNext: () => void;
  onPrev: () => void;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
  onCycleTheme: () => void;
  onToggleHub: () => void;
}

export function useKeyboardShortcuts({
  enabled,
  canGoNext,
  onNext,
  onPrev,
  onToggleFullscreen,
  onToggleMute,
  onCycleTheme,
  onToggleHub,
}: ShortcutHandlers) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (canGoNext) {
          onNext();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        onToggleFullscreen();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        onToggleMute();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        onCycleTheme();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        onToggleHub();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    enabled,
    canGoNext,
    onNext,
    onPrev,
    onToggleFullscreen,
    onToggleMute,
    onCycleTheme,
    onToggleHub,
  ]);
}
