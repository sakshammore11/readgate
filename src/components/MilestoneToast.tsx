import React, { useEffect } from 'react';
import { CheckCircle2, Coins, Sparkles, X } from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';

export const MilestoneToast: React.FC = () => {
  const { toast, dismissToast } = useReadGateStore();

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => {
      dismissToast();
    }, 3200);
    return () => window.clearTimeout(id);
  }, [toast, dismissToast]);

  if (!toast) return null;

  const icon =
    toast.tone === 'emerald' ? (
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
    ) : toast.tone === 'amber' ? (
      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
    ) : (
      <CheckCircle2 className="w-4 h-4 text-violet-400 shrink-0" />
    );

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-5 z-50 animate-toast pointer-events-auto"
    >
      <div
        className="flex items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-2xl rg-glass min-w-[240px] max-w-xs"
        style={{ borderColor: 'var(--rg-border)' }}
      >
        {icon}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold truncate">{toast.title}</p>
          {toast.subtitle && (
            <p className="text-[11px] truncate" style={{ color: 'var(--rg-text-muted)' }}>
              {toast.subtitle}
            </p>
          )}
        </div>
        {typeof toast.coinDelta === 'number' && toast.coinDelta !== 0 && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-mono font-bold tabular-nums shrink-0 ${
              toast.coinDelta > 0
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'bg-zinc-500/15 text-zinc-300 border border-white/10'
            }`}
          >
            <Coins className="w-3 h-3" />
            {toast.coinDelta > 0 ? `+${toast.coinDelta}` : toast.coinDelta}
          </span>
        )}
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="p-0.5 opacity-50 hover:opacity-100 transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
