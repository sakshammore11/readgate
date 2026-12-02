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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
      <div
        className="max-w-md w-full rounded-2xl border p-7 text-center shadow-2xl space-y-5"
        style={{
          backgroundColor: 'var(--rg-surface)',
          borderColor: 'var(--rg-border)',
          color: 'var(--rg-text)',
        }}
      >
        <div className="mx-auto w-14 h-14 rounded-2xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center">
          <Coffee className="w-7 h-7 text-sky-500" />
        </div>

        <div>
          <h2 className="text-xl font-bold">Guilt-Free Break</h2>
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
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium cursor-pointer"
            style={{
              borderColor: 'var(--rg-border)',
              backgroundColor: 'var(--rg-surface-muted)',
            }}
          >
            {lofiOn ? <VolumeX className="w-4 h-4" /> : <Music className="w-4 h-4 text-sky-500" />}
            {lofiOn ? 'Stop Lo-Fi' : 'Play Lo-Fi Audio'}
          </button>

          <button
            type="button"
            onClick={endBreak}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Resume Early
          </button>
        </div>
      </div>
    </div>
  );
};
