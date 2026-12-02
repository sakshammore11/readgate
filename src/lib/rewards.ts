import type {
  AmbientSoundId,
  BadgeId,
  FontId,
  LevelName,
  LifetimeStats,
  MysteryDrop,
  Rarity,
  ThemeId,
} from '../types';

export const BASE_CHECKPOINT_COINS = 10;
export const PERFECT_QUIZ_BONUS_COINS = 5;
export const EXPECTED_TIME_BONUS_COINS = 5;
export const REWIND_COIN_PENALTY = 5;

const QUOTES_AND_FACTS = [
  '“A reader lives a thousand lives before he dies.” — George R.R. Martin',
  'Fun fact: Deep reading strengthens white-matter connectivity in the brain.',
  '“Reading is to the mind what exercise is to the body.” — Joseph Addison',
  'Fun fact: Reading for just 6 minutes can reduce stress levels by up to 68%.',
  '“Once you learn to read, you will be forever free.” — Frederick Douglass',
  'Fun fact: Handwriting or summarizing what you read boosts recall by over 30%.',
];

export const BADGE_META: Record<BadgeId, { label: string; description: string }> = {
  first_10: { label: 'First 10', description: 'Passed your first 10-page checkpoint' },
  perfect_quiz: { label: 'Perfect Quiz', description: 'Scored 3/3 on a checkpoint quiz' },
  speed_reader: { label: 'Speed Reader', description: 'Finished a 10-page block within expected time' },
  streak_7: { label: '7-Day Streak', description: 'Completed 200 pages for 7 days in a row' },
  comeback_kid: { label: 'Comeback Kid', description: 'Recovered and passed after a rewind' },
  jackpot_legend: { label: 'Jackpot Legend', description: 'Pulled a Legendary Mystery Box drop' },
};

export function rollMysteryRarity(rng: () => number = Math.random): Rarity {
  const roll = rng();
  if (roll < 0.6) return 'common';
  if (roll < 0.85) return 'uncommon';
  if (roll < 0.97) return 'rare';
  return 'legendary';
}

export function openMysteryBox(rng: () => number = Math.random): MysteryDrop {
  const rarity = rollMysteryRarity(rng);

  if (rarity === 'common') {
    const idx = Math.floor(rng() * QUOTES_AND_FACTS.length);
    return {
      rarity,
      title: 'Reader’s Insight',
      description: QUOTES_AND_FACTS[idx],
      coinsAwarded: 0,
      breakMinutesAwarded: 0,
    };
  }

  if (rarity === 'uncommon') {
    const bonus = 5 + Math.floor(rng() * 11); // 5 to 15 inclusive
    return {
      rarity,
      title: `Bonus Stash (+${bonus} Coins)`,
      description: 'Extra coins added straight to your reward shop balance.',
      coinsAwarded: bonus,
      breakMinutesAwarded: 0,
    };
  }

  if (rarity === 'rare') {
    return {
      rarity,
      title: '5-Minute Guilt-Free Break Token',
      description: 'Redeem anytime from the sidebar for an uninterrupted 5-minute break.',
      coinsAwarded: 0,
      breakMinutesAwarded: 5,
    };
  }

  return {
    rarity: 'legendary',
    title: 'JACKPOT! +50 Coins & Special Badge',
    description: 'Ultra-rare 3% drop! You unlocked 50 bonus coins and the Jackpot Legend badge.',
    coinsAwarded: 50,
    breakMinutesAwarded: 0,
    badgeAwarded: 'jackpot_legend',
  };
}

export function calculateCheckpointCoins(opts: {
  isPerfectQuiz: boolean;
  withinExpectedTime: boolean;
}): {
  base: number;
  perfectBonus: number;
  speedBonus: number;
  total: number;
} {
  const base = BASE_CHECKPOINT_COINS;
  const perfectBonus = opts.isPerfectQuiz ? PERFECT_QUIZ_BONUS_COINS : 0;
  const speedBonus = opts.withinExpectedTime ? EXPECTED_TIME_BONUS_COINS : 0;
  return {
    base,
    perfectBonus,
    speedBonus,
    total: base + perfectBonus + speedBonus,
  };
}

export function applyCoinPenalty(currentCoins: number, penalty = REWIND_COIN_PENALTY): number {
  return Math.max(0, currentCoins - penalty);
}

export function getLevelFromXp(xp: number): {
  level: LevelName;
  levelNumber: number;
  nextThreshold: number;
  progressPercent: number;
} {
  if (xp < 150) {
    return {
      level: 'Bookworm',
      levelNumber: 1,
      nextThreshold: 150,
      progressPercent: Math.min(100, Math.round((xp / 150) * 100)),
    };
  }
  if (xp < 400) {
    return {
      level: 'Page Turner',
      levelNumber: 2,
      nextThreshold: 400,
      progressPercent: Math.min(100, Math.round(((xp - 150) / 250) * 100)),
    };
  }
  if (xp < 800) {
    return {
      level: 'Scholar',
      levelNumber: 3,
      nextThreshold: 800,
      progressPercent: Math.min(100, Math.round(((xp - 400) / 400) * 100)),
    };
  }
  return {
    level: 'Sage',
    levelNumber: 4,
    nextThreshold: 800,
    progressPercent: 100,
  };
}

export function computeUnlockablesForPages(totalPagesRead: number): {
  themes: ThemeId[];
  fonts: FontId[];
  sounds: AmbientSoundId[];
} {
  const themes: ThemeId[] = ['light', 'dark'];
  const fonts: FontId[] = ['sans'];
  const sounds: AmbientSoundId[] = ['none', 'lofi'];

  if (totalPagesRead >= 50) {
    themes.push('sepia');
    fonts.push('serif');
  }
  if (totalPagesRead >= 100) {
    themes.push('midnight');
    fonts.push('mono');
    sounds.push('rain');
  }
  if (totalPagesRead >= 200) {
    themes.push('forest');
    sounds.push('cafe');
  }

  return { themes, fonts, sounds };
}

export function createInitialLifetimeStats(): LifetimeStats {
  return {
    coins: 0,
    xp: 0,
    streak: 0,
    lastCompletedDate: null,
    lastActiveDate: null,
    totalPagesRead: 0,
    totalReadingSeconds: 0,
    totalQuizzesPassed: 0,
    totalQuizzesAttempted: 0,
    badges: [],
    unlockedThemes: ['light', 'dark'],
    unlockedFonts: ['sans'],
    unlockedSounds: ['none', 'lofi'],
    customRewards: [
      { id: 'r1', title: 'Chai break', cost: 15 },
      { id: 'r2', title: '15 min YouTube', cost: 30 },
      { id: 'r3', title: 'One episode', cost: 60 },
    ],
    redeemedHistory: [],
    breakTokens: 0,
    wasRewoundBefore: false,
  };
}
