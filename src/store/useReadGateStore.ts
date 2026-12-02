import { create } from 'zustand';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type {
  AmbientSoundId,
  BadgeId,
  CheckpointState,
  CustomReward,
  DailyProgress,
  LifetimeStats,
  MysteryDrop,
  PdfMetadata,
  ThemeId,
  UserSettings,
} from '../types';
import {
  DEFAULT_SETTINGS,
  loadDailyProgress,
  loadLifetimeStats,
  loadPdfFile,
  loadSettings,
  saveDailyProgress,
  saveLifetimeStats,
  savePdfFile,
  saveSettings,
} from '../lib/storage';
import {
  fetchSamplePdfBuffer,
  loadPdfFromBuffer,
} from '../lib/pdfService';
import {
  advancePageProgress,
  applyRewindPenalty,
  CHECKPOINT_INTERVAL,
  createInitialDailyProgress,
  DAILY_GOAL_PAGES,
  getLocalDateKey,
  MAX_SESSION_VIOLATIONS,
  rewindFailedCheckpointBlock,
  rolloverDailyProgressIfNeeded,
} from '../lib/progress';
import {
  applyCoinPenalty,
  calculateCheckpointCoins,
  computeUnlockablesForPages,
  createInitialLifetimeStats,
  openMysteryBox,
} from '../lib/rewards';
import { evaluateStreakOnLoad, updateStreakOnCompletion } from '../lib/streaks';
import { playCelebrationSound, playWarningSound, setAmbientSound } from '../lib/audio';

export interface MilestoneToastData {
  id: number;
  title: string;
  subtitle?: string;
  coinDelta?: number;
  tone: 'violet' | 'emerald' | 'amber';
}

export interface RewardModalData {
  checkpointPage: number;
  score: number;
  totalQuestions: number;
  coinBreakdown: {
    base: number;
    perfectBonus: number;
    speedBonus: number;
    total: number;
  };
  mysteryDrop: MysteryDrop;
  newlyUnlockedBadges: BadgeId[];
}

interface ReadGateState {
  initialized: boolean;
  loadingPdf: boolean;
  pdfDoc: PDFDocumentProxy | null;
  pdfMeta: PdfMetadata | null;
  settings: UserSettings;
  daily: DailyProgress;
  stats: LifetimeStats;

  checkpoint: CheckpointState | null;
  rewardModal: RewardModalData | null;
  breakRemainingSeconds: number;
  breakActive: boolean;
  warningBanner: string | null;
  sidePanelOpen: boolean;
  toast: MilestoneToastData | null;

  initApp: () => Promise<void>;
  uploadPdf: (file: File) => Promise<void>;
  useSamplePdf: () => Promise<void>;
  usePhysicalBook: (title: string, startPage: number, secondsPerPage: number) => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => void;
  cycleTheme: () => void;
  toggleMute: () => void;

  goToPreviousPage: () => void;
  jumpToPage: (page: number) => void;
  completeCurrentPage: () => void;
  addReadingSecond: () => void;

  recordViolation: (reason: 'fullscreen' | 'tab') => void;
  dismissWarning: () => void;

  passCheckpointQuiz: (score: number, totalQuestions: number) => void;
  failCheckpointQuiz: () => void;
  closeRewardModal: () => void;

  addCustomReward: (title: string, cost: number) => void;
  updateCustomReward: (id: string, title: string, cost: number) => void;
  deleteCustomReward: (id: string) => void;
  redeemCustomReward: (id: string) => boolean;

  startBreak: (minutes?: number) => boolean;
  tickBreakSecond: () => void;
  endBreak: () => void;

  setSidePanelOpen: (open: boolean) => void;
  toggleSidePanel: () => void;
  reopenLaunchpad: () => void;
  dismissToast: () => void;
  markDeadlineEmailSent: () => void;
}

export const useReadGateStore = create<ReadGateState>((set, get) => ({
  initialized: false,
  loadingPdf: false,
  pdfDoc: null,
  pdfMeta: null,
  settings: DEFAULT_SETTINGS,
  daily: createInitialDailyProgress(),
  stats: createInitialLifetimeStats(),

  checkpoint: null,
  rewardModal: null,
  breakRemainingSeconds: 0,
  breakActive: false,
  warningBanner: null,
  sidePanelOpen: false,
  toast: null,

  initApp: async () => {
    if (typeof window !== 'undefined' && window.location.search.includes('reset=1')) {
      localStorage.removeItem('readgate_settings_v1');
      await new Promise<void>((resolve) => {
        const req = indexedDB.deleteDatabase('readgate_db');
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
      window.history.replaceState({}, '', '/');
    }

    const settings = loadSettings();
    const todayKey = getLocalDateKey();

    const [savedDaily, savedStats, savedPdf] = await Promise.all([
      loadDailyProgress(),
      loadLifetimeStats(),
      loadPdfFile(),
    ]);

    const daily = rolloverDailyProgressIfNeeded(savedDaily, todayKey);
    // Reset session violations on fresh app open
    daily.sessionViolations = 0;

    let stats = savedStats ?? createInitialLifetimeStats();
    stats = {
      ...createInitialLifetimeStats(),
      ...stats,
      streak: evaluateStreakOnLoad(stats.streak, stats.lastCompletedDate, todayKey),
    };

    const unlockables = computeUnlockablesForPages(stats.totalPagesRead);
    stats.unlockedThemes = unlockables.themes;
    stats.unlockedFonts = unlockables.fonts;
    stats.unlockedSounds = unlockables.sounds;

    let pdfDoc: PDFDocumentProxy | null = null;
    let pdfMeta: PdfMetadata | null = null;

    if (savedPdf) {
      try {
        pdfDoc = await loadPdfFromBuffer(savedPdf.buffer);
        pdfMeta = savedPdf.metadata;
        // Clamp page bounds if PDF changed
        daily.currentPageInDoc = Math.min(Math.max(1, daily.currentPageInDoc), pdfDoc.numPages);
        daily.unlockedPageInDoc = Math.min(Math.max(1, daily.unlockedPageInDoc), pdfDoc.numPages);
      } catch {
        pdfDoc = null;
        pdfMeta = null;
      }
    }

    await Promise.all([saveDailyProgress(daily), saveLifetimeStats(stats)]);

    document.documentElement.setAttribute('data-theme', settings.theme);

    set({
      initialized: true,
      settings,
      daily,
      stats,
      pdfDoc,
      pdfMeta,
    });
  },

  uploadPdf: async (file: File) => {
    set({ loadingPdf: true });
    try {
      const buffer = await file.arrayBuffer();
      const pdfDoc = await loadPdfFromBuffer(buffer);
      const pdfMeta: PdfMetadata = {
        name: file.name,
        totalPages: pdfDoc.numPages,
        isSample: false,
        uploadedAt: new Date().toISOString(),
      };
      await savePdfFile(buffer, pdfMeta);

      const daily = {
        ...get().daily,
        currentPageInDoc: 1,
        unlockedPageInDoc: 1,
        blockStartTimestamp: Date.now(),
      };
      await saveDailyProgress(daily);
      get().updateSettings({ readingMode: 'pdf' });

      set({ pdfDoc, pdfMeta, daily, loadingPdf: false });
    } catch (err) {
      set({ loadingPdf: false });
      throw err;
    }
  },

  useSamplePdf: async () => {
    set({ loadingPdf: true });
    try {
      const buffer = await fetchSamplePdfBuffer();
      const pdfDoc = await loadPdfFromBuffer(buffer);
      const pdfMeta: PdfMetadata = {
        name: 'ReadGate Sample: The Architecture of Deep Attention',
        totalPages: pdfDoc.numPages,
        isSample: true,
        uploadedAt: new Date().toISOString(),
      };
      await savePdfFile(buffer, pdfMeta);

      const daily = {
        ...get().daily,
        currentPageInDoc: 1,
        unlockedPageInDoc: 1,
        blockStartTimestamp: Date.now(),
      };
      await saveDailyProgress(daily);
      get().updateSettings({ readingMode: 'pdf' });

      set({ pdfDoc, pdfMeta, daily, loadingPdf: false });
    } catch (err) {
      set({ loadingPdf: false });
      throw err;
    }
  },

  usePhysicalBook: async (title: string, startPage: number, secondsPerPage: number) => {
    const safeStart = Math.max(1, Math.round(startPage) || 1);
    const safeSec = Math.max(10, Math.round(secondsPerPage) || 30);
    const cleanTitle = title.trim() || 'My Physical Book';

    const daily = {
      ...get().daily,
      currentPageInDoc: safeStart,
      unlockedPageInDoc: safeStart,
      blockStartTimestamp: Date.now(),
    };
    await saveDailyProgress(daily);
    get().updateSettings({
      readingMode: 'physical',
      physicalBookTitle: cleanTitle,
      physicalSecondsPerPage: safeSec,
    });
    set({ daily });
  },

  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    saveSettings(next);
    document.documentElement.setAttribute('data-theme', next.theme);
    if (partial.ambientSound !== undefined || partial.muted !== undefined) {
      setAmbientSound(next.ambientSound, next.muted);
    }
    set({ settings: next });
  },

  cycleTheme: () => {
    const { settings, stats, updateSettings } = get();
    const available: ThemeId[] = stats.unlockedThemes;
    const idx = available.indexOf(settings.theme);
    const nextTheme = available[(idx + 1) % available.length] ?? 'light';
    updateSettings({ theme: nextTheme });
  },

  toggleMute: () => {
    const { settings, updateSettings } = get();
    updateSettings({ muted: !settings.muted });
  },

  goToPreviousPage: () => {
    const { daily } = get();
    if (daily.currentPageInDoc <= 1) return;
    const next = { ...daily, currentPageInDoc: daily.currentPageInDoc - 1 };
    saveDailyProgress(next);
    set({ daily: next });
  },

  jumpToPage: (page: number) => {
    const { daily, pdfDoc } = get();
    if (!pdfDoc) return;
    if (page < 1 || page > Math.min(daily.unlockedPageInDoc, pdfDoc.numPages)) {
      return;
    }
    const next = { ...daily, currentPageInDoc: page };
    saveDailyProgress(next);
    set({ daily: next });
  },

  addReadingSecond: () => {
    const { daily, stats } = get();
    const nextDaily = {
      ...daily,
      totalReadingSecondsToday: daily.totalReadingSecondsToday + 1,
    };
    const nextStats = {
      ...stats,
      totalReadingSeconds: stats.totalReadingSeconds + 1,
    };
    // Persist every 10 seconds to reduce IDB writes
    if (nextDaily.totalReadingSecondsToday % 10 === 0) {
      saveDailyProgress(nextDaily);
      saveLifetimeStats(nextStats);
    }
    set({ daily: nextDaily, stats: nextStats });
  },

  completeCurrentPage: () => {
    const { daily, stats, pdfDoc, settings } = get();
    const isPhysical = settings.readingMode === 'physical';
    if (!isPhysical && !pdfDoc) return;

    const totalDocPages = isPhysical ? 99999 : pdfDoc!.numPages;
    const isViewingPrevious = daily.currentPageInDoc < daily.unlockedPageInDoc;
    const { nextProgress, triggeredCheckpoint, reachedDailyGoal } = advancePageProgress(
      daily,
      totalDocPages
    );

    let nextStats = { ...stats };
    if (!isViewingPrevious) {
      nextStats.totalPagesRead += 1;
      nextStats.xp += 10;
      const unlockables = computeUnlockablesForPages(nextStats.totalPagesRead);
      nextStats.unlockedThemes = unlockables.themes;
      nextStats.unlockedFonts = unlockables.fonts;
      nextStats.unlockedSounds = unlockables.sounds;
    }

    let checkpoint: CheckpointState | null = null;
    if (triggeredCheckpoint !== null) {
      // Expected time for 10 pages at ~220 wpm (~30-45s/page => ~8 minutes max expected)
      const elapsedBlockSec = (Date.now() - daily.blockStartTimestamp) / 1000;
      const withinExpectedTime = elapsedBlockSec <= 10 * 60;
      const docEnd = daily.currentPageInDoc;
      const docStart = Math.max(1, docEnd - (CHECKPOINT_INTERVAL - 1));
      checkpoint = {
        active: true,
        blockEndPage: triggeredCheckpoint,
        docStartPage: docStart,
        docEndPage: docEnd,
        withinExpectedTime,
      };
    }

    if (reachedDailyGoal) {
      const streakRes = updateStreakOnCompletion(
        nextStats.streak,
        nextStats.lastCompletedDate,
        daily.dateKey
      );
      nextStats.streak = streakRes.streak;
      nextStats.lastCompletedDate = streakRes.lastCompletedDate;
      if (nextStats.streak >= 7 && !nextStats.badges.includes('streak_7')) {
        nextStats.badges = [...nextStats.badges, 'streak_7'];
      }
      playCelebrationSound(settings.muted);
    }

    saveDailyProgress(nextProgress);
    saveLifetimeStats(nextStats);

    let nextToast: MilestoneToastData | null = get().toast;
    if (!isViewingPrevious && triggeredCheckpoint === null && !reachedDailyGoal) {
      const inBlock = nextProgress.pagesReadToday % CHECKPOINT_INTERVAL || CHECKPOINT_INTERVAL;
      nextToast = {
        id: Date.now(),
        title: `Page ${nextProgress.pagesReadToday} logged`,
        subtitle: `${inBlock}/10 toward next checkpoint`,
        tone: 'violet',
      };
    } else if (reachedDailyGoal) {
      nextToast = {
        id: Date.now(),
        title: '200 Pages Complete!',
        subtitle: 'Daily gate unlocked',
        tone: 'emerald',
      };
    }

    set({ daily: nextProgress, stats: nextStats, checkpoint, toast: nextToast });
  },

  recordViolation: (reason) => {
    const { daily, stats, pdfDoc, settings } = get();
    if (daily.completedToday) return;

    const nextViolations = daily.sessionViolations + 1;
    let nextDaily: DailyProgress = {
      ...daily,
      sessionViolations: nextViolations,
    };
    let nextStats = { ...stats };
    let warning = '';

    if (nextViolations > MAX_SESSION_VIOLATIONS) {
      nextDaily = applyRewindPenalty(nextDaily, 2, pdfDoc?.numPages ?? 220);
      nextStats = {
        ...nextStats,
        coins: applyCoinPenalty(nextStats.coins, 5),
        wasRewoundBefore: true,
      };
      warning = `Focus violation #${nextViolations} (${
        reason === 'fullscreen' ? 'exited fullscreen' : 'switched tabs'
      }): Rewound 2 pages and deducted 5 coins.`;
      playWarningSound(settings.muted);
    } else {
      warning = `Warning (${nextViolations}/${MAX_SESSION_VIOLATIONS}): Stay in fullscreen and keep this tab active. Exceeding ${MAX_SESSION_VIOLATIONS} rewinds 2 pages & deducts 5 coins.`;
    }

    saveDailyProgress(nextDaily);
    saveLifetimeStats(nextStats);
    set({ daily: nextDaily, stats: nextStats, warningBanner: warning });
  },

  dismissWarning: () => set({ warningBanner: null }),

  passCheckpointQuiz: (score, totalQuestions) => {
    const { daily, stats, checkpoint, settings } = get();
    if (!checkpoint) return;

    // Anti-abuse: prevent double claim
    if (daily.claimedCheckpoints.includes(checkpoint.blockEndPage)) {
      set({ checkpoint: null });
      return;
    }

    const isPerfectQuiz = score >= totalQuestions;
    const coinBreakdown = calculateCheckpointCoins({
      isPerfectQuiz,
      withinExpectedTime: checkpoint.withinExpectedTime,
    });

    const mysteryDrop = openMysteryBox();
    const totalCoinsEarned = coinBreakdown.total + mysteryDrop.coinsAwarded;

    const newlyUnlockedBadges: BadgeId[] = [];
    const nextBadges = [...stats.badges];
    const grantBadge = (id: BadgeId) => {
      if (!nextBadges.includes(id)) {
        nextBadges.push(id);
        newlyUnlockedBadges.push(id);
      }
    };

    if (checkpoint.blockEndPage >= 10) grantBadge('first_10');
    if (isPerfectQuiz) grantBadge('perfect_quiz');
    if (checkpoint.withinExpectedTime) grantBadge('speed_reader');
    if (stats.wasRewoundBefore) grantBadge('comeback_kid');
    if (mysteryDrop.badgeAwarded) grantBadge(mysteryDrop.badgeAwarded);

    const reachedGoal = daily.pagesReadToday >= DAILY_GOAL_PAGES;

    let nextStreak = stats.streak;
    let nextLastCompleted = stats.lastCompletedDate;
    if (reachedGoal) {
      const streakRes = updateStreakOnCompletion(
        stats.streak,
        stats.lastCompletedDate,
        daily.dateKey
      );
      nextStreak = streakRes.streak;
      nextLastCompleted = streakRes.lastCompletedDate;
      if (nextStreak >= 7) grantBadge('streak_7');
    }

    const nextDaily: DailyProgress = {
      ...daily,
      passedCheckpoints: [...daily.passedCheckpoints, checkpoint.blockEndPage],
      claimedCheckpoints: [...daily.claimedCheckpoints, checkpoint.blockEndPage],
      blockStartTimestamp: Date.now(),
      quizzesPassedToday: daily.quizzesPassedToday + 1,
      quizzesAttemptedToday: daily.quizzesAttemptedToday + 1,
      perfectQuizzesToday: daily.perfectQuizzesToday + (isPerfectQuiz ? 1 : 0),
      coinsEarnedToday: daily.coinsEarnedToday + totalCoinsEarned,
      completedToday: reachedGoal || daily.completedToday,
    };

    const nextStats: LifetimeStats = {
      ...stats,
      coins: stats.coins + totalCoinsEarned,
      xp: stats.xp + 50 + (isPerfectQuiz ? 25 : 0),
      totalQuizzesPassed: stats.totalQuizzesPassed + 1,
      totalQuizzesAttempted: stats.totalQuizzesAttempted + 1,
      badges: nextBadges,
      breakTokens: stats.breakTokens + (mysteryDrop.breakMinutesAwarded > 0 ? 1 : 0),
      streak: nextStreak,
      lastCompletedDate: nextLastCompleted,
    };

    playCelebrationSound(settings.muted);
    saveDailyProgress(nextDaily);
    saveLifetimeStats(nextStats);

    set({
      daily: nextDaily,
      stats: nextStats,
      checkpoint: null,
      toast: {
        id: Date.now(),
        title: `Checkpoint ${checkpoint.blockEndPage} Passed`,
        subtitle: mysteryDrop.title,
        coinDelta: totalCoinsEarned,
        tone: 'emerald',
      },
      rewardModal: {
        checkpointPage: checkpoint.blockEndPage,
        score,
        totalQuestions,
        coinBreakdown,
        mysteryDrop,
        newlyUnlockedBadges,
      },
    });
  },

  failCheckpointQuiz: () => {
    const { daily, stats, checkpoint, pdfDoc, settings } = get();
    if (!checkpoint) return;

    const rewound = rewindFailedCheckpointBlock(
      daily,
      checkpoint.blockEndPage,
      pdfDoc?.numPages ?? 220
    );
    rewound.quizzesAttemptedToday += 1;

    const nextStats: LifetimeStats = {
      ...stats,
      totalQuizzesAttempted: stats.totalQuizzesAttempted + 1,
      wasRewoundBefore: true,
    };

    playWarningSound(settings.muted);
    saveDailyProgress(rewound);
    saveLifetimeStats(nextStats);

    set({
      daily: rewound,
      stats: nextStats,
      checkpoint: null,
      warningBanner: `Quiz failed (< 2/3). Rewound to page ${rewound.pagesReadToday + 1} of this block — re-read these 10 pages to unlock a fresh quiz.`,
    });
  },

  closeRewardModal: () => set({ rewardModal: null }),

  addCustomReward: (title, cost) => {
    const { stats } = get();
    const item: CustomReward = {
      id: `rw_${Date.now()}`,
      title: title.trim(),
      cost: Math.max(1, Math.round(cost)),
    };
    const next = { ...stats, customRewards: [...stats.customRewards, item] };
    saveLifetimeStats(next);
    set({ stats: next });
  },

  updateCustomReward: (id, title, cost) => {
    const { stats } = get();
    const next = {
      ...stats,
      customRewards: stats.customRewards.map((r) =>
        r.id === id ? { ...r, title: title.trim(), cost: Math.max(1, Math.round(cost)) } : r
      ),
    };
    saveLifetimeStats(next);
    set({ stats: next });
  },

  deleteCustomReward: (id) => {
    const { stats } = get();
    const next = {
      ...stats,
      customRewards: stats.customRewards.filter((r) => r.id !== id),
    };
    saveLifetimeStats(next);
    set({ stats: next });
  },

  redeemCustomReward: (id) => {
    const { stats } = get();
    const reward = stats.customRewards.find((r) => r.id === id);
    if (!reward || stats.coins < reward.cost) return false;

    const next: LifetimeStats = {
      ...stats,
      coins: stats.coins - reward.cost,
      redeemedHistory: [
        {
          id: `red_${Date.now()}`,
          rewardId: reward.id,
          title: reward.title,
          cost: reward.cost,
          redeemedAt: new Date().toISOString(),
        },
        ...stats.redeemedHistory,
      ],
    };
    saveLifetimeStats(next);
    set({
      stats: next,
      toast: {
        id: Date.now(),
        title: `Redeemed: ${reward.title}`,
        subtitle: 'Enjoy your reward!',
        coinDelta: -reward.cost,
        tone: 'amber',
      },
    });
    return true;
  },

  startBreak: (minutes = 5) => {
    const { daily, stats, settings } = get();
    if (stats.breakTokens <= 0) return false;
    if (daily.breakMinutesUsedToday + minutes > settings.dailyBreakCapMinutes) {
      set({
        warningBanner: `Daily break cap reached (${settings.dailyBreakCapMinutes} min max/day).`,
      });
      return false;
    }

    const nextDaily = {
      ...daily,
      breakMinutesUsedToday: daily.breakMinutesUsedToday + minutes,
    };
    const nextStats = {
      ...stats,
      breakTokens: stats.breakTokens - 1,
    };
    saveDailyProgress(nextDaily);
    saveLifetimeStats(nextStats);
    set({
      daily: nextDaily,
      stats: nextStats,
      breakActive: true,
      breakRemainingSeconds: minutes * 60,
    });
    return true;
  },

  tickBreakSecond: () => {
    const { breakRemainingSeconds, breakActive } = get();
    if (!breakActive) return;
    if (breakRemainingSeconds <= 1) {
      set({ breakActive: false, breakRemainingSeconds: 0 });
    } else {
      set({ breakRemainingSeconds: breakRemainingSeconds - 1 });
    }
  },

  endBreak: () => set({ breakActive: false, breakRemainingSeconds: 0 }),

  setSidePanelOpen: (open) => set({ sidePanelOpen: open }),

  toggleSidePanel: () => set({ sidePanelOpen: !get().sidePanelOpen }),

  reopenLaunchpad: () => {
    get().updateSettings({ onboardingCompleted: false });
  },

  dismissToast: () => set({ toast: null }),

  markDeadlineEmailSent: () => {
    const { daily } = get();
    const next = { ...daily, deadlineEmailSentForDate: daily.dateKey };
    saveDailyProgress(next);
    set({ daily: next });
  },
}));

export function isSoundUnlocked(sound: AmbientSoundId, stats: LifetimeStats): boolean {
  return stats.unlockedSounds.includes(sound);
}
