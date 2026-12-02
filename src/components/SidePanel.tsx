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
} from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';
import { BADGE_META, getLevelFromXp } from '../lib/rewards';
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
  } = useReadGateStore();

  const [tab, setTab] = useState<'shop' | 'stats' | 'settings'>('shop');
  const [newTitle, setNewTitle] = useState('');
  const [newCost, setNewCost] = useState(20);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCost, setEditCost] = useState(20);

  if (!sidePanelOpen) return null;

  const levelInfo = getLevelFromXp(stats.xp);
  const quizAccuracy =
    stats.totalQuizzesAttempted > 0
      ? Math.round((stats.totalQuizzesPassed / stats.totalQuizzesAttempted) * 100)
      : 100;
  const avgPagesPerHour =
    stats.totalReadingSeconds > 60
      ? Math.round((stats.totalPagesRead / stats.totalReadingSeconds) * 3600)
      : 0;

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
    { id: 'light', label: 'Light', req: 0 },
    { id: 'dark', label: 'Dark', req: 0 },
    { id: 'sepia', label: 'Sepia', req: 50 },
    { id: 'midnight', label: 'Midnight', req: 100 },
    { id: 'forest', label: 'Forest', req: 200 },
  ];

  const allFonts: { id: FontId; label: string; req: number }[] = [
    { id: 'sans', label: 'Sans', req: 0 },
    { id: 'serif', label: 'Serif', req: 50 },
    { id: 'mono', label: 'Mono', req: 100 },
  ];

  const allSounds: { id: AmbientSoundId; label: string; req: number }[] = [
    { id: 'none', label: 'Off', req: 0 },
    { id: 'lofi', label: 'Lo-Fi', req: 0 },
    { id: 'rain', label: 'Rain', req: 100 },
    { id: 'cafe', label: 'Cafe', req: 200 },
  ];

  return (
    <aside
      aria-label="ReadGate side panel"
      className="fixed inset-y-0 right-0 z-40 w-full max-w-sm border-l shadow-2xl flex flex-col rg-glass"
      style={{
        borderColor: 'var(--rg-border)',
        color: 'var(--rg-text)',
      }}
    >
      <div
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: 'var(--rg-border)' }}
      >
        <span className="font-bold text-sm">ReadGate Hub</span>
        <button
          type="button"
          onClick={() => setSidePanelOpen(false)}
          aria-label="Close side panel"
          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grand Reward Locked Card */}
      <div className="p-4 border-b" style={{ borderColor: 'var(--rg-border)' }}>
        <div
          className={`rounded-xl border p-3.5 ${
            daily.completedToday
              ? 'border-emerald-500/50 bg-emerald-500/10'
              : 'border-amber-500/30 bg-amber-500/5'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider mb-1">
            <span className="flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500" /> Today’s Grand Reward
            </span>
            {daily.completedToday ? (
              <span className="inline-flex items-center gap-1 text-emerald-500">
                <Unlock className="w-3.5 h-3.5" /> Unlocked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 opacity-70">
                <Lock className="w-3.5 h-3.5" /> 200p Gate
              </span>
            )}
          </div>
          <p className="text-sm font-semibold">{settings.grandRewardTitle}</p>
        </div>
      </div>

      {/* Tabs */}
      <div
        className="grid grid-cols-3 border-b text-xs font-semibold"
        style={{ borderColor: 'var(--rg-border)' }}
      >
        <button
          type="button"
          onClick={() => setTab('shop')}
          className={`py-2.5 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
            tab === 'shop' ? 'border-indigo-500 text-indigo-500' : 'border-transparent opacity-70'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" /> Shop
        </button>
        <button
          type="button"
          onClick={() => setTab('stats')}
          className={`py-2.5 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
            tab === 'stats' ? 'border-indigo-500 text-indigo-500' : 'border-transparent opacity-70'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" /> Stats
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`py-2.5 flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
            tab === 'settings' ? 'border-indigo-500 text-indigo-500' : 'border-transparent opacity-70'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" /> Style
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {tab === 'shop' && (
          <>
            {/* Break Tokens */}
            <div
              className="rounded-xl border p-3.5 space-y-2"
              style={{
                borderColor: 'var(--rg-border)',
                backgroundColor: 'var(--rg-surface-muted)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <Coffee className="w-4 h-4 text-sky-500" /> Break Tokens: {stats.breakTokens}
                </span>
                <span className="text-[11px] opacity-70">
                  {daily.breakMinutesUsedToday}/{settings.dailyBreakCapMinutes}m used
                </span>
              </div>
              <button
                type="button"
                disabled={stats.breakTokens <= 0}
                onClick={() => {
                  if (startBreak(5)) setSidePanelOpen(false);
                }}
                className="w-full rounded-lg bg-sky-600 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Use 5-Min Break Token
              </button>
            </div>

            {/* Custom Rewards */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider opacity-70">
                  Reward Shop ({stats.coins} coins)
                </h3>
              </div>

              <div className="space-y-2">
                {stats.customRewards.map((rw) => (
                  <div
                    key={rw.id}
                    className="rounded-xl border p-3 flex items-center justify-between gap-2"
                    style={{
                      borderColor: 'var(--rg-border)',
                      backgroundColor: 'var(--rg-surface-muted)',
                    }}
                  >
                    {editingId === rw.id ? (
                      <div className="flex-1 flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="flex-1 rounded border px-2 py-1 text-xs"
                          style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                        />
                        <input
                          type="number"
                          min={1}
                          value={editCost}
                          onChange={(e) => setEditCost(Number(e.target.value))}
                          className="w-14 rounded border px-1.5 py-1 text-xs"
                          style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(rw.id)}
                          aria-label="Save reward"
                          className="p-1 text-emerald-500 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{rw.title}</p>
                          <p className="text-xs opacity-70">{rw.cost} coins</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={stats.coins < rw.cost}
                            onClick={() => redeemCustomReward(rw.id)}
                            className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                          >
                            Redeem
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(rw.id);
                              setEditTitle(rw.title);
                              setEditCost(rw.cost);
                            }}
                            aria-label={`Edit ${rw.title}`}
                            className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCustomReward(rw.id)}
                            aria-label={`Delete ${rw.title}`}
                            className="p-1 opacity-60 hover:text-red-500 hover:opacity-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <form onSubmit={handleAdd} className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="New reward..."
                  className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                />
                <input
                  type="number"
                  min={1}
                  value={newCost}
                  onChange={(e) => setNewCost(Number(e.target.value))}
                  className="w-16 rounded-lg border px-2 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                  aria-label="Cost"
                />
                <button
                  type="submit"
                  aria-label="Add reward"
                  className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Redeemed History */}
            {stats.redeemedHistory.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider opacity-70">
                  Redeemed History
                </h3>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {stats.redeemedHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-xs rounded-lg px-2.5 py-1.5 border"
                      style={{ borderColor: 'var(--rg-border)' }}
                    >
                      <span className="truncate font-medium">{item.title}</span>
                      <span className="opacity-65 shrink-0 ml-2">-{item.cost}c</span>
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
              <div
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
              >
                <p className="text-[11px] opacity-70">Total Pages</p>
                <p className="text-lg font-bold">{stats.totalPagesRead}</p>
              </div>
              <div
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
              >
                <p className="text-[11px] opacity-70">Quiz Accuracy</p>
                <p className="text-lg font-bold">{quizAccuracy}%</p>
              </div>
              <div
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
              >
                <p className="text-[11px] opacity-70">Avg Speed</p>
                <p className="text-lg font-bold">{avgPagesPerHour || '—'} p/hr</p>
              </div>
              <div
                className="rounded-xl border p-3"
                style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
              >
                <p className="text-[11px] opacity-70">Streak</p>
                <p className="text-lg font-bold">
                  {stats.streak} / {settings.streakGoal}d
                </p>
              </div>
            </div>

            <div
              className="rounded-xl border p-3.5 space-y-1.5"
              style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
            >
              <div className="flex justify-between text-xs font-semibold">
                <span>
                  Lv.{levelInfo.levelNumber} {levelInfo.level}
                </span>
                <span>{stats.xp} XP</span>
              </div>
              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-indigo-500"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-70">Badges</h3>
              <div className="grid grid-cols-1 gap-2">
                {(Object.keys(BADGE_META) as BadgeId[]).map((id) => {
                  const unlocked = stats.badges.includes(id);
                  return (
                    <div
                      key={id}
                      className={`rounded-xl border p-2.5 flex items-center gap-2.5 ${
                        unlocked ? 'border-indigo-500/40 bg-indigo-500/10' : 'opacity-45'
                      }`}
                      style={unlocked ? undefined : { borderColor: 'var(--rg-border)' }}
                    >
                      <Award className={`w-4 h-4 shrink-0 ${unlocked ? 'text-indigo-500' : ''}`} />
                      <div>
                        <p className="text-xs font-semibold">{BADGE_META[id].label}</p>
                        <p className="text-[11px] opacity-75">{BADGE_META[id].description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-70 mb-2">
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
                      className={`rounded-lg border px-3 py-2 text-xs font-medium text-left flex items-center justify-between cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        active ? 'border-indigo-500 bg-indigo-500/15' : ''
                      }`}
                      style={!active ? { borderColor: 'var(--rg-border)' } : undefined}
                    >
                      <span>{t.label}</span>
                      {!unlocked && <span className="text-[10px] opacity-75">{t.req}p</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-70 mb-2">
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
                      className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer disabled:opacity-45 ${
                        active ? 'border-indigo-500 bg-indigo-500/15' : ''
                      }`}
                      style={!active ? { borderColor: 'var(--rg-border)' } : undefined}
                    >
                      {f.label} {!unlocked ? `(${f.req}p)` : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-70 mb-2">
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
                      className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer disabled:opacity-45 ${
                        active ? 'border-indigo-500 bg-indigo-500/15' : ''
                      }`}
                      style={!active ? { borderColor: 'var(--rg-border)' } : undefined}
                    >
                      {s.label} {!unlocked ? `(${s.req}p)` : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: 'var(--rg-border)' }}>
              <div>
                <label className="block text-xs font-medium mb-1 opacity-80">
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
                  className="w-full rounded-lg border px-3 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 opacity-80">
                  Reading Mode
                </label>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() =>
                      usePhysicalBook(
                        settings.physicalBookTitle,
                        daily.currentPageInDoc,
                        settings.physicalSecondsPerPage
                      )
                    }
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
                      settings.readingMode === 'physical' ? 'border-indigo-500 bg-indigo-500/15' : ''
                    }`}
                    style={
                      settings.readingMode === 'physical'
                        ? undefined
                        : { borderColor: 'var(--rg-border)' }
                    }
                  >
                    Physical Book
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ readingMode: 'pdf' })}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
                      settings.readingMode === 'pdf' ? 'border-indigo-500 bg-indigo-500/15' : ''
                    }`}
                    style={
                      settings.readingMode === 'pdf'
                        ? undefined
                        : { borderColor: 'var(--rg-border)' }
                    }
                  >
                    PDF Reader
                  </button>
                </div>

                {settings.readingMode === 'physical' && (
                  <div className="space-y-2 mb-2">
                    <input
                      type="text"
                      value={settings.physicalBookTitle}
                      onChange={(e) => updateSettings({ physicalBookTitle: e.target.value })}
                      placeholder="Physical book title"
                      className="w-full rounded-lg border px-3 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] opacity-75">Seconds / page</span>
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
                        className="w-20 rounded-lg border px-2 py-1 text-xs"
                        style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                      />
                    </div>
                  </div>
                )}

                <label className="block text-xs font-medium mb-1 opacity-80">
                  Switch Book (Upload New PDF)
                </label>
                <label
                  className="flex items-center justify-center gap-2 rounded-lg border border-dashed py-2.5 text-xs font-medium cursor-pointer hover:border-indigo-500"
                  style={{ borderColor: 'var(--rg-border)' }}
                >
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
                  updateSettings({ onboardingCompleted: false });
                }}
                className="w-full rounded-xl border py-2 text-xs font-semibold hover:border-indigo-500 transition cursor-pointer"
                style={{
                  borderColor: 'var(--rg-border)',
                  backgroundColor: 'var(--rg-surface-muted)',
                }}
              >
                Open Launchpad & Book Setup
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
