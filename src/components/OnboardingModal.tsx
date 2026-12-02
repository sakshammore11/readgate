import React, { useState } from 'react';
import {
  BookOpen,
  Upload,
  Sparkles,
  Trophy,
  Clock,
  Mail,
  Plus,
  BookMarked,
  ShieldCheck,
  Brain,
  Gift,
  ArrowRight,
  Flame,
  Zap,
  Check,
  X,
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

  const handleCardMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const pillars = [
    {
      icon: ShieldCheck,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/25',
      title: 'Anti-Skim Dwell Lock',
      subtitle: '220 WPM timer · Fullscreen & Tab Guard',
      detail:
        'Every page enforces a real reading timer with scroll-to-bottom verification. Leaving fullscreen or switching tabs >3 times rewinds 2 pages.',
    },
    {
      icon: Brain,
      color: 'text-violet-400',
      bg: 'bg-violet-500/10 border-violet-500/25',
      title: '10-Page Proof Checkpoints',
      subtitle: 'AI Quiz or Active Recall Summary',
      detail:
        'Every 10 pages, prove you read by passing a 3-question quiz (2/3 required) or completing an Active Reading summary + key sentence highlight.',
    },
    {
      icon: Gift,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/25',
      title: 'Mystery Box & Coin Shop',
      subtitle: '60% Common · 25% Uncommon · 12% Rare · 3% Jackpot',
      detail:
        'Earn coins on every passed checkpoint, unlock themes & ambient sounds at 50/100/200 pages, and redeem custom rewards you define.',
    },
  ];

  const isPhysicalActive = mode === 'physical';
  const isUploadActive = mode === 'pdf' && Boolean(pdfMeta && !pdfMeta.isSample);
  const isSampleActive = mode === 'pdf' && (!pdfMeta || pdfMeta.isSample);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      style={{ backgroundColor: 'var(--rg-bg)', color: 'var(--rg-text)' }}
    >
      {/* Masked subtle grid */}
      <div className="pointer-events-none fixed inset-0 rg-grid-masked" />

      {/* 12% ambient indigo-violet spotlight behind hero */}
      <div
        className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[820px] h-[420px] rounded-full blur-3xl opacity-[0.12]"
        style={{
          background: 'radial-gradient(circle, #6366F1 0%, #A855F7 50%, transparent 75%)',
        }}
      />

      {/* Floating Translucent Top Navbar */}
      <div className="sticky top-0 z-30 px-4 sm:px-8 pt-4">
        <nav
          className="max-w-6xl mx-auto h-13 px-4 rounded-2xl border flex items-center justify-between backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(17, 17, 22, 0.72)',
            borderColor: 'var(--rg-border)',
            boxShadow: 'inset 0 1px 0 var(--rg-highlight), 0 8px 24px -12px rgba(0,0,0,0.5)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-[10px] flex items-center justify-center text-white shadow-md"
              style={{ background: 'linear-gradient(135deg, #6366F1, #8B5cf6)' }}
            >
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-display text-base font-bold tracking-tight">ReadGate</span>
          </div>

          <div
            className="h-8 inline-flex items-center gap-2.5 rounded-full border px-3.5 text-xs font-mono font-medium tabular-nums"
            style={{
              backgroundColor: 'var(--rg-surface-muted)',
              borderColor: 'var(--rg-border)',
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              {stats.streak}d Streak
            </span>
            <span className="opacity-30">·</span>
            <span className="text-amber-400 font-semibold">{stats.coins} coins</span>
          </div>
        </nav>
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-8 pb-16 space-y-10">
        {/* Hero Section with generous vertical breathing room */}
        <section className="text-center max-w-3xl mx-auto pt-12 pb-6 sm:pt-16 sm:pb-8 space-y-6">
          {/* Eyebrow badge with delicate gradient border + inner shimmer */}
          <div className="inline-flex rounded-full p-[1px] bg-gradient-to-r from-indigo-500/40 via-violet-400/60 to-fuchsia-500/40 relative overflow-hidden">
            <div
              className="relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] overflow-hidden"
              style={{ backgroundColor: 'var(--rg-surface-elevated)' }}
            >
              <span
                className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer"
                aria-hidden="true"
              />
              <Zap className="w-3.5 h-3.5 text-violet-400" />
              <span>Deep Reading Focus OS · 200 Pages / Day</span>
            </div>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-extrabold leading-[1.06]">
            Read 200 pages a day.{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: 'linear-gradient(135deg, #818CF8 0%, #A855F7 55%, #EC4899 100%)',
              }}
            >
              Without drifting.
            </span>
          </h1>

          <p
            className="text-base sm:text-[17px] max-w-[58ch] mx-auto leading-[1.6]"
            style={{ color: '#A1A1AA' }}
          >
            A distraction-locked reading cockpit for both{' '}
            <strong className="text-white font-semibold">physical books</strong> and{' '}
            <strong className="text-white font-semibold">PDFs</strong>. Anti-skim timers keep you
            honest, 10-page checkpoints verify retention, and Mystery Boxes reward every milestone.
          </p>
        </section>

        {/* 3 Feature Cards with 24px padding + cursor-tracking radial hover glow */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pillars.map((p, idx) => {
            const Icon = p.icon;
            const active = activePillar === idx;
            return (
              <button
                key={p.title}
                type="button"
                onMouseMove={handleCardMouseMove}
                onClick={() => setActivePillar(idx as 0 | 1 | 2)}
                className={`group relative text-left rounded-[16px] p-6 rg-card-interactive rg-btn overflow-hidden cursor-pointer ${
                  active ? 'ring-1 ring-violet-500/60' : ''
                }`}
              >
                {/* Cursor-tracking hover glow */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{
                    background:
                      'radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(139, 92, 246, 0.14), transparent 70%)',
                  }}
                />
                <div className="relative flex items-center gap-3.5 mb-3.5">
                  <div className={`p-2.5 rounded-[10px] border ${p.bg}`}>
                    <Icon className={`w-5 h-5 ${p.color}`} />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm">{p.title}</h3>
                    <p className="text-[11px] font-medium text-zinc-400">{p.subtitle}</p>
                  </div>
                </div>
                <p className="relative text-xs leading-[1.6]" style={{ color: '#A1A1AA' }}>
                  {p.detail}
                </p>
              </button>
            );
          })}
        </section>

        {error && (
          <div className="rounded-[12px] bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400 text-center">
            {error}
          </div>
        )}

        {/* Main Setup Container (16px radius + 1px delicate gradient top border) */}
        <section className="rounded-[16px] rg-card relative overflow-hidden p-6 sm:p-8">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500/60 to-transparent" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left 7 cols */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400">
                  1. Choose Your Reading Format
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Physical Book */}
                  <button
                    type="button"
                    onClick={() => setMode('physical')}
                    className={`relative flex flex-col items-center justify-center gap-2 rounded-[12px] border p-4 text-center cursor-pointer rg-btn ${
                      isPhysicalActive
                        ? 'border-violet-500/80 bg-violet-500/[0.08] shadow-[0_0_24px_-6px_rgba(139,92,246,0.45)]'
                        : 'rg-card-interactive'
                    }`}
                  >
                    {isPhysicalActive && (
                      <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-violet-500 text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <BookMarked className="w-6 h-6 text-emerald-400" />
                    <span className="text-sm font-bold">Physical Book</span>
                    <span className="text-[11px] text-zinc-400">Book in your hands</span>
                  </button>

                  {/* Upload PDF */}
                  <label
                    className={`relative flex flex-col items-center justify-center gap-2 rounded-[12px] border p-4 text-center cursor-pointer rg-btn ${
                      isUploadActive
                        ? 'border-violet-500/80 bg-violet-500/[0.08] shadow-[0_0_24px_-6px_rgba(139,92,246,0.45)]'
                        : 'border-dashed rg-card-interactive'
                    }`}
                  >
                    {isUploadActive && (
                      <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-violet-500 text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <Upload className="w-6 h-6 text-indigo-400" />
                    <span className="text-sm font-bold">
                      {loadingPdf ? 'Loading...' : 'Upload PDF'}
                    </span>
                    <span className="text-[11px] text-zinc-400">Saved in IndexedDB</span>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  {/* Sample PDF */}
                  <button
                    type="button"
                    onClick={handleSample}
                    disabled={loadingPdf}
                    className={`relative flex flex-col items-center justify-center gap-2 rounded-[12px] border p-4 text-center cursor-pointer rg-btn ${
                      isSampleActive
                        ? 'border-violet-500/80 bg-violet-500/[0.08] shadow-[0_0_24px_-6px_rgba(139,92,246,0.45)]'
                        : 'rg-card-interactive'
                    }`}
                  >
                    {isSampleActive && (
                      <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-violet-500 text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <Sparkles className="w-6 h-6 text-amber-400" />
                    <span className="text-sm font-bold">Sample PDF</span>
                    <span className="text-[11px] text-zinc-400">220-page built-in</span>
                  </button>
                </div>

                {mode === 'physical' && (
                  <div
                    className="rounded-[12px] border p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
                    style={{
                      borderColor: 'var(--rg-border)',
                      backgroundColor: 'var(--rg-surface-card)',
                    }}
                  >
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                        Book Title
                      </label>
                      <input
                        type="text"
                        value={physicalTitle}
                        onChange={(e) => setPhysicalTitle(e.target.value)}
                        placeholder="e.g. Meditations, Atomic Habits..."
                        className="w-full rounded-[10px] border px-3.5 py-2 text-sm focus:ring-2 focus:ring-violet-500/40"
                        style={{
                          backgroundColor: 'var(--rg-bg)',
                          borderColor: 'var(--rg-border)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                        Start Page
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={physicalStartPage}
                        onChange={(e) => setPhysicalStartPage(Number(e.target.value))}
                        className="w-full rounded-[10px] border px-3.5 py-2 text-sm font-mono tabular-nums focus:ring-2 focus:ring-violet-500/40"
                        style={{
                          backgroundColor: 'var(--rg-bg)',
                          borderColor: 'var(--rg-border)',
                        }}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                        Seconds per Page (Anti-Skim Dwell)
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={180}
                        value={physicalSecPerPage}
                        onChange={(e) => setPhysicalSecPerPage(Number(e.target.value))}
                        className="w-full rounded-[10px] border px-3.5 py-2 text-sm font-mono tabular-nums focus:ring-2 focus:ring-violet-500/40"
                        style={{
                          backgroundColor: 'var(--rg-bg)',
                          borderColor: 'var(--rg-border)',
                        }}
                      />
                    </div>
                  </div>
                )}

                {mode === 'pdf' && pdfMeta && (
                  <div className="rounded-[10px] bg-emerald-500/10 border border-emerald-500/25 px-4 py-2.5 text-xs sm:text-sm text-emerald-400 flex items-center justify-between">
                    <span className="truncate font-semibold">Armed: {pdfMeta.name}</span>
                    <span className="font-mono text-xs shrink-0 ml-2 tabular-nums">
                      {pdfMeta.totalPages} pages
                    </span>
                  </div>
                )}
              </div>

              {/* Step 2: Custom Reward Shop */}
              <div className="space-y-3 pt-1">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" /> 2. Your Custom Reward Shop
                </h3>

                <div className="flex flex-wrap gap-2">
                  {stats.customRewards.map((rw) => (
                    <span
                      key={rw.id}
                      className="group inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition hover:border-white/20"
                      style={{
                        borderColor: 'var(--rg-border)',
                        backgroundColor: 'var(--rg-surface-card)',
                      }}
                    >
                      <span>{rw.title}</span>
                      <span className="font-mono text-[11px] font-semibold text-amber-400 tabular-nums">
                        {rw.cost}c
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteCustomReward(rw.id)}
                        aria-label={`Remove ${rw.title}`}
                        className="w-4 h-4 rounded-full inline-flex items-center justify-center opacity-0 group-hover:opacity-80 hover:!opacity-100 hover:bg-white/10 hover:text-red-400 transition-opacity cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Merged single unified input group */}
                <form
                  onSubmit={handleAddReward}
                  className="flex items-stretch rounded-[10px] border overflow-hidden focus-within:ring-2 focus-within:ring-violet-500/40 transition"
                  style={{
                    backgroundColor: 'var(--rg-bg)',
                    borderColor: 'var(--rg-border)',
                  }}
                >
                  <input
                    type="text"
                    value={newRewardTitle}
                    onChange={(e) => setNewRewardTitle(e.target.value)}
                    placeholder="Add custom reward (e.g. 20m gaming)"
                    className="flex-1 bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:shadow-none"
                  />
                  <div
                    className="flex items-center border-l px-2.5 gap-1"
                    style={{ borderColor: 'var(--rg-border)' }}
                  >
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={newRewardCost}
                      onChange={(e) => setNewRewardCost(Number(e.target.value))}
                      className="w-12 bg-transparent py-2 text-sm font-mono text-right tabular-nums focus:outline-none focus:shadow-none"
                      aria-label="Coin price"
                    />
                    <span className="text-[11px] font-mono text-amber-400">c</span>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-4 text-xs font-bold text-white cursor-pointer rg-gradient-btn border-l"
                    style={{ borderColor: 'var(--rg-border)' }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>
              </div>
            </div>

            {/* Right 5 cols: Grand Prize & Stakes */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-violet-400" /> 3. Grand Prize & Stakes
                </h2>

                <div>
                  <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                    Grand Reward (200 Pages Complete)
                  </label>
                  <input
                    type="text"
                    value={grandReward}
                    onChange={(e) => setGrandReward(e.target.value)}
                    placeholder="e.g. Movie night + favorite takeout"
                    className="w-full rounded-[10px] border px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-violet-500/40"
                    style={{
                      backgroundColor: 'var(--rg-bg)',
                      borderColor: 'var(--rg-border)',
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                      Daily Deadline
                    </label>
                    <div className="relative">
                      <Clock className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="time"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full rounded-[10px] border pl-9 pr-3 py-2 text-sm font-mono tabular-nums focus:ring-2 focus:ring-violet-500/40"
                        style={{
                          backgroundColor: 'var(--rg-bg)',
                          borderColor: 'var(--rg-border)',
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5 text-zinc-300">
                      Streak Goal (days)
                    </label>
                    <div className="relative">
                      <Flame className="w-3.5 h-3.5 text-orange-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={streakGoal}
                        onChange={(e) => setStreakGoal(Number(e.target.value))}
                        className="w-full rounded-[10px] border pl-9 pr-3 py-2 text-sm font-mono tabular-nums focus:ring-2 focus:ring-violet-500/40"
                        style={{
                          backgroundColor: 'var(--rg-bg)',
                          borderColor: 'var(--rg-border)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-[12px] border p-3.5 space-y-2.5"
                  style={{
                    borderColor: 'var(--rg-border)',
                    backgroundColor: 'var(--rg-surface-card)',
                  }}
                >
                  <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emailEnabled}
                      onChange={(e) => setEmailEnabled(e.target.checked)}
                      className="rounded accent-violet-500"
                    />
                    <Mail className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    <span>Notify a friend if I miss my deadline</span>
                  </label>
                  {emailEnabled && (
                    <input
                      type="email"
                      value={friendEmail}
                      onChange={(e) => setFriendEmail(e.target.value)}
                      placeholder="friend@example.com"
                      className="w-full rounded-[10px] border px-3 py-2 text-sm focus:ring-2 focus:ring-violet-500/40"
                      style={{
                        backgroundColor: 'var(--rg-bg)',
                        borderColor: 'var(--rg-border)',
                      }}
                    />
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleFinishSetup}
                disabled={loadingPdf}
                className="group relative overflow-hidden w-full inline-flex items-center justify-center gap-2 rounded-[10px] px-6 py-3.5 text-sm sm:text-base font-bold text-white cursor-pointer disabled:opacity-50 rg-gradient-btn rg-btn"
              >
                <span
                  className="pointer-events-none absolute inset-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-[350%] transition-transform duration-700"
                  aria-hidden="true"
                />
                <span>
                  {mode === 'physical'
                    ? 'Enter Focus Gate (Physical Book)'
                    : pdfMeta
                    ? 'Enter Focus Gate & Start Reading'
                    : 'Launch with Sample PDF'}
                </span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
