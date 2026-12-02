import { describe, it, expect } from 'vitest';
import {
  applyCoinPenalty,
  calculateCheckpointCoins,
  computeUnlockablesForPages,
  openMysteryBox,
  rollMysteryRarity,
} from '../lib/rewards';

describe('rewards & coin math', () => {
  it('follows weighted rarity thresholds (60% / 25% / 12% / 3%)', () => {
    expect(rollMysteryRarity(() => 0.0)).toBe('common');
    expect(rollMysteryRarity(() => 0.59)).toBe('common');
    expect(rollMysteryRarity(() => 0.6)).toBe('uncommon');
    expect(rollMysteryRarity(() => 0.84)).toBe('uncommon');
    expect(rollMysteryRarity(() => 0.85)).toBe('rare');
    expect(rollMysteryRarity(() => 0.96)).toBe('rare');
    expect(rollMysteryRarity(() => 0.97)).toBe('legendary');
    expect(rollMysteryRarity(() => 0.999)).toBe('legendary');
  });

  it('awards expected mystery drop contents per rarity', () => {
    const legendary = openMysteryBox(() => 0.98);
    expect(legendary.rarity).toBe('legendary');
    expect(legendary.coinsAwarded).toBe(50);
    expect(legendary.badgeAwarded).toBe('jackpot_legend');

    const rare = openMysteryBox(() => 0.9);
    expect(rare.rarity).toBe('rare');
    expect(rare.breakMinutesAwarded).toBe(5);
  });

  it('calculates checkpoint coins with perfect and speed bonuses', () => {
    expect(
      calculateCheckpointCoins({ isPerfectQuiz: false, withinExpectedTime: false }).total
    ).toBe(10);
    expect(
      calculateCheckpointCoins({ isPerfectQuiz: true, withinExpectedTime: false }).total
    ).toBe(15);
    expect(
      calculateCheckpointCoins({ isPerfectQuiz: true, withinExpectedTime: true }).total
    ).toBe(20);
  });

  it('deducts penalty coins without going below zero', () => {
    expect(applyCoinPenalty(12, 5)).toBe(7);
    expect(applyCoinPenalty(3, 5)).toBe(0);
    expect(applyCoinPenalty(0, 5)).toBe(0);
  });

  it('unlocks themes, fonts, and sounds at 50, 100, and 200 pages', () => {
    const at50 = computeUnlockablesForPages(50);
    expect(at50.themes).toContain('sepia');
    expect(at50.fonts).toContain('serif');

    const at100 = computeUnlockablesForPages(100);
    expect(at100.themes).toContain('midnight');
    expect(at100.sounds).toContain('rain');

    const at200 = computeUnlockablesForPages(200);
    expect(at200.themes).toContain('forest');
    expect(at200.sounds).toContain('cafe');
  });
});
