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
  Gift,
  Bookmark,
  Check,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import {
  extractPageInfo,
  renderPdfPageToCanvas,
  type StructuredBlock,
} from '../lib/pdfService';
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
  const [scrollProgress, setScrollProgress] = useState(0);
  const [pageWordCount, setPageWordCount] = useState<number>(0);
  const [isScanned, setIsScanned] = useState(false);
  const [blocks, setBlocks] = useState<StructuredBlock[]>([]);
  const [viewMode, setViewMode] = useState<'editorial' | 'canvas'>('editorial');
  const [rendering, setRendering] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);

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
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    if (maxScroll <= 12) {
      setScrollProgress(100);
      setScrolledToBottom(true);
      return;
    }
    const pct = Math.min(100, Math.round((el.scrollTop / maxScroll) * 100));
    setScrollProgress(pct);
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
      setScrolledToBottom(true);
    }
  }, []);

  // Track physical Space key press for tactile 3D keycap feedback
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (isPhysical) {
      setRendering(false);
      setScrolledToBottom(true);
      setScrollProgress(100);
      setIsScanned(false);
      setPageWordCount(0);
      setBlocks([]);
      setTimer(createDwellTimer(settings.physicalSecondsPerPage));
      return;
    }
    if (!pdfDoc) return;

    const loadPage = async () => {
      setRendering(true);
      setScrolledToBottom(false);
      setScrollProgress(0);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }

      try {
        const info = await extractPageInfo(pdfDoc, daily.currentPageInDoc);
        if (cancelled) return;
        setPageWordCount(info.wordCount);
        setIsScanned(info.isScannedOrImageOnly);
        setBlocks(info.blocks);

        const reqSec = calculateDwellSeconds(info.wordCount, info.isScannedOrImageOnly);
        setTimer(createDwellTimer(reqSec));

        const shouldRenderCanvas = info.isScannedOrImageOnly || viewMode === 'canvas';
        if (shouldRenderCanvas && canvasRef.current && scrollContainerRef.current) {
          const width = scrollContainerRef.current.clientWidth - 48;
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
  }, [
    isPhysical,
    settings.physicalSecondsPerPage,
    pdfDoc,
    daily.currentPageInDoc,
    viewMode,
    checkScrollBottom,
  ]);

  // Also render canvas if user switches to canvas view on the current page
  useEffect(() => {
    if (isPhysical || !pdfDoc || (viewMode !== 'canvas' && !isScanned)) return;
    if (canvasRef.current && scrollContainerRef.current) {
      const width = scrollContainerRef.current.clientWidth - 48;
      renderPdfPageToCanvas(pdfDoc, daily.currentPageInDoc, canvasRef.current, width).then(() =>
        requestAnimationFrame(() => checkScrollBottom())
      );
    }
  }, [viewMode, isScanned, isPhysical, pdfDoc, daily.currentPageInDoc, checkScrollBottom]);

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

  const readingFontClass =
    settings.font === 'mono'
      ? 'font-mono'
      : settings.font === 'sans'
      ? 'font-sans'
      : 'font-serif';

  const progressRatio = timer.requiredSeconds > 0 ? timer.elapsedSeconds / timer.requiredSeconds : 1;
  const progressPct = Math.min(100, Math.round(progressRatio * 100));

  // Physical Book Hero SVG Ring
  const dialRadius = 88;
  const dialCirc = 2 * Math.PI * dialRadius;
  const dialOffset = dialCirc * (1 - Math.min(1, progressRatio));
  const pagesInCurrentBlock = daily.pagesReadToday % CHECKPOINT_INTERVAL;

  const showCanvas = isScanned || viewMode === 'canvas' || blocks.length === 0;

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      {/* Violation / Info Banner */}
      {warningBanner && (
        <div
          role="alert"
          className="mx-auto mt-3 max-w-3xl w-[calc(100%-1.5rem)] rounded-[12px] border border-amber-500/35 bg-amber-500/10 backdrop-blur-md px-4 py-2.5 text-xs sm:text-sm text-amber-300 flex items-center justify-between gap-3 shadow-lg"
        >
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{warningBanner}</span>
          </div>
          <button
            type="button"
            onClick={dismissWarning}
            aria-label="Dismiss warning"
            className="p-1 rounded-md hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Viewport */}
      <div
        ref={scrollContainerRef}
        onScroll={checkScrollBottom}
        className="flex-1 overflow-y-auto px-3 sm:px-8 py-6 sm:py-8 flex flex-col"
      >
        <div className="max-w-4xl w-full mx-auto flex-1 flex flex-col items-center justify-center">
          {isPhysical ? (
            /* PHYSICAL BOOK COMPANION INSTRUMENT */
            <div className="relative w-full max-w-lg my-auto">
              {/* Soft breathing ambient glow behind card while timer runs */}
              <div
                className={`pointer-events-none absolute -inset-6 rounded-[32px] blur-3xl ${
                  !externalPauseReason && !dwellDone ? 'animate-breathe' : 'opacity-15'
                }`}
                style={{
                  background:
                    'radial-gradient(circle, rgba(99,102,241,0.45), rgba(168,85,247,0.25), transparent 70%)',
                }}
              />

              <div
                key={daily.currentPageInDoc}
                className="animate-page-enter relative w-full rounded-[16px] rg-card p-7 sm:p-10 text-center space-y-7 overflow-hidden"
              >
                {/* Delicate 1px hairline gradient top border */}
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500/60 to-transparent" />

                {/* Header */}
                <div className="space-y-2">
                  <div
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]"
                    style={{
                      borderColor: 'var(--rg-border)',
                      backgroundColor: 'var(--rg-surface-muted)',
                      color: 'var(--rg-text-muted)',
                    }}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-violet-400" />
                    Physical Book Companion
                  </div>
                  <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight">
                    {settings.physicalBookTitle}
                  </h1>
                </div>

                {/* Circular SVG Progress Ring */}
                <div className="relative mx-auto w-56 h-56 flex items-center justify-center">
                  <svg className="w-56 h-56 -rotate-90 overflow-visible" viewBox="0 0 210 210">
                    <defs>
                      <linearGradient id="rgFocusArc" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={canGoNext ? '#10B981' : '#8B5CF6'} />
                        <stop offset="100%" stopColor={canGoNext ? '#34D399' : '#6366F1'} />
                      </linearGradient>
                      <filter id="rgArcGlow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="3.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    <circle
                      cx="105"
                      cy="105"
                      r={dialRadius}
                      fill="none"
                      stroke="var(--rg-border)"
                      strokeWidth="7"
                    />

                    <circle
                      cx="105"
                      cy="105"
                      r={dialRadius}
                      fill="none"
                      stroke="url(#rgFocusArc)"
                      strokeWidth="7"
                      strokeDasharray={dialCirc}
                      strokeDashoffset={dialOffset}
                      strokeLinecap="round"
                      filter="url(#rgArcGlow)"
                      className="transition-all duration-500 ease-out"
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      className="text-[11px] font-bold uppercase tracking-[0.14em]"
                      style={{ color: 'var(--rg-text-muted)' }}
                    >
                      Page
                    </span>
                    <span className="text-[56px] leading-none font-display font-bold tabular-nums my-1.5">
                      {daily.currentPageInDoc}
                    </span>
                    {canGoNext ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-emerald-400">
                        <Check className="w-3 h-3" /> Ready to flip
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
                        style={{
                          borderColor: 'var(--rg-border)',
                          backgroundColor: 'var(--rg-surface-muted)',
                          color: 'var(--rg-text-muted)',
                        }}
                      >
                        {remainingSec}s focus
                      </span>
                    )}
                  </div>
                </div>

                {/* 10-Page Block Mini-Pills + Mystery Box Anchor on #10 */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-center gap-1.5">
                    {Array.from({ length: CHECKPOINT_INTERVAL }).map((_, i) => {
                      const done = i < pagesInCurrentBlock;
                      const current = i === pagesInCurrentBlock;
                      const isRewardSlot = i === CHECKPOINT_INTERVAL - 1;
                      if (isRewardSlot) {
                        return (
                          <span
                            key={i}
                            title="10-page Mystery Box checkpoint"
                            className={`inline-flex items-center justify-center w-6 h-5 rounded-full border transition-all ${
                              done
                                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                                : current
                                ? 'bg-violet-500/20 border-violet-400/60 text-violet-300 animate-pulse'
                                : 'border-white/10 text-zinc-500'
                            }`}
                          >
                            <Gift className="w-3 h-3" />
                          </span>
                        );
                      }
                      return (
                        <span
                          key={i}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            done
                              ? 'w-4 bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.7)]'
                              : current
                              ? 'w-7 bg-indigo-400 animate-pulse'
                              : 'w-3 bg-white/10'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <p className="text-xs font-mono tabular-nums" style={{ color: 'var(--rg-text-muted)' }}>
                    Block <strong className="text-white">{pagesInCurrentBlock}/10</strong> toward next
                    Mystery Box
                  </p>
                </div>

                {/* Focus Shield + Tactile 3D Space Keycap */}
                <div
                  className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t text-xs"
                  style={{ borderColor: 'var(--rg-border)', color: 'var(--rg-text-muted)' }}
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                    </span>
                    Tab-Lock & Fullscreen Armed
                  </span>
                  <span className="opacity-30">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    Press
                    <kbd
                      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-[6px] border font-mono text-[11px] font-semibold transition-all select-none ${
                        spacePressed
                          ? 'translate-y-[1px] border-b bg-violet-500/20 border-violet-400/50 text-white'
                          : 'border-b-2 bg-white/[0.06] border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                      }`}
                    >
                      Space
                    </kbd>
                    to turn page
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* PDF READING SHEET ERGONOMICS */
            <div className="w-full max-w-[780px] flex flex-col items-center">
              {/* Aligned Page Metadata Header */}
              <div
                className="w-full flex flex-wrap items-center justify-between text-xs mb-3 px-1 gap-2"
                style={{ color: 'var(--rg-text-muted)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold truncate" style={{ color: 'var(--rg-text)' }}>
                    {pdfMeta?.name ?? 'Document'}
                  </span>
                  <span className="opacity-40">·</span>
                  <span className="font-mono tabular-nums shrink-0">
                    Page {daily.currentPageInDoc} of {pdfMeta?.totalPages ?? '?'}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="rounded-full border px-2.5 py-0.5 text-[11px] font-mono tabular-nums"
                    style={{
                      borderColor: 'var(--rg-border)',
                      backgroundColor: 'var(--rg-surface-muted)',
                    }}
                  >
                    {isScanned ? 'Scanned · 15s' : `${pageWordCount} words`}
                  </span>

                  {!isScanned && blocks.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setViewMode((m) => (m === 'editorial' ? 'canvas' : 'editorial'))
                      }
                      className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium hover:border-white/20 transition cursor-pointer inline-flex items-center gap-1"
                      style={{
                        borderColor: 'var(--rg-border)',
                        backgroundColor: 'var(--rg-surface-muted)',
                      }}
                      title="Switch between Editorial Reader and Raw PDF Page"
                    >
                      <FileText className="w-3 h-3" />
                      {viewMode === 'editorial' ? 'Original PDF' : 'Editorial View'}
                    </button>
                  )}

                  {isViewingPrevious && (
                    <span className="rounded-full bg-violet-500/15 border border-violet-500/30 px-2.5 py-0.5 text-[11px] text-violet-300 font-medium">
                      Unlocked
                    </span>
                  )}
                </div>
              </div>

              {/* Paper Sheet with Top Scroll-Progress Hairline */}
              <article
                key={daily.currentPageInDoc}
                className="animate-page-enter relative w-full rounded-[16px] rg-paper-sheet overflow-hidden"
              >
                {/* Top scroll-progress hairline */}
                <div
                  className="sticky top-0 z-10 h-[2px] w-full"
                  style={{ backgroundColor: 'var(--rg-paper-border)' }}
                >
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${scrollProgress}%`,
                      background: 'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))',
                    }}
                  />
                </div>

                {showCanvas ? (
                  <div className="p-4 sm:p-8 flex justify-center">
                    <canvas ref={canvasRef} className="block max-w-full h-auto rounded-lg" />
                  </div>
                ) : (
                  <div
                    className={`px-6 sm:px-16 py-8 sm:py-14 ${readingFontClass}`}
                  >
                    <div className="max-w-[62ch] mx-auto space-y-[1.25em] text-[18px] sm:text-[18.5px] leading-[1.75]">
                      {blocks.map((block, idx) => {
                        if (block.type === 'eyebrow') {
                          return (
                            <p
                              key={idx}
                              className="font-sans text-[11px] font-semibold uppercase tracking-[0.08em] pb-2 border-b"
                              style={{
                                color: 'var(--rg-paper-muted)',
                                borderColor: 'var(--rg-paper-border)',
                              }}
                            >
                              {block.text}
                            </p>
                          );
                        }
                        if (block.type === 'heading') {
                          return (
                            <h2
                              key={idx}
                              className="font-display text-2xl sm:text-[28px] font-bold leading-[1.25] tracking-tight pt-1"
                            >
                              {block.text}
                            </h2>
                          );
                        }
                        if (block.type === 'callout') {
                          return (
                            <aside
                              key={idx}
                              className="font-sans rounded-r-[12px] border-l-2 border-violet-500 p-4 sm:p-5 space-y-1.5 text-sm leading-[1.6]"
                              style={{ backgroundColor: 'var(--rg-paper-callout)' }}
                            >
                              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-violet-500">
                                <Bookmark className="w-3.5 h-3.5" />
                                <span>{block.title ?? 'Checkpoint Reflection Note'}</span>
                              </div>
                              <p style={{ color: 'var(--rg-paper-ink)' }}>{block.text}</p>
                            </aside>
                          );
                        }
                        return <p key={idx}>{block.text}</p>;
                      })}
                    </div>
                  </div>
                )}
              </article>

              {!scrolledToBottom && !isViewingPrevious && (
                <div
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium animate-bounce rg-glass"
                  style={{ borderColor: 'var(--rg-border)', color: 'var(--rg-text-muted)' }}
                >
                  <ArrowDown className="w-3.5 h-3.5 text-violet-400" />
                  Scroll to bottom to unlock Next
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Floating Glass Dock */}
      <footer className="px-3 sm:px-6 pb-3 pt-1">
        <div
          className="max-w-[780px] mx-auto rounded-[16px] border px-3 sm:px-4 py-2.5 flex items-center justify-between gap-4 backdrop-blur-md rg-glass"
          style={{ borderColor: 'var(--rg-border)' }}
        >
          <button
            type="button"
            onClick={goToPreviousPage}
            disabled={daily.currentPageInDoc <= 1}
            className="h-9 inline-flex items-center gap-1.5 rounded-[10px] border px-3.5 text-xs sm:text-sm font-semibold disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed hover:bg-white/[0.06] rg-btn"
            style={{
              borderColor: 'var(--rg-border)',
              backgroundColor: 'var(--rg-surface-muted)',
            }}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          {/* Center live horizontal dwell-timer progress bar */}
          <div className="hidden sm:flex flex-col items-center gap-1 flex-1 max-w-xs">
            <div className="w-full flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span style={{ color: 'var(--rg-text-muted)' }}>
                {isViewingPrevious
                  ? 'Reviewing unlocked page'
                  : !dwellDone
                  ? 'Dwell lock active'
                  : !scrolledToBottom
                  ? 'Scroll to bottom'
                  : 'Page unlocked'}
              </span>
              {!isViewingPrevious && (
                <span className={dwellDone ? 'text-emerald-400 font-semibold' : 'text-violet-400'}>
                  {dwellDone ? 'Ready' : `${remainingSec}s`}
                </span>
              )}
            </div>
            <div
              className="w-full h-1.5 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--rg-surface-muted)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: isViewingPrevious ? '100%' : `${progressPct}%`,
                  background: dwellDone
                    ? 'linear-gradient(90deg, #10B981, #34D399)'
                    : 'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))',
                }}
              />
            </div>
          </div>

          {/* Next Page CTA with internal linear fill + lock->check transition */}
          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNext}
            aria-label={canGoNext ? 'Next page' : `Next page locked (${remainingSec}s)`}
            className={`relative overflow-hidden h-9 inline-flex items-center gap-2 rounded-[10px] px-4 sm:px-5 text-xs sm:text-sm font-bold text-white cursor-pointer disabled:cursor-not-allowed rg-btn ${
              canGoNext
                ? 'rg-gradient-btn'
                : 'border bg-white/[0.04] text-zinc-300'
            }`}
            style={canGoNext ? undefined : { borderColor: 'var(--rg-border)' }}
          >
            {/* Internal countdown linear fill when locked */}
            {!isViewingPrevious && !dwellDone && (
              <span
                className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-indigo-500/35 to-violet-500/35 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
                aria-hidden="true"
              />
            )}
            <span className="relative flex items-center gap-2">
              {!isViewingPrevious && !dwellDone && (
                <span className="font-mono text-xs tabular-nums text-violet-300">
                  {remainingSec}s
                </span>
              )}
              <span>Next Page</span>
              {canGoNext ? (
                <span className="inline-flex items-center gap-0.5 text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                  <ChevronRight className="w-4 h-4 text-white" />
                </span>
              ) : (
                <Lock className="w-3.5 h-3.5 opacity-70" />
              )}
            </span>
          </button>
        </div>
      </footer>

      {/* Paused Overlay */}
      {(isTabHidden || (!isPhysical && isIdle)) &&
        !checkpoint?.active &&
        !breakActive &&
        !rewardModal && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
            <div
              className="max-w-md w-full rounded-[16px] p-7 text-center shadow-2xl rg-card"
            >
              <PauseCircle className="w-12 h-12 text-amber-400 mx-auto mb-3" />
              <h2 className="font-display text-xl font-bold mb-1.5">Reading Timer Paused</h2>
              <p className="text-sm mb-6 leading-relaxed" style={{ color: 'var(--rg-text-muted)' }}>
                {isTabHidden
                  ? 'You switched away from ReadGate. Keep this tab active to continue the dwell timer.'
                  : 'No mouse, scroll, or keyboard activity detected for 30+ seconds.'}
              </p>
              <button
                type="button"
                onClick={onResumeIdle}
                className="rounded-[10px] px-6 py-2.5 text-sm font-bold text-white cursor-pointer rg-gradient-btn rg-btn"
              >
                Resume Reading
              </button>
            </div>
          </div>
        )}
    </div>
  );
};
