import {
  AchievementUnlock,
  ChallengeModifierId,
  DifficultyId,
  MetaSave,
  RunConfigOptions,
  RunHistoryEntry,
  RunState,
} from '../types/pokemon';

export interface SkillNodeDef {
  id: string;
  name: string;
  branch: 'offense' | 'tactics' | 'fortune';
  icon: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
  description: string;
}

export const SKILL_TREE: SkillNodeDef[] = [
  // Offense branch
  { id: 'atk_training', name: 'Strike Mastery', branch: 'offense', icon: '⚔️', maxRank: 5, baseCost: 20, costStep: 15, description: '+3% party attack & special attack damage per rank.' },
  { id: 'crit_focus', name: 'Precision Lens', branch: 'offense', icon: '🎯', maxRank: 3, baseCost: 35, costStep: 25, description: '+4% bonus crit damage & accuracy stability per rank.' },
  { id: 'boss_hunter', name: 'Titan Slayer', branch: 'offense', icon: '🐉', maxRank: 4, baseCost: 30, costStep: 20, description: '+5% damage against Bosses & Rivals per rank.' },
  { id: 'iv_forge', name: 'Gene Awakening', branch: 'offense', icon: '🧬', maxRank: 4, baseCost: 40, costStep: 30, description: '+2 minimum IVs for drafted starters per rank (up to 31).' },
  // Tactics branch
  { id: 'team_bulwark', name: 'Squad Bulwark', branch: 'tactics', icon: '🛡️', maxRank: 5, baseCost: 20, costStep: 15, description: '-2.5% damage taken by your party per rank.' },
  { id: 'exp_mentor', name: 'Mentor Aura', branch: 'tactics', icon: '📘', maxRank: 5, baseCost: 20, costStep: 15, description: '+8% EXP earned across the entire party per rank.' },
  { id: 'start_balls', name: 'Field Satchel', branch: 'tactics', icon: '🎒', maxRank: 3, baseCost: 25, costStep: 20, description: 'Start every run with +2 Great Balls & +1 Ultra Ball per rank.' },
  { id: 'catch_expertise', name: 'Master Trapper', branch: 'tactics', icon: '🔴', maxRank: 4, baseCost: 25, costStep: 20, description: '+6% capture probability on all wild encounters per rank.' },
  // Fortune branch
  { id: 'start_gold', name: 'Royal Treasury', branch: 'fortune', icon: '🪙', maxRank: 5, baseCost: 15, costStep: 15, description: 'Start every run with +100 bonus Gold per rank.' },
  { id: 'gold_harvest', name: 'Bounty Ledger', branch: 'fortune', icon: '💰', maxRank: 5, baseCost: 20, costStep: 15, description: '+8% Gold earned from all battles per rank.' },
  { id: 'shiny_beacon', name: 'Prismatic Charm', branch: 'fortune', icon: '✨', maxRank: 3, baseCost: 45, costStep: 35, description: '+25% Shiny & Custom Form encounter chance per rank.' },
  { id: 'shard_amp', name: 'Astral Resonator', branch: 'fortune', icon: '💎', maxRank: 4, baseCost: 35, costStep: 25, description: '+15% Meta Shards earned from cleared waves per rank.' },
];

export const DIFFICULTY_DEFS: Record<
  DifficultyId,
  { id: DifficultyId; name: string; enemyStatMult: number; goldMult: number; shardMult: number; description: string }
> = {
  story: {
    id: 'story',
    name: 'Relaxed',
    enemyStatMult: 0.85,
    goldMult: 1.2,
    shardMult: 0.85,
    description: 'Enemies deal 15% less damage; +20% Gold.',
  },
  standard: {
    id: 'standard',
    name: 'Standard',
    enemyStatMult: 1.0,
    goldMult: 1.0,
    shardMult: 1.0,
    description: 'Classic balanced roguelite challenge.',
  },
  veteran: {
    id: 'veteran',
    name: 'Veteran',
    enemyStatMult: 1.14,
    goldMult: 1.1,
    shardMult: 1.25,
    description: '+14% enemy stats, smarter AI, +25% Meta Shards.',
  },
  master: {
    id: 'master',
    name: 'Master',
    enemyStatMult: 1.28,
    goldMult: 1.2,
    shardMult: 1.5,
    description: '+28% enemy stats, relentless bosses, +50% Meta Shards.',
  },
};

export const CHALLENGE_MODIFIERS: Array<{
  id: ChallengeModifierId;
  name: string;
  icon: string;
  shardBonus: number;
  description: string;
}> = [
  { id: 'glass_cannon', name: 'Glass Cannon', icon: '💥', shardBonus: 0.25, description: 'All damage dealt AND taken is increased by +35%.' },
  { id: 'no_shop_heal', name: 'No Mart Potions', icon: '🚫', shardBonus: 0.2, description: 'Healing consumables disabled in Poké Mart.' },
  { id: 'nuzlocke', name: 'Ironclad', icon: '💀', shardBonus: 0.35, description: 'Fainted allies stay fainted until the next Biome Clear.' },
  { id: 'monotype', name: 'Mono-Type Bond', icon: '🔥', shardBonus: 0.2, description: '+15% damage when your party shares a common type.' },
  { id: 'boss_gauntlet', name: 'Boss Gauntlet', icon: '👑', shardBonus: 0.3, description: 'Extra Boss shields & +30% Boss Gold rewards.' },
];

export const MAX_ASCENSION_LEVEL = 10;

export interface AchievementDef {
  id: string;
  name: string;
  icon: string;
  shardReward: number;
  voucherReward: number;
  description: string;
}

export const ACHIEVEMENT_LIST: AchievementDef[] = [
  { id: 'first_wave_10', name: 'First Badge', icon: '🏅', shardReward: 25, voucherReward: 1, description: 'Clear Wave 10 in any run.' },
  { id: 'wave_50', name: 'Halfway Hero', icon: '⚔️', shardReward: 60, voucherReward: 1, description: 'Reach Wave 50 in any run.' },
  { id: 'wave_100', name: 'Centurion', icon: '🛡️', shardReward: 100, voucherReward: 2, description: 'Reach Wave 100 in any run.' },
  { id: 'classic_clear', name: 'Roguemon Champion', icon: '🏆', shardReward: 200, voucherReward: 3, description: 'Conquer Wave 200 in Classic Mode.' },
  { id: 'echo_slayer', name: 'Echo Breaker', icon: '🌌', shardReward: 250, voucherReward: 3, description: 'Defeat your own Wave 200 Echo Champion.' },
  { id: 'full_squad', name: 'Full Roster', icon: '👥', shardReward: 30, voucherReward: 1, description: 'Complete a battle with a full 6-Pokémon party.' },
  { id: 'relic_collector', name: 'Relic Archivist', icon: '🏺', shardReward: 50, voucherReward: 1, description: 'Hold 4 or more Team Relics in a single run.' },
  { id: 'shiny_hunter', name: 'Starlight Collector', icon: '✨', shardReward: 75, voucherReward: 2, description: 'Unlock or catch a Shiny Pokémon.' },
  { id: 'daily_victor', name: 'Daily Challenger', icon: '📅', shardReward: 80, voucherReward: 2, description: 'Complete a Daily Seeded Adventure.' },
  { id: 'ascension_1', name: 'Ascendant I', icon: '🔥', shardReward: 120, voucherReward: 2, description: 'Clear Classic at Ascension Level 1 or higher.' },
  { id: 'ascension_5', name: 'Ascendant V', icon: '⚡', shardReward: 250, voucherReward: 4, description: 'Clear Classic at Ascension Level 5 or higher.' },
  { id: 'corrupted_clear', name: 'Void Conqueror', icon: '🕳️', shardReward: 300, voucherReward: 5, description: 'Clear a run in a Corrupted World.' },
  { id: 'endless_250', name: 'Beyond Infinity', icon: '♾️', shardReward: 200, voucherReward: 3, description: 'Defeat the Wave 250 Endless Milestone Boss.' },
  { id: 'mastery_rank_3', name: 'Species Savant', icon: '⭐', shardReward: 90, voucherReward: 1, description: 'Reach Mastery Rank 3 with any species.' },
];

export function getSkillRank(meta: MetaSave, skillId: string): number {
  return meta.skillTree?.[skillId] ?? 0;
}

export function getSkillNextCost(skill: SkillNodeDef, currentRank: number): number {
  return skill.baseCost + currentRank * skill.costStep;
}

export function purchaseSkillNode(meta: MetaSave, skillId: string): MetaSave | null {
  const def = SKILL_TREE.find((s) => s.id === skillId);
  if (!def) return null;
  const rank = getSkillRank(meta, skillId);
  if (rank >= def.maxRank) return null;
  const cost = getSkillNextCost(def, rank);
  const shards = meta.metaShards ?? 0;
  if (shards < cost) return null;

  return {
    ...meta,
    metaShards: shards - cost,
    skillTree: {
      ...(meta.skillTree ?? {}),
      [skillId]: rank + 1,
    },
  };
}

/**
 * Compute cumulative passive bonuses from the permanent Player Skill Tree (HYP-116).
 */
export function getMetaSkillBonuses(meta: MetaSave) {
  return {
    offenseMult: 1 + getSkillRank(meta, 'atk_training') * 0.03,
    defenseMult: Math.max(0.75, 1 - getSkillRank(meta, 'team_bulwark') * 0.025),
    bossMult: 1 + getSkillRank(meta, 'boss_hunter') * 0.05,
    expMult: 1 + getSkillRank(meta, 'exp_mentor') * 0.08,
    goldMult: 1 + getSkillRank(meta, 'gold_harvest') * 0.08,
    catchMult: 1 + getSkillRank(meta, 'catch_expertise') * 0.06,
    shinyMult: 1 + getSkillRank(meta, 'shiny_beacon') * 0.25,
    shardMult: 1 + getSkillRank(meta, 'shard_amp') * 0.15,
    startGoldBonus: getSkillRank(meta, 'start_gold') * 100,
    starterIvFloor: Math.min(31, 24 + getSkillRank(meta, 'iv_forge') * 2),
    bonusGreatBalls: getSkillRank(meta, 'start_balls') * 2,
    bonusUltraBalls: getSkillRank(meta, 'start_balls'),
  };
}

/**
 * Deterministic Daily Seeded Challenge generator (HYP-186).
 */
export function getDailyChallengeInfo(date = new Date()): {
  dateKey: string;
  seed: number;
  modifier: ChallengeModifierId;
  title: string;
} {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const seed = hash >>> 0;
  const mod = CHALLENGE_MODIFIERS[seed % CHALLENGE_MODIFIERS.length];
  return {
    dateKey,
    seed,
    modifier: mod.id,
    title: `Daily Challenge (${dateKey}) · ${mod.name}`,
  };
}

/**
 * Compute enemy stat multiplier from Difficulty, Ascension Level, and Corrupted World (HYP-185, HYP-229, HYP-235).
 */
export function getRunDifficultyEnemyMult(config?: RunConfigOptions): number {
  if (!config) return 1.0;
  const diff = DIFFICULTY_DEFS[config.difficulty ?? 'standard']?.enemyStatMult ?? 1.0;
  const asc = 1 + Math.max(0, Math.min(MAX_ASCENSION_LEVEL, config.ascensionLevel ?? 0)) * 0.04;
  const corrupt = config.corruptedWorld ? 1.18 : 1.0;
  return diff * asc * corrupt;
}

/**
 * Award Species Mastery XP & compute rank (0..5) for party species (HYP-190).
 */
export function awardSpeciesMastery(meta: MetaSave, speciesIds: number[], xpGain = 10): MetaSave {
  const nextMastery = { ...(meta.speciesMastery ?? {}) };
  for (const id of speciesIds) {
    const cur = nextMastery[id] ?? { speciesId: id, xp: 0, rank: 0, wins: 0 };
    const xp = cur.xp + xpGain;
    const rank = Math.min(5, Math.floor(xp / 100));
    nextMastery[id] = { speciesId: id, xp, rank, wins: cur.wins + 1 };
  }
  return { ...meta, speciesMastery: nextMastery };
}

/**
 * Record a completed or ended run into Detailed Run History (HYP-189), idempotent by runId.
 */
export function recordRunHistory(meta: MetaSave, run: RunState, outcome: 'victory' | 'defeat'): MetaSave {
  const existing = meta.runHistory ?? [];
  if (existing.some((r) => r.runId === run.runId)) return meta;
  const entry: RunHistoryEntry = {
    runId: run.runId,
    outcome,
    endedAt: Date.now(),
    durationMs: Math.max(0, Date.now() - run.startedAt),
    progressionMode: run.progressionMode ?? (run.mode === 'endless' ? 'endless' : 'classic'),
    playerMode: run.playerMode ?? 'solo',
    waveReached: run.wave,
    biomeId: run.biomeId,
    seed: run.seed,
    pokemonCaught: run.pokemonCaught,
    goldFinal: run.gold,
    difficulty: run.runConfig?.difficulty ?? 'standard',
    ascensionLevel: run.runConfig?.ascensionLevel ?? 0,
    corruptedWorld: Boolean(run.runConfig?.corruptedWorld),
    dailyDateKey: run.runConfig?.dailyDateKey,
    modifiers: run.runConfig?.modifiers ?? [],
    partySpeciesIds: run.party.map((p) => p.speciesId),
  };
  return {
    ...meta,
    runHistory: [entry, ...existing].slice(0, 50),
  };
}

/**
 * Evaluate and unlock any newly earned Achievements (HYP-187), awarding their Meta Shards & Egg Vouchers once.
 */
export function evaluateAchievements(
  meta: MetaSave,
  run?: RunState
): { meta: MetaSave; newlyUnlocked: AchievementDef[] } {
  const existing: Record<string, AchievementUnlock> = { ...(meta.achievements ?? {}) };
  const newlyUnlocked: AchievementDef[] = [];
  let shards = meta.metaShards ?? 0;
  let vouchers = meta.vouchers;

  const check = (id: string, condition: boolean) => {
    if (!condition || existing[id]) return;
    const def = ACHIEVEMENT_LIST.find((a) => a.id === id);
    if (!def) return;
    existing[id] = { id, unlockedAt: Date.now() };
    shards += def.shardReward;
    vouchers += def.voucherReward;
    newlyUnlocked.push(def);
  };

  const maxWave = Math.max(meta.highestWaveClassic, meta.highestWaveEndless, run?.wave ?? 0);
  check('first_wave_10', maxWave >= 10);
  check('wave_50', maxWave >= 50);
  check('wave_100', maxWave >= 100);
  check('classic_clear', meta.classicClears >= 1);
  check('echo_slayer', Boolean((meta.hallOfFame ?? []).some((h) => h.defeatedEcho)));
  check('full_squad', Boolean(run && run.party.length >= 6));
  check('relic_collector', Boolean(run && (run.relics?.length ?? 0) >= 4));
  check('shiny_hunter', Object.values(meta.starters).some((s) => s.shinyUnlocked));
  check('daily_victor', (meta.dailyCompletions?.length ?? 0) >= 1);
  check('ascension_1', (meta.maxAscensionUnlocked ?? 0) >= 1);
  check('ascension_5', (meta.maxAscensionUnlocked ?? 0) >= 5);
  check('corrupted_clear', Boolean((meta.runHistory ?? []).some((r) => r.outcome === 'victory' && r.corruptedWorld)));
  check('endless_250', meta.highestWaveEndless >= 250 || (run?.wave ?? 0) >= 250);
  check('mastery_rank_3', Object.values(meta.speciesMastery ?? {}).some((m) => m.rank >= 3));

  if (newlyUnlocked.length === 0) return { meta, newlyUnlocked: [] };
  return {
    meta: { ...meta, achievements: existing, metaShards: shards, vouchers },
    newlyUnlocked,
  };
}
