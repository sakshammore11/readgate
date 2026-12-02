import React from 'react';
import {
  Coins,
  Flame,
  Maximize2,
  Minimize2,
  PanelRightOpen,
  Palette,
  Volume2,
  VolumeX,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import { CHECKPOINT_INTERVAL, DAILY_GOAL_PAGES, getCheckpointBlock } from '../lib/progress';
import { getLevelFromXp } from '../lib/rewards';
import { isStreakAtRisk } from '../lib/streaks';

interface TopBarProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  avgSecondsPerPage: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  isFullscreen,
  onToggleFullscreen,
  avgSecondsPerPage,
}) => {
  const {
    daily,
    stats,
    settings,
    sidePanelOpen,
    setSidePanelOpen,
    toggleMute,
    cycleTheme,
  } = useReadGateStore();

  const pagesRead = daily.pagesReadToday;
  const pagesLeft = Math.max(0, DAILY_GOAL_PAGES - pagesRead);
  const block = getCheckpointBlock(pagesRead);
  const levelInfo = getLevelFromXp(stats.xp);
  const risk = isStreakAtRisk({
    completedToday: daily.completedToday,
    dailyDeadline: settings.dailyDeadline,
  });

  const estMinutesLeft = Math.max(1, Math.round((pagesLeft * avgSecondsPerPage) / 60));
  const totalBlocks = DAILY_GOAL_PAGES / CHECKPOINT_INTERVAL; // 20 blocks
  const soundPlaying = settings.ambientSound !== 'none' && !settings.muted;

  return (
    <header
      className="sticky top-0 z-30 border-b px-3 sm:px-6 py-2.5 rg-glass"
      style={{ borderColor: 'var(--rg-border)' }}
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand + 20-Block Checkpoint Progress Rail */}
        <div className="flex items-center gap-3.5 min-w-[230px] flex-1">
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-md"
              style={{
                background: 'linear-gradient(135deg, var(--rg-accent), var(--rg-accent-2))',
              }}
            >
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-extrabold tracking-tight text-sm">ReadGate</span>
          </div>

          <div className="flex flex-col flex-1 max-w-md">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-2">
                <span className="font-bold tabular-nums">
                  {pagesRead}
                  <span className="opacity-50 font-medium"> / {DAILY_GOAL_PAGES}</span>
                </span>
                <span
                  className="hidden md:inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold border"
                  style={{
                    backgroundColor: 'var(--rg-surface-muted)',
                    borderColor: 'var(--rg-border)',
                  }}
                >
                  {block.label}
                </span>
              </div>
              <span className="text-[11px] font-medium" style={{ color: 'var(--rg-text-muted)' }}>
                {pagesLeft > 0 ? `${pagesLeft} left · ~${estMinutesLeft}m` : 'Goal Complete'}
              </span>
            </div>

            {/* 20-segment interactive checkpoint rail */}
            <div
              className="grid grid-cols-20 gap-0.5 h-2 w-full"
              role="progressbar"
              aria-valuenow={pagesRead}
              aria-valuemin={0}
              aria-valuemax={DAILY_GOAL_PAGES}
              aria-label="Daily 200-page checkpoint progress"
            >
              {Array.from({ length: totalBlocks }).map((_, idx) => {
                const blockStart = idx * CHECKPOINT_INTERVAL;
                const blockEnd = (idx + 1) * CHECKPOINT_INTERVAL;
                const filled = Math.max(
                  0,
                  Math.min(1, (pagesRead - blockStart) / CHECKPOINT_INTERVAL)
                );
                const isCurrent = pagesRead >= blockStart && pagesRead < blockEnd;
                return (
                  <div
                    key={idx}
                    title={`Pages ${blockStart + 1}-${blockEnd}`}
                    className={`h-full rounded-[3px] overflow-hidden transition-all ${
                      isCurrent ? 'ring-1 ring-indigo-400/60' : ''
                    }`}
                    style={{ backgroundColor: 'var(--rg-surface-muted)' }}
                  >
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${filled * 100}%`,
                        background:
                          'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))',
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Telemetry Pills & Controls */}
        <div className="flex items-center gap-2">
          {/* Coins */}
          <div
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border shadow-xs"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
            title="ReadGate Coins"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="tabular-nums">{stats.coins}</span>
          </div>

          {/* XP Level */}
          <div
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
            title={`${stats.xp} XP`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-65">
              Lv.{levelInfo.levelNumber}
            </span>
            <span>{levelInfo.level}</span>
          </div>

          {/* Streak */}
          <div
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold border ${
              risk.atRisk
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-500'
                : ''
            }`}
            style={
              risk.atRisk
                ? undefined
                : {
                    backgroundColor: 'var(--rg-surface-muted)',
                    borderColor: 'var(--rg-border)',
                  }
            }
            title={
              risk.atRisk
                ? `Streak at risk! Deadline ${settings.dailyDeadline}`
                : `Daily streak (Goal: ${settings.streakGoal} days)`
            }
          >
            {risk.atRisk ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <Flame className="w-3.5 h-3.5 text-orange-500" />
            )}
            <span className="tabular-nums">{stats.streak}d</span>
            {risk.atRisk && <span className="hidden lg:inline ml-0.5">At Risk</span>}
          </div>

          {/* Action Icon Cluster */}
          <div
            className="flex items-center gap-0.5 rounded-full border p-0.5 ml-1"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
          >
            <button
              type="button"
              onClick={cycleTheme}
              aria-label="Cycle reading theme (T)"
              title={`Theme: ${settings.theme} (T)`}
              className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={settings.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              title={settings.muted ? 'Unmute (M)' : 'Mute (M)'}
              className="relative p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition cursor-pointer flex items-center gap-1"
            >
              {settings.muted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
              {soundPlaying && (
                <span className="flex items-end gap-[2px] h-2.5 pr-0.5" aria-hidden="true">
                  <span className="w-[2px] h-full bg-indigo-400 rounded-full origin-bottom animate-eq-1" />
                  <span className="w-[2px] h-full bg-indigo-400 rounded-full origin-bottom animate-eq-2" />
                  <span className="w-[2px] h-full bg-indigo-400 rounded-full origin-bottom animate-eq-3" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)'}
              title="Fullscreen (F)"
              className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidePanelOpen(!sidePanelOpen)}
              aria-label="Toggle side panel"
              title="ReadGate Hub: Shop, Stats & Style"
              className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition cursor-pointer"
            >
              <PanelRightOpen className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
