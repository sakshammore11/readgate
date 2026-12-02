import { useEffect, useRef, useState, useCallback } from 'react';
import { useReadGateStore } from './store/useReadGateStore';
import { useAntiSkim } from './hooks/useAntiSkim';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { isStreakAtRisk } from './lib/streaks';
import { OnboardingModal } from './components/OnboardingModal';
import { TopBar } from './components/TopBar';
import { PdfReader } from './components/PdfReader';
import { CheckpointQuiz } from './components/CheckpointQuiz';
import { RewardModal } from './components/RewardModal';
import { SidePanel } from './components/SidePanel';
import { BreakOverlay } from './components/BreakOverlay';
import { CompletionScreen } from './components/CompletionScreen';
import { MilestoneToast } from './components/MilestoneToast';

export function App() {
  const {
    initialized,
    pdfDoc,
    settings,
    daily,
    checkpoint,
    rewardModal,
    breakActive,
    initApp,
    recordViolation,
    goToPreviousPage,
    toggleMute,
    cycleTheme,
    toggleSidePanel,
    markDeadlineEmailSent,
  } = useReadGateStore();

  const [canNext, setCanNext] = useState(false);
  const nextTriggerRef = useRef<() => void>(() => {});

  useEffect(() => {
    initApp();
  }, [initApp]);

  const showOnboarding =
    initialized &&
    (!settings.onboardingCompleted || (settings.readingMode === 'pdf' && !pdfDoc));
  const readingActive =
    initialized &&
    !showOnboarding &&
    !daily.completedToday &&
    !checkpoint?.active &&
    !rewardModal &&
    !breakActive;

  const {
    isTabHidden,
    isIdle,
    isFullscreen,
    requestFullscreen,
    toggleFullscreen,
    resetIdleTimer,
  } = useAntiSkim({
    enabled: readingActive,
    onViolation: recordViolation,
  });

  const handleNextReadyChange = useCallback((ready: boolean, trigger: () => void) => {
    setCanNext(ready);
    nextTriggerRef.current = trigger;
  }, []);

  useKeyboardShortcuts({
    enabled: readingActive && !isTabHidden && !isIdle,
    canGoNext: canNext,
    onNext: () => nextTriggerRef.current(),
    onPrev: goToPreviousPage,
    onToggleFullscreen: toggleFullscreen,
    onToggleMute: toggleMute,
    onCycleTheme: cycleTheme,
    onToggleHub: toggleSidePanel,
  });

  // Optional accountability email check every 60s when deadline is passed
  useEffect(() => {
    if (
      !initialized ||
      !settings.emailNotifyEnabled ||
      !settings.friendEmail ||
      daily.completedToday ||
      daily.deadlineEmailSentForDate === daily.dateKey
    ) {
      return;
    }

    const checkAndNotify = () => {
      const { pastDeadline } = isStreakAtRisk({
        completedToday: daily.completedToday,
        dailyDeadline: settings.dailyDeadline,
      });
      if (pastDeadline) {
        markDeadlineEmailSent();
        fetch('/api/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            friendEmail: settings.friendEmail,
            pagesReadToday: daily.pagesReadToday,
            dailyDeadline: settings.dailyDeadline,
          }),
        }).catch(() => {});
      }
    };

    checkAndNotify();
    const id = window.setInterval(checkAndNotify, 60_000);
    return () => window.clearInterval(id);
  }, [
    initialized,
    settings.emailNotifyEnabled,
    settings.friendEmail,
    settings.dailyDeadline,
    daily.completedToday,
    daily.deadlineEmailSentForDate,
    daily.dateKey,
    daily.pagesReadToday,
    markDeadlineEmailSent,
  ]);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-sm font-medium opacity-70">Loading ReadGate...</p>
      </div>
    );
  }

  const avgSecondsPerPage =
    daily.pagesReadToday > 0 && daily.totalReadingSecondsToday > 10
      ? Math.max(10, Math.round(daily.totalReadingSecondsToday / daily.pagesReadToday))
      : 28;

  return (
    <div className="min-h-screen h-screen flex flex-col overflow-hidden rg-noise">
      <TopBar
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        avgSecondsPerPage={avgSecondsPerPage}
        zenFade={readingActive}
      />

      {daily.completedToday ? (
        <CompletionScreen />
      ) : (
        <PdfReader
          isTabHidden={isTabHidden}
          isIdle={isIdle}
          onResumeIdle={resetIdleTimer}
          onNextReadyChange={handleNextReadyChange}
        />
      )}

      {showOnboarding && <OnboardingModal onStartReading={requestFullscreen} />}
      <CheckpointQuiz />
      <RewardModal />
      <BreakOverlay />
      <SidePanel />
      <MilestoneToast />
    </div>
  );
}

export default App;
