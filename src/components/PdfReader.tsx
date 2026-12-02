import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  PauseCircle,
  AlertOctagon,
  X,
  ArrowDown,
  BookOpen,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import { extractPageInfo, renderPdfPageToCanvas } from '../lib/pdfService';
import {
  calculateDwellSeconds,
  createDwellTimer,
  getDwellRemainingSeconds,
  isDwellComplete,
  pauseDwellTimer,
  resumeDwellTimer,
  tickDwellTimer,
  type DwellTimerState,
} from '../lib/dwellTimer';
import { CHECKPOINT_INTERVAL } from '../lib/progress';

interface PdfReaderProps {
  isTabHidden: boolean;
  isIdle: boolean;
  onResumeIdle: () => void;
  onNextReadyChange: (canNext: boolean, triggerNext: () => void) => void;
}

export const PdfReader: React.FC<PdfReaderProps> = ({
  isTabHidden,
  isIdle,
  onResumeIdle,
  onNextReadyChange,
}) => {
  const {
    pdfDoc,
    pdfMeta,
    daily,
    settings,
    checkpoint,
    rewardModal,
    breakActive,
    warningBanner,
    dismissWarning,
    goToPreviousPage,
    completeCurrentPage,
    addReadingSecond,
  } = useReadGateStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [timer, setTimer] = useState<DwellTimerState>(() => createDwellTimer(10));
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const [pageWordCount, setPageWordCount] = useState<number>(0);
  const [isScanned, setIsScanned] = useState(false);
  const [rendering, setRendering] = useState(false);

  const isPhysical = settings.readingMode === 'physical';
  const isViewingPrevious = daily.currentPageInDoc < daily.unlockedPageInDoc;
  const externalPauseReason = checkpoint?.active
    ? 'modal'
    : rewardModal
    ? 'modal'
    : breakActive
    ? 'break'
    : isTabHidden
    ? 'hidden'
    : !isPhysical && isIdle
    ? 'idle'
    : null;

  const checkScrollBottom = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
    if (atBottom) {
      setScrolledToBottom(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (isPhysical) {
      setRendering(false);
      setScrolledToBottom(true);
      setIsScanned(false);
      setPageWordCount(0);
      setTimer(createDwellTimer(settings.physicalSecondsPerPage));
      return;
    }
    if (!pdfDoc) return;

    const loadPage = async () => {
      setRendering(true);
      setScrolledToBottom(false);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }

      try {
        const info = await extractPageInfo(pdfDoc, daily.currentPageInDoc);
        if (cancelled) return;
        setPageWordCount(info.wordCount);
        setIsScanned(info.isScannedOrImageOnly);

        const reqSec = calculateDwellSeconds(info.wordCount, info.isScannedOrImageOnly);
        setTimer(createDwellTimer(reqSec));

        if (canvasRef.current && scrollContainerRef.current) {
          const width = scrollContainerRef.current.clientWidth - 32;
          await renderPdfPageToCanvas(pdfDoc, daily.currentPageInDoc, canvasRef.current, width);
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
          requestAnimationFrame(() => checkScrollBottom());
        }
      }
    };

    loadPage();
    return () => {
      cancelled = true;
    };
  }, [isPhysical, settings.physicalSecondsPerPage, pdfDoc, daily.currentPageInDoc, checkScrollBottom]);

  useEffect(() => {
    setTimer((prev) =>
      externalPauseReason ? pauseDwellTimer(prev, externalPauseReason) : resumeDwellTimer(prev)
    );
  }, [externalPauseReason]);

  useEffect(() => {
    if (externalPauseReason || (!isPhysical && !pdfDoc) || daily.completedToday) return;
    const id = window.setInterval(() => {
      setTimer((prev) => tickDwellTimer(prev, 1));
      addReadingSecond();
    }, 1000);
    return () => window.clearInterval(id);
  }, [externalPauseReason, isPhysical, pdfDoc, daily.completedToday, addReadingSecond]);

  const dwellDone = isDwellComplete(timer);
  const remainingSec = getDwellRemainingSeconds(timer);
  const canGoNext = isViewingPrevious || (dwellDone && scrolledToBottom && !rendering);

  const handleNext = useCallback(() => {
    if (!canGoNext) return;
    completeCurrentPage();
  }, [canGoNext, completeCurrentPage]);

  useEffect(() => {
    onNextReadyChange(canGoNext, handleNext);
  }, [canGoNext, handleNext, onNextReadyChange]);

  const fontClass =
    settings.font === 'serif'
      ? 'font-serif'
      : settings.font === 'mono'
      ? 'font-mono'
      : 'font-sans';

  // Button small SVG ring
  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = timer.requiredSeconds > 0 ? timer.elapsedSeconds / timer.requiredSeconds : 1;
  const strokeDashoffset = circumference * (1 - Math.min(1, progressRatio));

  // Hero Chronograph Dial for Physical Book Mode
  const dialRadius = 86;
  const dialCirc = 2 * Math.PI * dialRadius;
  const dialOffset = dialCirc * (1 - Math.min(1, progressRatio));
  const pagesInCurrentBlock = daily.pagesReadToday % CHECKPOINT_INTERVAL;

  return (
    <div className={`relative flex-1 flex flex-col overflow-hidden ${fontClass}`}>
      {/* Violation / Info Banner */}
      {warningBanner && (
        <div
          role="alert"
          className="mx-auto mt-3 max-w-3xl w-[calc(100%-1.5rem)] rounded-2xl border border-amber-500/40 bg-amber-500/10 backdrop-blur-md px-4 py-2.5 text-xs sm:text-sm text-amber-600 dark:text-amber-300 flex items-center justify-between gap-3 shadow-lg"
        >
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 shrink-0 text-amber-500" />
            <span>{warningBanner}</span>
          </div>
          <button
            type="button"
            onClick={dismissWarning}
            aria-label="Dismiss warning"
            className="p-1 hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Viewport */}
      <div
        ref={scrollContainerRef}
        onScroll={checkScrollBottom}
        className="flex-1 overflow-y-auto px-3 sm:px-6 py-6 flex flex-col"
      >
        <div className="max-w-4xl w-full mx-auto flex-1 flex flex-col items-center justify-center">
          {isPhysical ? (
            <div
              key={daily.currentPageInDoc}
              className="animate-page-enter relative w-full max-w-xl rounded-3xl border p-7 sm:p-10 text-center space-y-6 rg-glass overflow-hidden"
              style={{ borderColor: 'var(--rg-border)' }}
            >
              {/* Subtle top accent bar */}
              <div
                className="absolute top-0 inset-x-0 h-1"
                style={{
                  background: 'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))',
                }}
              />

              {/* Header */}
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--rg-border)',
                    backgroundColor: 'var(--rg-surface-muted)',
                  }}
                >
                  <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                  Physical Book Companion
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight pt-1">
                  {settings.physicalBookTitle}
                </h1>
              </div>

              {/* Precision Chronograph Focus Dial */}
              <div className="relative mx-auto w-52 h-52 flex items-center justify-center">
                <svg className="w-52 h-52 -rotate-90" viewBox="0 0 200 200">
                  <defs>
                    <linearGradient id="rgDialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={canGoNext ? '#10b981' : 'var(--rg-accent)'} />
                      <stop offset="100%" stopColor={canGoNext ? '#34d399' : 'var(--rg-accent-2)'} />
                    </linearGradient>
                  </defs>
                  {/* Outer subtle track */}
                  <circle
                    cx="100"
                    cy="100"
                    r={dialRadius}
                    fill="none"
                    stroke="var(--rg-border)"
                    strokeWidth="8"
                  />
                  {/* Dashed precision tick ring */}
                  <circle
                    cx="100"
                    cy="100"
                    r={dialRadius - 12}
                    fill="none"
                    stroke="var(--rg-border)"
                    strokeWidth="1.5"
                    strokeDasharray="2 7"
                  />
                  {/* Active progress arc */}
                  <circle
                    cx="100"
                    cy="100"
                    r={dialRadius}
                    fill="none"
                    stroke="url(#rgDialGrad)"
                    strokeWidth="8"
                    strokeDasharray={dialCirc}
                    strokeDashoffset={dialOffset}
                    strokeLinecap="round"
                    className="transition-all duration-500 ease-out"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[11px] font-bold uppercase tracking-widest opacity-55">
                    Page
                  </span>
                  <span className="text-5xl font-extrabold tabular-nums tracking-tight my-0.5">
                    {daily.currentPageInDoc}
                  </span>
                  {canGoNext ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500">
                      <Sparkles className="w-3.5 h-3.5" /> Ready to flip
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-semibold opacity-70 tabular-nums">
                      {remainingSec}s focus
                    </span>
                  )}
                </div>
              </div>

              {/* 10-Page Checkpoint Block Dots */}
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2">
                  {Array.from({ length: CHECKPOINT_INTERVAL }).map((_, i) => {
                    const done = i < pagesInCurrentBlock;
                    const current = i === pagesInCurrentBlock;
                    return (
                      <span
                        key={i}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                          done
                            ? 'w-2.5 bg-emerald-500 shadow-xs'
                            : current
                            ? 'w-6 bg-indigo-500'
                            : 'w-2.5 opacity-25 bg-current'
                        }`}
                      />
                    );
                  })}
                </div>
                <p className="text-xs" style={{ color: 'var(--rg-text-muted)' }}>
                  Block progress: <strong>{pagesInCurrentBlock} / 10</strong> pages until next
                  Mystery Box checkpoint
                </p>
              </div>

              {/* Focus Shield Telemetry */}
              <div
                className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t text-xs"
                style={{ borderColor: 'var(--rg-border)', color: 'var(--rg-text-muted)' }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Tab-Lock & Fullscreen Armed
                </span>
                <span>·</span>
                <span>
                  Press <kbd className="px-1.5 py-0.5 rounded border text-[11px] font-mono">Space</kbd> when
                  you turn the page
                </span>
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-col items-center">
              {/* Document metadata sub-header */}
              <div
                className="w-full max-w-[860px] flex flex-wrap items-center justify-between text-xs mb-3 px-2 gap-2"
                style={{ color: 'var(--rg-text-muted)' }}
              >
                <span className="truncate font-semibold">
                  {pdfMeta?.name ?? 'Document'} · Page {daily.currentPageInDoc} of{' '}
                  {pdfMeta?.totalPages ?? '?'}
                </span>
                <div className="flex items-center gap-2.5">
                  <span
                    className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                    style={{
                      borderColor: 'var(--rg-border)',
                      backgroundColor: 'var(--rg-surface-muted)',
                    }}
                  >
                    {isScanned ? 'Scanned page · 15s' : `${pageWordCount} words`}
                  </span>
                  {isViewingPrevious && (
                    <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] text-indigo-400 font-semibold">
                      Reviewing unlocked
                    </span>
                  )}
                </div>
              </div>

              {/* PDF Canvas Card */}
              <div
                key={daily.currentPageInDoc}
                className="animate-page-enter rounded-2xl border shadow-2xl overflow-hidden bg-white"
                style={{ borderColor: 'var(--rg-border)' }}
              >
                <canvas ref={canvasRef} className="block max-w-full h-auto" />
              </div>

              {!scrolledToBottom && !isViewingPrevious && (
                <div
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium animate-bounce rg-glass"
                  style={{ borderColor: 'var(--rg-border)', color: 'var(--rg-text-muted)' }}
                >
                  <ArrowDown className="w-3.5 h-3.5 text-indigo-400" />
                  Scroll to bottom to unlock Next
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Floating Glass Dock */}
      <footer
        className="border-t px-4 py-3 rg-glass"
        style={{ borderColor: 'var(--rg-border)' }}
      >
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goToPreviousPage}
            disabled={daily.currentPageInDoc <= 1}
            className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed hover:bg-black/5 dark:hover:bg-white/5"
            style={{
              borderColor: 'var(--rg-border)',
              backgroundColor: 'var(--rg-surface-muted)',
            }}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <div
            className="text-xs text-center hidden sm:block font-medium"
            style={{ color: 'var(--rg-text-muted)' }}
          >
            {isViewingPrevious ? (
              <span>Viewing unlocked page (no re-count)</span>
            ) : !dwellDone ? (
              <span className="font-mono">Dwell timer: {remainingSec}s remaining</span>
            ) : !scrolledToBottom ? (
              <span>Scroll to bottom to continue</span>
            ) : (
              <span className="text-emerald-500 font-semibold">
                Ready for next page (Space / →)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNext}
            aria-label={canGoNext ? 'Next page' : `Next page locked (${remainingSec}s)`}
            className="relative inline-flex items-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed rg-gradient-btn"
          >
            {!isViewingPrevious && !dwellDone && (
              <span className="relative inline-flex items-center justify-center w-7 h-7">
                <svg className="w-7 h-7 -rotate-90" viewBox="0 0 32 32">
                  <circle
                    cx="16"
                    cy="16"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.25)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="16"
                    cy="16"
                    r={radius}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-[10px] font-mono font-bold">{remainingSec}</span>
              </span>
            )}
            <span>Next Page</span>
            {canGoNext ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <Lock className="w-3.5 h-3.5 opacity-80" />
            )}
          </button>
        </div>
      </footer>

      {/* Paused Overlay */}
      {(isTabHidden || (!isPhysical && isIdle)) &&
        !checkpoint?.active &&
        !breakActive &&
        !rewardModal && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
            <div
              className="max-w-md w-full rounded-3xl border p-7 text-center shadow-2xl rg-glass"
              style={{ borderColor: 'var(--rg-border)' }}
            >
              <PauseCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
              <h2 className="text-xl font-extrabold mb-1">Reading Timer Paused</h2>
              <p className="text-sm mb-5" style={{ color: 'var(--rg-text-muted)' }}>
                {isTabHidden
                  ? 'You switched away from ReadGate. Keep this tab active to continue the dwell timer.'
                  : 'No mouse, scroll, or keyboard activity detected for 30+ seconds.'}
              </p>
              <button
                type="button"
                onClick={onResumeIdle}
                className="rounded-xl px-6 py-2.5 text-sm font-bold text-white transition cursor-pointer rg-gradient-btn"
              >
                Resume Reading
              </button>
            </div>
          </div>
        )}
    </div>
  );
};
