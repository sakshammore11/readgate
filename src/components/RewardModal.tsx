import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Gift, Coins, Award, Sparkles } from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import { BADGE_META } from '../lib/rewards';

const RARITY_STYLES = {
  common: 'border-slate-400/50 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  uncommon: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  rare: 'border-sky-500/50 bg-sky-500/10 text-sky-600 dark:text-sky-300',
  legendary: 'border-amber-500/70 bg-amber-500/15 text-amber-600 dark:text-amber-300',
};

export const RewardModal: React.FC = () => {
  const { rewardModal, closeRewardModal } = useReadGateStore();

  useEffect(() => {
    if (!rewardModal) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      confetti({
        particleCount: rewardModal.mysteryDrop.rarity === 'legendary' ? 130 : 75,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  }, [rewardModal]);

  if (!rewardModal) return null;

  const { coinBreakdown, mysteryDrop, newlyUnlockedBadges, checkpointPage, score, totalQuestions } =
    rewardModal;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
      <div
        className="w-full max-w-md rounded-3xl border p-6 sm:p-7 shadow-2xl text-center space-y-5 rg-glass relative overflow-hidden"
        style={{
          borderColor: 'var(--rg-border)',
          color: 'var(--rg-text)',
        }}
      >
        <div
          className="absolute top-0 inset-x-0 h-1"
          style={{ background: 'linear-gradient(90deg, #f59e0b, var(--rg-accent-2))' }}
        />
        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shadow-lg">
          <Gift className="w-8 h-8 text-amber-400" />
        </div>

        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Reward Unlocked!</h2>
          <p className="text-xs mt-1 font-medium" style={{ color: 'var(--rg-text-muted)' }}>
            Checkpoint {checkpointPage} passed · Score {score}/{totalQuestions}
          </p>
        </div>

        {/* Coin Breakdown */}
        <div
          className="rounded-xl border p-4 text-left space-y-1.5 text-sm"
          style={{
            borderColor: 'var(--rg-border)',
            backgroundColor: 'var(--rg-surface-muted)',
          }}
        >
          <div className="flex justify-between">
            <span>Checkpoint Base</span>
            <span className="font-semibold">+{coinBreakdown.base} coins</span>
          </div>
          {coinBreakdown.perfectBonus > 0 && (
            <div className="flex justify-between text-emerald-500">
              <span>Perfect 3/3 Bonus</span>
              <span className="font-semibold">+{coinBreakdown.perfectBonus} coins</span>
            </div>
          )}
          {coinBreakdown.speedBonus > 0 && (
            <div className="flex justify-between text-sky-500">
              <span>Expected-Time Bonus</span>
              <span className="font-semibold">+{coinBreakdown.speedBonus} coins</span>
            </div>
          )}
          {mysteryDrop.coinsAwarded > 0 && (
            <div className="flex justify-between text-amber-500">
              <span>Mystery Box Coins</span>
              <span className="font-semibold">+{mysteryDrop.coinsAwarded} coins</span>
            </div>
          )}
          <div
            className="border-t pt-2 mt-2 flex justify-between font-bold"
            style={{ borderColor: 'var(--rg-border)' }}
          >
            <span className="flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-500" /> Total Earned
            </span>
            <span>+{coinBreakdown.total + mysteryDrop.coinsAwarded} coins</span>
          </div>
        </div>

        {/* Mystery Box */}
        <div className={`rounded-xl border p-4 text-left ${RARITY_STYLES[mysteryDrop.rarity]}`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> {mysteryDrop.rarity} Mystery Drop
            </span>
          </div>
          <p className="font-bold text-sm">{mysteryDrop.title}</p>
          <p className="text-xs opacity-90 mt-1">{mysteryDrop.description}</p>
        </div>

        {/* New Badges */}
        {newlyUnlockedBadges.length > 0 && (
          <div className="space-y-1.5 text-left">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
              Badges Unlocked
            </p>
            <div className="flex flex-wrap gap-2">
              {newlyUnlockedBadges.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 border border-indigo-500/40 px-3 py-1 text-xs font-semibold text-indigo-500"
                >
                  <Award className="w-3.5 h-3.5" /> {BADGE_META[b].label}
                </span>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={closeRewardModal}
          className="w-full rounded-xl py-3 text-sm font-bold text-white transition cursor-pointer rg-gradient-btn"
        >
          Continue Reading
        </button>
      </div>
    </div>
  );
};
