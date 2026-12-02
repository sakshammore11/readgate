import React, { useEffect } from 'react';
import { Coffee, Music, VolumeX } from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';

export const BreakOverlay: React.FC = () => {
  const {
    breakActive,
    breakRemainingSeconds,
    tickBreakSecond,
    endBreak,
    settings,
    updateSettings,
  } = useReadGateStore();

  useEffect(() => {
    if (!breakActive) return;
    const id = window.setInterval(() => {
      tickBreakSecond();
    }, 1000);
    return () => window.clearInterval(id);
  }, [breakActive, tickBreakSecond]);

  if (!breakActive) return null;

  const mins = Math.floor(breakRemainingSeconds / 60);
  const secs = String(breakRemainingSeconds % 60).padStart(2, '0');
  const lofiOn = settings.ambientSound === 'lofi' && !settings.muted;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div
        className="max-w-md w-full rounded-[16px] p-7 text-center shadow-2xl space-y-5 rg-card relative overflow-hidden"
        style={{ color: 'var(--rg-text)' }}
      >
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-sky-400/60 to-transparent" />
        <div className="mx-auto w-14 h-14 rounded-[14px] bg-sky-500/15 border border-sky-500/35 flex items-center justify-center">
          <Coffee className="w-7 h-7 text-sky-400" />
        </div>

        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Guilt-Free Break</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--rg-text-muted)' }}>
            Reader is paused. It will resume automatically when the timer ends.
          </p>
        </div>

        <div className="text-5xl font-mono font-bold tracking-tight tabular-nums">
          {mins}:{secs}
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              updateSettings({
                ambientSound: lofiOn ? 'none' : 'lofi',
                muted: false,
              })
            }
            className="inline-flex items-center gap-2 rounded-[10px] px-4 py-2 text-xs font-medium cursor-pointer rg-card-interactive rg-btn"
          >
            {lofiOn ? <VolumeX className="w-4 h-4" /> : <Music className="w-4 h-4 text-sky-400" />}
            {lofiOn ? 'Stop Lo-Fi' : 'Play Lo-Fi Audio'}
          </button>

          <button
            type="button"
            onClick={endBreak}
            className="rounded-[10px] px-4 py-2 text-xs font-semibold text-white cursor-pointer rg-gradient-btn rg-btn"
          >
            Resume Early
          </button>
        </div>
      </div>
    </div>
  );
};
