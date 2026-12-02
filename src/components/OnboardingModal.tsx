import React, { useState } from 'react';
import {
  BookOpen,
  Upload,
  Sparkles,
  Trophy,
  Clock,
  Mail,
  Plus,
  Trash2,
  BookMarked,
  ShieldCheck,
  Brain,
  Gift,
  ArrowRight,
  Flame,
  Zap,
} from 'lucide-react';
import { useReadGateStore } from '../store/useReadGateStore';

interface OnboardingModalProps {
  onStartReading: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ onStartReading }) => {
  const {
    pdfMeta,
    loadingPdf,
    settings,
    stats,
    uploadPdf,
    useSamplePdf,
    usePhysicalBook,
    updateSettings,
    addCustomReward,
    deleteCustomReward,
  } = useReadGateStore();

  const [mode, setMode] = useState<'pdf' | 'physical'>(settings.readingMode);
  const [physicalTitle, setPhysicalTitle] = useState(settings.physicalBookTitle);
  const [physicalStartPage, setPhysicalStartPage] = useState(1);
  const [physicalSecPerPage, setPhysicalSecPerPage] = useState(settings.physicalSecondsPerPage);

  const [grandReward, setGrandReward] = useState(settings.grandRewardTitle);
  const [deadline, setDeadline] = useState(settings.dailyDeadline);
  const [streakGoal, setStreakGoal] = useState(settings.streakGoal);
  const [friendEmail, setFriendEmail] = useState(settings.friendEmail);
  const [emailEnabled, setEmailEnabled] = useState(settings.emailNotifyEnabled);
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardCost, setNewRewardCost] = useState(25);
  const [error, setError] = useState<string | null>(null);
  const [activePillar, setActivePillar] = useState<0 | 1 | 2>(0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setMode('pdf');
    try {
      await uploadPdf(file);
    } catch {
      setError('Could not parse that PDF file. Please try another PDF or use the sample document.');
    }
  };

  const handleSample = async () => {
    setError(null);
    setMode('pdf');
    try {
      await useSamplePdf();
    } catch {
      setError('Failed to load built-in sample PDF.');
    }
  };

  const handleAddReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRewardTitle.trim()) return;
    addCustomReward(newRewardTitle, newRewardCost);
    setNewRewardTitle('');
    setNewRewardCost(25);
  };

  const handleFinishSetup = async () => {
    if (mode === 'physical') {
      await usePhysicalBook(physicalTitle, physicalStartPage, physicalSecPerPage);
    } else if (!pdfMeta) {
      await handleSample();
    }
    updateSettings({
      grandRewardTitle: grandReward.trim() || 'Guilt-free movie night',
      dailyDeadline: deadline || '22:00',
      streakGoal: Math.max(1, Number(streakGoal) || 7),
      friendEmail: friendEmail.trim(),
      emailNotifyEnabled: emailEnabled && Boolean(friendEmail.trim()),
      onboardingCompleted: true,
    });
    onStartReading();
  };

  const pillars = [
    {
      icon: ShieldCheck,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/15 border-emerald-500/30',
      title: 'Anti-Skim Dwell Lock',
      subtitle: '220 WPM timer + Fullscreen & Tab Guard',
      detail:
        'Every page enforces a real reading timer with scroll-to-bottom verification. Leaving fullscreen or switching tabs >3 times rewinds 2 pages.',
    },
    {
      icon: Brain,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/15 border-indigo-500/30',
      title: '10-Page Proof Checkpoints',
      subtitle: 'AI Comprehension Quiz or Active Recall',
      detail:
        'Every 10 pages, prove you read by passing a 3-question quiz (2/3 required) or completing an Active Reading summary + key sentence highlight.',
    },
    {
      icon: Gift,
      color: 'text-amber-400',
      bg: 'bg-amber-500/15 border-amber-500/30',
      title: 'Mystery Box & Coin Shop',
      subtitle: '60% Common · 25% Uncommon · 12% Rare · 3% Jackpot',
      detail:
        'Earn coins on every passed checkpoint, unlock themes & ambient sounds at 50/100/200 pages, and redeem custom rewards you define.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto rg-grid-bg"
      style={{ backgroundColor: 'var(--rg-bg)', color: 'var(--rg-text)' }}
    >
      {/* Ambient radial glow */}
      <div
        className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full blur-3xl opacity-35"
        style={{
          background: 'radial-gradient(circle, var(--rg-accent), var(--rg-accent-2), transparent 70%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-10">
        {/* Top Minimal Nav Strip */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-lg"
              style={{
                background: 'linear-gradient(135deg, var(--rg-accent), var(--rg-accent-2))',
              }}
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">ReadGate</span>
          </div>

          <div
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold rg-glass"
            style={{ borderColor: 'var(--rg-border)' }}
          >
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span>{stats.streak}d Streak</span>
            <span className="opacity-40">·</span>
            <span className="text-amber-400 font-bold">{stats.coins} coins</span>
          </div>
        </div>

        {/* Hero Section */}
        <section className="text-center max-w-3xl mx-auto space-y-5 pt-2">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-widest rg-glass"
            style={{ borderColor: 'var(--rg-border)' }}
          >
            <Zap className="w-3.5 h-3.5 text-indigo-400" />
            Deep Reading Focus OS · 200 Pages / Day
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08]">
            Read 200 pages a day.{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, var(--rg-accent), var(--rg-accent-2), #ec4899)',
              }}
            >
              Without drifting.
            </span>
          </h1>

          <p
            className="text-base sm:text-lg max-w-2xl mx-auto leading-relaxed"
            style={{ color: 'var(--rg-text-muted)' }}
          >
            A distraction-locked reading cockpit for both <strong>physical books</strong> and{' '}
            <strong>PDFs</strong>. Anti-skim timers keep you honest, 10-page checkpoints verify
            retention, and Mystery Boxes reward every milestone.
          </p>
        </section>

        {/* Interactive 3-Pillar Feature Showcase */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pillars.map((p, idx) => {
            const Icon = p.icon;
            const active = activePillar === idx;
            return (
              <button
                key={p.title}
                type="button"
                onClick={() => setActivePillar(idx as 0 | 1 | 2)}
                className={`text-left rounded-2xl border p-5 transition-all cursor-pointer rg-glass ${
                  active
                    ? 'ring-2 ring-indigo-500/70 -translate-y-0.5'
                    : 'opacity-85 hover:opacity-100'
                }`}
                style={{ borderColor: 'var(--rg-border)' }}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={`p-2.5 rounded-xl border ${p.bg}`}>
                    <Icon className={`w-5 h-5 ${p.color}`} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm">{p.title}</h3>
                    <p className="text-[11px]" style={{ color: 'var(--rg-text-muted)' }}>
                      {p.subtitle}
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--rg-text-muted)' }}>
                  {p.detail}
                </p>
              </button>
            );
          })}
        </section>

        {error && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400 text-center">
            {error}
          </div>
        )}

        {/* Session Launchpad Configurator (Bento Grid) */}
        <section
          className="rounded-3xl border p-6 sm:p-8 rg-glass relative overflow-hidden space-y-7"
          style={{ borderColor: 'var(--rg-border)' }}
        >
          <div
            className="absolute top-0 inset-x-0 h-1"
            style={{ background: 'linear-gradient(90deg, var(--rg-accent), var(--rg-accent-2))' }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
            {/* Left 7 cols: Book Source */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-widest opacity-70">
                1. Choose Your Reading Format
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('physical')}
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 p-4 transition text-center cursor-pointer ${
                    mode === 'physical'
                      ? 'border-indigo-500 bg-indigo-500/10 shadow-lg'
                      : 'hover:border-indigo-400/50'
                  }`}
                  style={
                    mode === 'physical'
                      ? undefined
                      : { borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }
                  }
                >
                  <BookMarked className="w-6 h-6 text-emerald-400" />
                  <span className="text-sm font-bold">Physical Book</span>
                  <span className="text-[11px] opacity-65">Book in your hands</span>
                </button>

                <label
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-4 cursor-pointer transition hover:border-indigo-400 ${
                    mode === 'pdf' && pdfMeta && !pdfMeta.isSample
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : ''
                  }`}
                  style={{
                    borderColor:
                      mode === 'pdf' && pdfMeta && !pdfMeta.isSample
                        ? undefined
                        : 'var(--rg-border)',
                  }}
                >
                  <Upload className="w-6 h-6 text-indigo-400" />
                  <span className="text-sm font-bold text-center">
                    {loadingPdf ? 'Loading...' : 'Upload PDF'}
                  </span>
                  <span className="text-[11px] opacity-65">Saved in IndexedDB</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleSample}
                  disabled={loadingPdf}
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 p-4 transition hover:border-indigo-400 text-center cursor-pointer ${
                    mode === 'pdf' && pdfMeta?.isSample
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : ''
                  }`}
                  style={{
                    borderColor:
                      mode === 'pdf' && pdfMeta?.isSample ? undefined : 'var(--rg-border)',
                    backgroundColor: 'var(--rg-surface-muted)',
                  }}
                >
                  <Sparkles className="w-6 h-6 text-amber-400" />
                  <span className="text-sm font-bold">Sample PDF</span>
                  <span className="text-[11px] opacity-65">220-page built-in</span>
                </button>
              </div>

              {mode === 'physical' && (
                <div
                  className="rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
                  style={{ borderColor: 'var(--rg-border)', backgroundColor: 'var(--rg-surface-muted)' }}
                >
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold mb-1 opacity-80">Book Title</label>
                    <input
                      type="text"
                      value={physicalTitle}
                      onChange={(e) => setPhysicalTitle(e.target.value)}
                      placeholder="e.g. Meditations, Atomic Habits..."
                      className="w-full rounded-xl border px-3.5 py-2 text-sm"
                      style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 opacity-80">Start Page</label>
                    <input
                      type="number"
                      min={1}
                      value={physicalStartPage}
                      onChange={(e) => setPhysicalStartPage(Number(e.target.value))}
                      className="w-full rounded-xl border px-3.5 py-2 text-sm"
                      style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1 opacity-80">
                      Seconds per Page (Anti-Skim Dwell)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={180}
                      value={physicalSecPerPage}
                      onChange={(e) => setPhysicalSecPerPage(Number(e.target.value))}
                      className="w-full rounded-xl border px-3.5 py-2 text-sm"
                      style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                    />
                  </div>
                </div>
              )}

              {mode === 'pdf' && pdfMeta && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-sm text-emerald-400 flex items-center justify-between">
                  <span className="truncate font-semibold">Loaded: {pdfMeta.name}</span>
                  <span className="text-xs shrink-0 ml-2">{pdfMeta.totalPages} pages</span>
                </div>
              )}

              {/* Custom Reward Shop */}
              <div className="space-y-2.5 pt-2">
                <h3 className="text-xs font-bold uppercase tracking-widest opacity-70 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" /> 2. Your Custom Reward Shop
                </h3>
                <div className="flex flex-wrap gap-2">
                  {stats.customRewards.map((rw) => (
                    <span
                      key={rw.id}
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                      style={{
                        borderColor: 'var(--rg-border)',
                        backgroundColor: 'var(--rg-surface-muted)',
                      }}
                    >
                      <span>
                        {rw.title} · <strong className="text-amber-400">{rw.cost}c</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteCustomReward(rw.id)}
                        aria-label={`Remove ${rw.title}`}
                        className="opacity-60 hover:opacity-100 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddReward} className="flex gap-2">
                  <input
                    type="text"
                    value={newRewardTitle}
                    onChange={(e) => setNewRewardTitle(e.target.value)}
                    placeholder="Add custom reward (e.g. 20m gaming)"
                    className="flex-1 rounded-xl border px-3.5 py-2 text-sm"
                    style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                  />
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={newRewardCost}
                    onChange={(e) => setNewRewardCost(Number(e.target.value))}
                    className="w-20 rounded-xl border px-2.5 py-2 text-sm"
                    style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                    aria-label="Coin price"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-bold text-white cursor-pointer rg-gradient-btn"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </form>
              </div>
            </div>

            {/* Right 5 cols: Grand Reward + Stakes + Launch */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest opacity-70 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" /> 3. Grand Prize & Stakes
                </h2>

                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-80">
                    Grand Reward (200 Pages Complete)
                  </label>
                  <input
                    type="text"
                    value={grandReward}
                    onChange={(e) => setGrandReward(e.target.value)}
                    placeholder="e.g. Movie night + favorite takeout"
                    className="w-full rounded-xl border px-3.5 py-2 text-sm"
                    style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1 opacity-80">
                      Daily Deadline
                    </label>
                    <input
                      type="time"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-sm"
                      style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 opacity-80">
                      Streak Goal (days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={streakGoal}
                      onChange={(e) => setStreakGoal(Number(e.target.value))}
                      className="w-full rounded-xl border px-3 py-2 text-sm"
                      style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                    />
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-3.5 space-y-2"
                  style={{
                    borderColor: 'var(--rg-border)',
                    backgroundColor: 'var(--rg-surface-muted)',
                  }}
                >
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emailEnabled}
                      onChange={(e) => setEmailEnabled(e.target.checked)}
                      className="rounded"
                    />
                    <Mail className="w-3.5 h-3.5 text-indigo-400" />
                    Notify a friend if I miss my deadline
                  </label>
                  {emailEnabled && (
                    <input
                      type="email"
                      value={friendEmail}
                      onChange={(e) => setFriendEmail(e.target.value)}
                      placeholder="friend@example.com"
                      className="w-full rounded-xl border px-3 py-1.5 text-sm"
                      style={{ backgroundColor: 'var(--rg-bg)', borderColor: 'var(--rg-border)' }}
                    />
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleFinishSetup}
                disabled={loadingPdf}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-extrabold text-white transition cursor-pointer disabled:opacity-50 rg-gradient-btn"
              >
                <span>
                  {mode === 'physical'
                    ? 'Enter Focus Gate (Physical Book)'
                    : pdfMeta
                    ? 'Enter Focus Gate & Start Reading'
                    : 'Launch with Sample PDF'}
                </span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
