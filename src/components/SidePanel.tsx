import React, { useState } from 'react';
import {
  X,
  Lock,
  Unlock,
  Trophy,
  ShoppingBag,
  Plus,
  Pencil,
  Trash2,
  Coffee,
  Award,
  BarChart3,
  Sliders,
  Upload,
  Check,
  Coins,
} from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import { BADGE_META, getLevelFromXp } from '../lib/rewards';
import { DAILY_GOAL_PAGES } from '../lib/progress';
import type { AmbientSoundId, BadgeId, FontId, ThemeId } from '../types';

export const SidePanel: React.FC = () => {
  const {
    sidePanelOpen,
    setSidePanelOpen,
    daily,
    stats,
    settings,
    updateSettings,
    addCustomReward,
    updateCustomReward,
    deleteCustomReward,
    redeemCustomReward,
    startBreak,
    uploadPdf,
    usePhysicalBook,
    reopenLaunchpad,
  } = useReadGateStore();

  const [tab, setTab] = useState<'shop' | 'stats' | 'style'>('shop');
  const [newTitle, setNewTitle] = useState('');
  const [newCost, setNewCost] = useState(20);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCost, setEditCost] = useState(20);

  const levelInfo = getLevelFromXp(stats.xp);
  const quizAccuracy =
    stats.totalQuizzesAttempted > 0
      ? Math.round((stats.totalQuizzesPassed / stats.totalQuizzesAttempted) * 100)
      : 100;
  const avgPagesPerHour =
    stats.totalReadingSeconds > 60
      ? Math.round((stats.totalPagesRead / stats.totalReadingSeconds) * 3600)
      : 0;

  const grandProgressPct = Math.min(100, Math.round((daily.pagesReadToday / DAILY_GOAL_PAGES) * 100));
  const breakSegments = Math.max(1, Math.round(settings.dailyBreakCapMinutes / 5));
  const usedSegments = Math.round(daily.breakMinutesUsedToday / 5);

  const tabIndex = tab === 'shop' ? 0 : tab === 'stats' ? 1 : 2;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addCustomReward(newTitle, newCost);
    setNewTitle('');
    setNewCost(20);
  };

  const handleSaveEdit = (id: string) => {
    if (!editTitle.trim()) return;
    updateCustomReward(id, editTitle, editCost);
    setEditingId(null);
  };

  const allThemes: { id: ThemeId; label: string; req: number }[] = [
    { id: 'light', label: 'Light Paper', req: 0 },
    { id: 'dark', label: 'Obsidian', req: 0 },
    { id: 'sepia', label: 'Sepia', req: 50 },
    { id: 'midnight', label: 'Midnight', req: 100 },
    { id: 'forest', label: 'Forest', req: 200 },
  ];

  const allFonts: { id: FontId; label: string; req: number }[] = [
    { id: 'serif', label: 'Serif', req: 50 },
    { id: 'sans', label: 'Sans', req: 0 },
    { id: 'mono', label: 'Mono', req: 100 },
  ];

  const allSounds: { id: AmbientSoundId; label: string; req: number }[] = [
    { id: 'none', label: 'Off', req: 0 },
    { id: 'lofi', label: 'Lo-Fi', req: 0 },
    { id: 'rain', label: 'Rain', req: 100 },
    { id: 'cafe', label: 'Cafe', req: 200 },
  ];

  return (
    <>
      {/* Backdrop overlay on smaller screens */}
      <div
        onClick={() => setSidePanelOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 xl:bg-black/20 ${
          sidePanelOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        aria-label="ReadGate Hub"
        aria-hidden={!sidePanelOpen}
        className={`fixed inset-y-0 right-0 z-50 w-full sm:w-[356px] border-l shadow-2xl flex flex-col rg-glass transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          sidePanelOpen ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
        }`}
        style={{
          borderColor: 'var(--rg-border)',
          color: 'var(--rg-text)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b shrink-0"
          style={{ borderColor: 'var(--rg-border)' }}
        >
          <span className="font-display font-bold text-sm tracking-tight">ReadGate Hub</span>
          <button
            type="button"
            onClick={() => setSidePanelOpen(false)}
            aria-label="Close side panel"
            className="w-8 h-8 rounded-[10px] inline-flex items-center justify-center hover:bg-white/[0.08] cursor-pointer rg-btn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Today's Grand Reward Card with Golden-Amber Accent & Progress Bar */}
        <div className="px-5 py-4 border-b shrink-0" style={{ borderColor: 'var(--rg-border)' }}>
          <div
            className={`rounded-[14px] border p-3.5 space-y-2.5 ${
              daily.completedToday
                ? 'border-emerald-500/40 bg-emerald-500/[0.08]'
                : 'border-amber-500/35 bg-amber-500/[0.06]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.06em]">
              <span className="flex items-center gap-1.5 text-amber-400">
                <Trophy className="w-3.5 h-3.5" /> Today’s Grand Reward
              </span>
              {daily.completedToday ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-400 shrink-0">
                  <Unlock className="w-3 h-3" /> Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-mono text-amber-300 shrink-0 tabular-nums">
                  <Lock className="w-2.5 h-2.5" /> 200p Gate
                </span>
              )}
            </div>

            <p className="text-sm font-semibold leading-snug">{settings.grandRewardTitle}</p>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-400">
                <span>
                  {daily.pagesReadToday} / {DAILY_GOAL_PAGES} pages
                </span>
                <span>{grandProgressPct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full overflow-hidden bg-white/[0.07]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${grandProgressPct}%`,
                    background: daily.completedToday
                      ? 'linear-gradient(90deg, #10B981, #34D399)'
                      : 'linear-gradient(90deg, #F59E0B, #FBBF24)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Segmented Tabs with Animated Sliding Pill Indicator */}
        <div className="px-5 pt-3.5 pb-2 shrink-0">
          <div
            className="relative grid grid-cols-3 p-1 rounded-[12px] border"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
          >
            {/* Sliding pill */}
            <div
              className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-[8px] bg-white/[0.1] border border-white/[0.1] shadow-xs transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${tabIndex * 100}%)` }}
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => setTab('shop')}
              className={`relative z-10 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'shop' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Shop
            </button>
            <button
              type="button"
              onClick={() => setTab('stats')}
              className={`relative z-10 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'stats' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Stats
            </button>
            <button
              type="button"
              onClick={() => setTab('style')}
              className={`relative z-10 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'style' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Style
            </button>
          </div>
        </div>

        {/* Scrollable Tab Body (consistent 20px right/left padding) */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-5">
          {tab === 'shop' && (
            <>
              {/* Break Tokens Widget with Segmented Progress Bar */}
              <div className="rounded-[14px] p-3.5 space-y-3 rg-card-interactive">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Coffee className="w-4 h-4 text-sky-400" />
                    Break Tokens
                    <span className="font-mono font-bold text-sky-400 tabular-nums">
                      {stats.breakTokens}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    {daily.breakMinutesUsedToday}/{settings.dailyBreakCapMinutes}m used
                  </span>
                </div>

                {/* Segmented progress bar */}
                <div className="flex gap-1 h-1.5" aria-label="Daily break minutes used">
                  {Array.from({ length: breakSegments }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`flex-1 rounded-full transition-colors ${
                        idx < usedSegments ? 'bg-sky-400' : 'bg-white/[0.08]'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={stats.breakTokens <= 0}
                  onClick={() => {
                    if (startBreak(5)) setSidePanelOpen(false);
                  }}
                  className="w-full rounded-[10px] py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:bg-white/[0.06] disabled:text-zinc-500 disabled:border disabled:border-white/[0.06] cursor-pointer disabled:cursor-not-allowed rg-btn"
                >
                  {stats.breakTokens > 0
                    ? 'Use 5-Min Break Token'
                    : 'No Break Tokens (Win via Mystery Box)'}
                </button>
              </div>

              {/* Custom Rewards */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400">
                    Reward Shop
                  </h3>
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-400 tabular-nums">
                    <Coins className="w-3.5 h-3.5" /> {stats.coins}
                  </span>
                </div>

                <div className="space-y-2">
                  {stats.customRewards.map((rw) => {
                    const canAfford = stats.coins >= rw.cost;
                    return (
                      <div
                        key={rw.id}
                        className="group rounded-[12px] p-3 flex items-center justify-between gap-2 rg-card-interactive"
                      >
                        {editingId === rw.id ? (
                          <div className="flex-1 flex items-center gap-1.5 min-w-0">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="flex-1 min-w-0 rounded-[8px] border px-2 py-1 text-xs"
                              style={{
                                backgroundColor: 'var(--rg-bg)',
                                borderColor: 'var(--rg-border)',
                              }}
                            />
                            <input
                              type="number"
                              min={1}
                              value={editCost}
                              onChange={(e) => setEditCost(Number(e.target.value))}
                              className="w-12 rounded-[8px] border px-1.5 py-1 text-xs font-mono tabular-nums"
                              style={{
                                backgroundColor: 'var(--rg-bg)',
                                borderColor: 'var(--rg-border)',
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(rw.id)}
                              aria-label="Save reward"
                              className="p-1.5 text-emerald-400 cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate">{rw.title}</p>
                              <span className="inline-flex items-center gap-1 mt-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-mono font-semibold text-amber-400 tabular-nums">
                                {rw.cost} coins
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(rw.id);
                                    setEditTitle(rw.title);
                                    setEditCost(rw.cost);
                                  }}
                                  aria-label={`Edit ${rw.title}`}
                                  className="p-1.5 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteCustomReward(rw.id)}
                                  aria-label={`Delete ${rw.title}`}
                                  className="p-1.5 rounded-md hover:bg-white/10 text-zinc-400 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => redeemCustomReward(rw.id)}
                                className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed rg-btn ${
                                  canAfford
                                    ? 'text-white rg-gradient-btn'
                                    : 'bg-white/[0.05] text-zinc-500 border border-white/[0.06]'
                                }`}
                              >
                                Redeem
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleAdd}
                  className="flex items-stretch rounded-[10px] border overflow-hidden focus-within:ring-2 focus-within:ring-violet-500/40"
                  style={{
                    backgroundColor: 'var(--rg-bg)',
                    borderColor: 'var(--rg-border)',
                  }}
                >
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="New reward..."
                    className="flex-1 min-w-0 bg-transparent px-3 py-2 text-xs focus:outline-none focus:shadow-none"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newCost}
                    onChange={(e) => setNewCost(Number(e.target.value))}
                    className="w-14 border-l bg-transparent px-2 py-2 text-xs font-mono text-right tabular-nums focus:outline-none focus:shadow-none"
                    style={{ borderColor: 'var(--rg-border)' }}
                    aria-label="Cost"
                  />
                  <button
                    type="submit"
                    aria-label="Add reward"
                    className="px-3 text-white rg-gradient-btn cursor-pointer border-l"
                    style={{ borderColor: 'var(--rg-border)' }}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Redeemed History */}
              {stats.redeemedHistory.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400">
                    Redeemed History
                  </h3>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {stats.redeemedHistory.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs rounded-[10px] px-3 py-2 border"
                        style={{
                          borderColor: 'var(--rg-border)',
                          backgroundColor: 'var(--rg-surface-muted)',
                        }}
                      >
                        <span className="truncate font-medium">{item.title}</span>
                        <span className="font-mono text-zinc-400 shrink-0 ml-2 tabular-nums">
                          -{item.cost}c
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'stats' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-[12px] p-3.5 rg-card-interactive">
                  <p className="text-[11px] text-zinc-400">Total Pages</p>
                  <p className="font-mono text-xl font-bold tabular-nums mt-0.5">
                    {stats.totalPagesRead}
                  </p>
                </div>
                <div className="rounded-[12px] p-3.5 rg-card-interactive">
                  <p className="text-[11px] text-zinc-400">Quiz Accuracy</p>
                  <p className="font-mono text-xl font-bold tabular-nums mt-0.5">
                    {quizAccuracy}%
                  </p>
                </div>
                <div className="rounded-[12px] p-3.5 rg-card-interactive">
                  <p className="text-[11px] text-zinc-400">Avg Speed</p>
                  <p className="font-mono text-xl font-bold tabular-nums mt-0.5">
                    {avgPagesPerHour || '—'} <span className="text-xs font-normal">p/hr</span>
                  </p>
                </div>
                <div className="rounded-[12px] p-3.5 rg-card-interactive">
                  <p className="text-[11px] text-zinc-400">Streak</p>
                  <p className="font-mono text-xl font-bold tabular-nums mt-0.5">
                    {stats.streak}
                    <span className="text-xs text-zinc-400 font-normal">/{settings.streakGoal}d</span>
                  </p>
                </div>
              </div>

              <div className="rounded-[12px] p-3.5 space-y-2 rg-card-interactive">
                <div className="flex justify-between text-xs font-semibold">
                  <span>
                    Lv.{levelInfo.levelNumber} {levelInfo.level}
                  </span>
                  <span className="font-mono tabular-nums text-violet-400">{stats.xp} XP</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${levelInfo.progressPercent}%`,
                      background: 'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))',
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400">
                  Badges
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {(Object.keys(BADGE_META) as BadgeId[]).map((id) => {
                    const unlocked = stats.badges.includes(id);
                    return (
                      <div
                        key={id}
                        className={`rounded-[12px] border p-3 flex items-center gap-3 ${
                          unlocked
                            ? 'border-violet-500/35 bg-violet-500/[0.08]'
                            : 'opacity-50 rg-card-interactive'
                        }`}
                      >
                        <Award
                          className={`w-4 h-4 shrink-0 ${
                            unlocked ? 'text-violet-400' : 'text-zinc-500'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">{BADGE_META[id].label}</p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {BADGE_META[id].description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'style' && (
            <div className="space-y-5">
              {/* Reading Themes */}
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400 mb-2.5">
                  Reading Themes
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {allThemes.map((t) => {
                    const unlocked = stats.unlockedThemes.includes(t.id);
                    const active = settings.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => updateSettings({ theme: t.id })}
                        className={`rounded-[10px] border px-3 py-2.5 text-xs font-medium flex items-center justify-between gap-2 cursor-pointer rg-btn ${
                          active
                            ? 'border-violet-500/80 bg-violet-500/15 text-white'
                            : unlocked
                            ? 'rg-card-interactive'
                            : 'opacity-55 border-white/[0.06] bg-white/[0.02] cursor-not-allowed'
                        }`}
                      >
                        <span className="truncate flex items-center gap-1.5">
                          {!unlocked && <Lock className="w-3 h-3 shrink-0 text-zinc-400" />}
                          {t.label}
                        </span>
                        {!unlocked && (
                          <span className="shrink-0 rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-zinc-300">
                            {t.req}p
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Typography */}
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400 mb-2.5">
                  Typography
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {allFonts.map((f) => {
                    const unlocked = stats.unlockedFonts.includes(f.id);
                    const active = settings.font === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => updateSettings({ font: f.id })}
                        className={`rounded-[10px] border px-2.5 py-2 text-xs font-medium flex flex-col items-center justify-center gap-1 cursor-pointer rg-btn ${
                          active
                            ? 'border-violet-500/80 bg-violet-500/15 text-white'
                            : unlocked
                            ? 'rg-card-interactive'
                            : 'opacity-55 border-white/[0.06] bg-white/[0.02] cursor-not-allowed'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {!unlocked && <Lock className="w-2.5 h-2.5 text-zinc-400" />}
                          {f.label}
                        </span>
                        {!unlocked && (
                          <span className="rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[9px] font-mono tabular-nums text-zinc-300">
                            {f.req}p
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ambient Sound */}
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400 mb-2.5">
                  Ambient Sound
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {allSounds.map((s) => {
                    const unlocked = stats.unlockedSounds.includes(s.id);
                    const active = settings.ambientSound === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => updateSettings({ ambientSound: s.id })}
                        className={`rounded-[10px] border px-3 py-2.5 text-xs font-medium flex items-center justify-between gap-2 cursor-pointer rg-btn ${
                          active
                            ? 'border-violet-500/80 bg-violet-500/15 text-white'
                            : unlocked
                            ? 'rg-card-interactive'
                            : 'opacity-55 border-white/[0.06] bg-white/[0.02] cursor-not-allowed'
                        }`}
                      >
                        <span className="truncate flex items-center gap-1.5">
                          {!unlocked && <Lock className="w-3 h-3 shrink-0 text-zinc-400" />}
                          {s.label}
                        </span>
                        {!unlocked && (
                          <span className="shrink-0 rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-zinc-300">
                            {s.req}p
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reading Mode & Caps */}
              <div className="space-y-3 pt-3 border-t" style={{ borderColor: 'var(--rg-border)' }}>
                <div>
                  <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                    Reading Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        usePhysicalBook(
                          settings.physicalBookTitle,
                          daily.currentPageInDoc,
                          settings.physicalSecondsPerPage
                        )
                      }
                      className={`rounded-[10px] border px-3 py-2 text-xs font-medium cursor-pointer rg-btn ${
                        settings.readingMode === 'physical'
                          ? 'border-violet-500/80 bg-violet-500/15 text-white'
                          : 'rg-card-interactive'
                      }`}
                    >
                      Physical Book
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSettings({ readingMode: 'pdf' })}
                      className={`rounded-[10px] border px-3 py-2 text-xs font-medium cursor-pointer rg-btn ${
                        settings.readingMode === 'pdf'
                          ? 'border-violet-500/80 bg-violet-500/15 text-white'
                          : 'rg-card-interactive'
                      }`}
                    >
                      PDF Reader
                    </button>
                  </div>

                  {settings.readingMode === 'physical' && (
                    <div className="space-y-2 mt-2.5">
                      <input
                        type="text"
                        value={settings.physicalBookTitle}
                        onChange={(e) => updateSettings({ physicalBookTitle: e.target.value })}
                        placeholder="Physical book title"
                        className="w-full rounded-[10px] border px-3 py-1.5 text-xs"
                        style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-zinc-400">Seconds / page</span>
                        <input
                          type="number"
                          min={10}
                          max={180}
                          value={settings.physicalSecondsPerPage}
                          onChange={(e) =>
                            updateSettings({
                              physicalSecondsPerPage: Math.max(10, Number(e.target.value)),
                            })
                          }
                          className="w-20 rounded-[10px] border px-2 py-1 text-xs font-mono tabular-nums"
                          style={{
                            backgroundColor: 'var(--rg-bg)',
                            borderColor: 'var(--rg-border)',
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                    Daily Break Cap (minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={settings.dailyBreakCapMinutes}
                    onChange={(e) =>
                      updateSettings({ dailyBreakCapMinutes: Math.max(5, Number(e.target.value)) })
                    }
                    className="w-full rounded-[10px] border px-3 py-1.5 text-xs font-mono tabular-nums"
                    style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                    Switch Book (Upload PDF)
                  </label>
                  <label className="flex items-center justify-center gap-2 rounded-[10px] border border-dashed py-2.5 text-xs font-medium cursor-pointer hover:border-violet-400 transition rg-card-interactive">
                    <Upload className="w-3.5 h-3.5" /> Choose PDF
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadPdf(f);
                      }}
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSidePanelOpen(false);
                    reopenLaunchpad();
                  }}
                  className="w-full rounded-[10px] py-2 text-xs font-semibold cursor-pointer rg-card-interactive rg-btn"
                >
                  Open Launchpad & Book Setup
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
