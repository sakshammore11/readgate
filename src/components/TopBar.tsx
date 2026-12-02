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
  ChevronLeft,
} from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import { DAILY_GOAL_PAGES, getCheckpointBlock } from '../lib/progress';
import { getLevelFromXp } from '../lib/rewards';
import { isStreakAtRisk } from '../lib/streaks';

interface TopBarProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  avgSecondsPerPage: number;
  zenFade?: boolean;
}

interface TooltipButtonProps {
  label: string;
  shortcut: string;
  onClick: () => void;
  children: React.ReactNode;
}

const HudIconButton: React.FC<TooltipButtonProps> = ({ label, shortcut, onClick, children }) => (
  <div className="relative group/tip">
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} (${shortcut})`}
      className="w-8 h-8 rounded-[10px] inline-flex items-center justify-center hover:bg-white/[0.08] transition cursor-pointer rg-btn"
    >
      {children}
    </button>
    <div
      role="tooltip"
      className="pointer-events-none absolute right-0 top-full mt-2 z-50 hidden group-hover/tip:flex items-center gap-1.5 whitespace-nowrap rounded-[8px] border px-2.5 py-1 text-[11px] font-medium shadow-xl"
      style={{
        backgroundColor: 'var(--rg-surface-elevated)',
        borderColor: 'var(--rg-border)',
        color: 'var(--rg-text)',
      }}
    >
      <span>{label}</span>
      <kbd
        className="rounded px-1 py-0.5 text-[10px] font-mono border"
        style={{
          borderColor: 'var(--rg-border)',
          backgroundColor: 'var(--rg-surface-muted)',
        }}
      >
        {shortcut}
      </kbd>
    </div>
  </div>
);

export const TopBar: React.FC<TopBarProps> = ({
  isFullscreen,
  onToggleFullscreen,
  avgSecondsPerPage,
  zenFade = false,
}) => {
  const {
    daily,
    stats,
    settings,
    sidePanelOpen,
    setSidePanelOpen,
    toggleMute,
    cycleTheme,
    reopenLaunchpad,
  } = useReadGateStore();

  const pagesRead = daily.pagesReadToday;
  const pagesLeft = Math.max(0, DAILY_GOAL_PAGES - pagesRead);
  const progressPct = Math.min(100, (pagesRead / DAILY_GOAL_PAGES) * 100);
  const block = getCheckpointBlock(pagesRead);
  const levelInfo = getLevelFromXp(stats.xp);
  const risk = isStreakAtRisk({
    completedToday: daily.completedToday,
    dailyDeadline: settings.dailyDeadline,
  });

  const estMinutesLeft = Math.max(1, Math.round((pagesLeft * avgSecondsPerPage) / 60));
  const soundPlaying = settings.ambientSound !== 'none' && !settings.muted;

  return (
    <header
      className={`sticky top-0 z-30 border-b px-3 sm:px-6 h-13 flex items-center rg-glass transition-opacity duration-300 ${
        zenFade && !sidePanelOpen && !daily.completedToday
          ? 'opacity-35 hover:opacity-100 focus-within:opacity-100'
          : 'opacity-100'
      }`}
      style={{ borderColor: 'var(--rg-border)' }}
    >
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-3">
        {/* Left: ReadGate wordmark (hover chevron to return to Launchpad) + Single Sleek Progress Capsule */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={reopenLaunchpad}
            title="Return to Launchpad"
            className="group/logo relative flex items-center gap-2 h-8 px-2 rounded-[10px] hover:bg-white/[0.06] transition cursor-pointer shrink-0 rg-btn"
          >
            <ChevronLeft className="w-3.5 h-3.5 opacity-0 -ml-1 group-hover/logo:opacity-75 group-hover/logo:ml-0 transition-all duration-150" />
            <div
              className="w-6 h-6 rounded-[7px] flex items-center justify-center text-white shadow-xs"
              style={{
                background: 'linear-gradient(135deg, var(--rg-accent), var(--rg-accent-2))',
              }}
            >
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <span className="hidden sm:inline font-display font-bold tracking-tight text-sm">
              ReadGate
            </span>
          </button>

          {/* Single low-contrast progress capsule */}
          <div
            className="h-8 inline-flex items-center gap-2.5 rounded-full border px-3 text-xs min-w-0"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
            role="progressbar"
            aria-valuenow={pagesRead}
            aria-valuemin={0}
            aria-valuemax={DAILY_GOAL_PAGES}
            aria-label="Daily reading progress"
          >
            <span className="font-mono font-semibold tabular-nums shrink-0">
              {pagesRead}
              <span className="opacity-45">/{DAILY_GOAL_PAGES}</span>
            </span>

            <div
              className="hidden xs:block w-16 sm:w-24 h-1.5 rounded-full overflow-hidden shrink-0"
              style={{ backgroundColor: 'var(--rg-border)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))',
                }}
              />
            </div>

            <span
              className="hidden md:inline font-medium truncate"
              style={{ color: 'var(--rg-text-muted)' }}
            >
              {block.label}
            </span>

            <span
              className="hidden lg:inline font-mono text-[11px] tabular-nums shrink-0"
              style={{ color: 'var(--rg-text-muted)' }}
            >
              · {pagesLeft > 0 ? `${pagesLeft} left · ~${estMinutesLeft}m` : 'Done'}
            </span>
          </div>
        </div>

        {/* Right: Unified 32px Status Pills & Icon Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Coins */}
          <div
            className="h-8 inline-flex items-center gap-1.5 rounded-full border px-3 text-xs font-mono font-semibold tabular-nums"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
            title="ReadGate Coins"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{stats.coins}</span>
          </div>

          {/* XP Level with micro progress bar */}
          <div
            className="hidden sm:inline-flex flex-col justify-center h-8 rounded-full border px-3 min-w-[106px]"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
            title={`${stats.xp} XP`}
          >
            <div className="flex items-center justify-between gap-1.5 text-[11px] leading-none">
              <span className="font-mono font-bold uppercase opacity-60">
                Lv.{levelInfo.levelNumber}
              </span>
              <span className="font-semibold">{levelInfo.level}</span>
            </div>
            <div
              className="w-full h-[2px] rounded-full overflow-hidden mt-1"
              style={{ backgroundColor: 'var(--rg-border)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${levelInfo.progressPercent}%`,
                  background: 'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))',
                }}
              />
            </div>
          </div>

          {/* Streak */}
          <div
            className={`h-8 inline-flex items-center gap-1.5 rounded-full border px-2.5 text-xs font-mono font-semibold tabular-nums ${
              risk.atRisk ? 'border-amber-500/45 bg-amber-500/15 text-amber-400' : ''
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
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Flame className="w-3.5 h-3.5 text-orange-400" />
            )}
            <span>{stats.streak}d</span>
          </div>

          {/* Icon Controls (32x32px hit targets + keyboard shortcut tooltips) */}
          <div
            className="h-8 inline-flex items-center gap-0.5 rounded-full border px-0.5"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
          >
            <HudIconButton label="Cycle Theme" shortcut="T" onClick={cycleTheme}>
              <Palette className="w-3.5 h-3.5" />
            </HudIconButton>

            <HudIconButton
              label={settings.muted ? 'Unmute Audio' : 'Ambient Sound'}
              shortcut="M"
              onClick={toggleMute}
            >
              {settings.muted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" />
                  {soundPlaying && (
                    <span className="flex items-end gap-[1.5px] h-2.5" aria-hidden="true">
                      <span className="w-[1.5px] h-full bg-violet-400 rounded-full origin-bottom animate-eq-1" />
                      <span className="w-[1.5px] h-full bg-violet-400 rounded-full origin-bottom animate-eq-2" />
                      <span className="w-[1.5px] h-full bg-violet-400 rounded-full origin-bottom animate-eq-3" />
                    </span>
                  )}
                </span>
              )}
            </HudIconButton>

            <HudIconButton
              label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              shortcut="F"
              onClick={onToggleFullscreen}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </HudIconButton>

            <HudIconButton
              label="Toggle Hub"
              shortcut="H"
              onClick={() => setSidePanelOpen(!sidePanelOpen)}
            >
              <PanelRightOpen className="w-3.5 h-3.5" />
            </HudIconButton>
          </div>
        </div>
      </div>
    </header>
  );
};
