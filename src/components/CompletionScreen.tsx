import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Clock, Coins, CheckCircle2, Award, PanelRightOpen } from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import { BADGE_META } from '../lib/rewards';

export const CompletionScreen: React.FC = () => {
  const { daily, stats, settings, setSidePanelOpen } = useReadGateStore();

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      confetti({ particleCount: 140, spread: 90, origin: { y: 0.55 } });
    }
  }, []);

  const mins = Math.max(1, Math.round(daily.totalReadingSecondsToday / 60));
  const avgSpeed =
    daily.totalReadingSecondsToday > 60
      ? Math.round((daily.pagesReadToday / daily.totalReadingSecondsToday) * 3600)
      : 0;
  const accuracy =
    daily.quizzesAttemptedToday > 0
      ? Math.round((daily.quizzesPassedToday / daily.quizzesAttemptedToday) * 100)
      : 100;

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
      <div
        className="w-full max-w-xl rounded-3xl border p-6 sm:p-9 shadow-2xl text-center space-y-6 rg-glass relative overflow-hidden"
        style={{
          borderColor: 'var(--rg-border)',
        }}
      >
        <div
          className="absolute top-0 inset-x-0 h-1.5"
          style={{ background: 'linear-gradient(90deg, #10b981, var(--rg-accent), #f59e0b)' }}
        />
        <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
          <Trophy className="w-9 h-9 text-emerald-500" />
        </div>

        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" /> 200 / 200 Pages Complete
          </span>
          <h1 className="text-3xl font-bold tracking-tight">Gate Unlocked!</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--rg-text-muted)' }}>
            You crushed today’s 200-page goal. Come back tomorrow to keep your {stats.streak}-day
            streak alive.
          </p>
        </div>

        {/* Grand Reward Reveal */}
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Grand Reward Unlocked
          </p>
          <p className="text-lg font-bold mt-1">{settings.grandRewardTitle}</p>
        </div>

        {/* Daily Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
          >
            <p className="text-[11px] opacity-70 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Time
            </p>
            <p className="text-base font-bold">{mins} min</p>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
          >
            <p className="text-[11px] opacity-70">Avg Speed</p>
            <p className="text-base font-bold">{avgSpeed || '—'} p/hr</p>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
          >
            <p className="text-[11px] opacity-70">Quiz Accuracy</p>
            <p className="text-base font-bold">{accuracy}%</p>
          </div>
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
          >
            <p className="text-[11px] opacity-70 flex items-center gap-1">
              <Coins className="w-3 h-3 text-amber-500" /> Earned
            </p>
            <p className="text-base font-bold">+{daily.coinsEarnedToday}</p>
          </div>
        </div>

        {stats.badges.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2">
            {stats.badges.map((b) => (
              <span
                key={b}
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium"
                style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
              >
                <Award className="w-3.5 h-3.5 text-indigo-500" /> {BADGE_META[b].label}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setSidePanelOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            <PanelRightOpen className="w-4 h-4" /> Open Reward Shop ({stats.coins} coins)
          </button>
        </div>
      </div>
    </div>
  );
};
