export type ThemeId = 'light' | 'dark' | 'sepia' | 'midnight' | 'forest';
export type FontId = 'sans' | 'serif' | 'mono';
export type AmbientSoundId = 'none' | 'lofi' | 'rain' | 'cafe';
export type ReadingMode = 'pdf' | 'physical';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export type BadgeId =
  | 'first_10'
  | 'perfect_quiz'
  | 'speed_reader'
  | 'streak_7'
  | 'comeback_kid'
  | 'jackpot_legend';

export type LevelName = 'Bookworm' | 'Page Turner' | 'Scholar' | 'Sage';

export interface CustomReward {
  id: string;
  title: string;
  cost: number;
}

export interface RedeemedReward {
  id: string;
  rewardId: string;
  title: string;
  cost: number;
  redeemedAt: string;
}

export interface MysteryDrop {
  rarity: Rarity;
  title: string;
  description: string;
  coinsAwarded: number;
  breakMinutesAwarded: number;
  badgeAwarded?: BadgeId;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ActiveReadingSubmission {
  summary: string;
  highlightedSentence: string;
}

export interface UserSettings {
  readingMode: ReadingMode;
  physicalBookTitle: string;
  physicalSecondsPerPage: number;
  theme: ThemeId;
  font: FontId;
  ambientSound: AmbientSoundId;
  muted: boolean;
  dailyDeadline: string; // HH:mm 24h format, e.g. "21:00"
  streakGoal: number;
  dailyBreakCapMinutes: number;
  grandRewardTitle: string;
  friendEmail: string;
  emailNotifyEnabled: boolean;
  onboardingCompleted: boolean;
}

export interface DailyProgress {
  dateKey: string; // YYYY-MM-DD local date
  pagesReadToday: number;
  unlockedPageInDoc: number; // highest page unlocked in current PDF (1-indexed)
  currentPageInDoc: number; // current page being viewed (1-indexed)
  passedCheckpoints: number[]; // e.g. [10, 20, 30]
  claimedCheckpoints: number[]; // anti-abuse: prevent double claim
  totalReadingSecondsToday: number;
  blockStartTimestamp: number; // ms timestamp when current 10-page block started
  breakMinutesUsedToday: number;
  sessionViolations: number; // fullscreen exits + tab switches in current session
  quizzesPassedToday: number;
  quizzesAttemptedToday: number;
  perfectQuizzesToday: number;
  coinsEarnedToday: number;
  completedToday: boolean;
  deadlineEmailSentForDate: string | null;
}

export interface LifetimeStats {
  coins: number;
  xp: number;
  streak: number;
  lastCompletedDate: string | null; // YYYY-MM-DD
  lastActiveDate: string | null; // YYYY-MM-DD
  totalPagesRead: number;
  totalReadingSeconds: number;
  totalQuizzesPassed: number;
  totalQuizzesAttempted: number;
  badges: BadgeId[];
  unlockedThemes: ThemeId[];
  unlockedFonts: FontId[];
  unlockedSounds: AmbientSoundId[];
  customRewards: CustomReward[];
  redeemedHistory: RedeemedReward[];
  breakTokens: number; // banked 5-min break tokens
  wasRewoundBefore: boolean;
}

export interface PdfMetadata {
  name: string;
  totalPages: number;
  isSample: boolean;
  uploadedAt: string;
}

export interface CheckpointState {
  active: boolean;
  blockEndPage: number; // 10, 20, 30... (in daily pages read)
  docStartPage: number;
  docEndPage: number;
  withinExpectedTime: boolean;
}
