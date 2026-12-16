import { describe, expect, it } from 'vitest';
import {
  awardSpeciesMastery,
  evaluateAchievements,
  getDailyChallengeInfo,
  getMetaSkillBonuses,
  getRunDifficultyEnemyMult,
  purchaseSkillNode,
  recordRunHistory,
} from '../../data/metaProgression';
import { createDefaultMetaSave } from '../../services/storage';
import { buyShopItem, createNewRun, generateEncounter } from '../runEngine';
import { BIOMES } from '../../data/biomes';
import { SeededRng } from '../prng';

const starter = {
  speciesId: 6,
  shiny: false,
  natureId: 'timid',
  abilityId: 'blaze',
  gender: 'M' as const,
  passiveUnlocked: false,
};

describe('v1.3.0 Meta-Progression & Replayability (HYP-116, 185-190, 197, 229, 232, 234, 235)', () => {
  it('purchases Skill Tree nodes with Meta Shards and computes cumulative bonuses', () => {
    let meta = createDefaultMetaSave();
    meta.metaShards = 100;
    const upgraded = purchaseSkillNode(meta, 'start_gold');
    expect(upgraded).not.toBeNull();
    expect(upgraded!.metaShards).toBe(85);
    expect(getMetaSkillBonuses(upgraded!).startGoldBonus).toBe(100);
  });

  it('scales enemy stats across Difficulty, Ascension, and Corrupted World', () => {
    expect(getRunDifficultyEnemyMult({ difficulty: 'story' })).toBeLessThan(1);
    expect(getRunDifficultyEnemyMult({ difficulty: 'master', ascensionLevel: 5, corruptedWorld: true })).toBeGreaterThan(1.6);
  });

  it('generates deterministic Daily Challenge seeds and enforces no_shop_heal modifier', () => {
    const d1 = getDailyChallengeInfo(new Date('2026-12-16T00:00:00Z'));
    const d2 = getDailyChallengeInfo(new Date('2026-12-16T23:59:59Z'));
    expect(d1.seed).toBe(d2.seed);
    expect(d1.dateKey).toBe('2026-12-16');

    const run = createNewRun([starter], 'classic', d1.seed, {
      runConfig: { modifiers: ['no_shop_heal'] },
    });
    run.party[0].hp = 5;
    const shopRes = buyShopItem(run, 'potion', 0);
    expect(shopRes.ok).toBe(false);
  });

  it('spawns Apex Endless Milestone Bosses every 50 waves beyond Wave 200', () => {
    const rng = new SeededRng(23401);
    const enc = generateEncounter(250, BIOMES.space, rng, false);
    expect(enc.type).toBe('boss');
    expect(enc.enemies[0].isBoss).toBe(true);
    expect(enc.enemies[0].nickname).toContain('Apex');
    expect(enc.enemies[0].bossShields).toBeGreaterThanOrEqual(5);
  });

  it('tracks Species Mastery, Run History, and evaluates Achievements idempotently', () => {
    let meta = createDefaultMetaSave();
    meta.highestWaveClassic = 200;
    meta.classicClears = 1;
    meta = awardSpeciesMastery(meta, [6], 350);
    expect(meta.speciesMastery![6].rank).toBe(3);

    const run = createNewRun([starter], 'classic', 18901);
    run.wave = 200;
    meta = recordRunHistory(meta, run, 'victory');
    meta = recordRunHistory(meta, run, 'victory'); // idempotent
    expect(meta.runHistory!.length).toBe(1);

    const eval1 = evaluateAchievements(meta, run);
    expect(eval1.newlyUnlocked.some((a) => a.id === 'classic_clear')).toBe(true);
    expect(eval1.newlyUnlocked.some((a) => a.id === 'mastery_rank_3')).toBe(true);
    const eval2 = evaluateAchievements(eval1.meta, run);
    expect(eval2.newlyUnlocked.length).toBe(0);
  });
});
