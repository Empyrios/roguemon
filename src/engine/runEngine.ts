import {
  ActiveEncounter,
  BattleStatKey,
  BiomeDef,
  ChampionPokemonSnapshot,
  Gender,
  LootOption,
  LootRarity,
  PlayerMode,
  PokemonInstance,
  ProgressionMode,
  RunConfigOptions,
  RunMode,
  RunState,
  ShinyTier,
} from '../types/pokemon';
import { getBiomeForWave, BIOMES } from '../data/biomes';
import { getItem, ITEM_LIST, RARITY_META } from '../data/items';
import { addRunRelic, getRelicCount, MAX_RELIC_SLOTS, RELIC_LIST, RELICS } from '../data/relics';
import { getRunDifficultyEnemyMult } from '../data/metaProgression';
import { getSpecies, SPECIES_LIST } from '../data/species';
import { getMove } from '../data/moves';
import { getAbility } from '../data/abilities';
import { NATURES } from '../data/natures';
import { rollRandomCustomForm } from '../data/customForms';
import { applyExceptionalTrait, getBranchingEvolutions } from '../data/exceptionalCreatures';
import { SeededRng } from './prng';
import { generateAdventureMap } from './mapGenerator';
import { generateBossRushMap } from './qolAndPresets';
import { createInitialRival } from './rivalEngine';
import { clearBattleTransformations } from './transformationEngine';
import { equipEnemyHeldItems } from './enemyItems';
import {
  addHeldItem,
  applyStatStageDelta,
  expForLevel,
  getEnemyLevelForWave,
  getHeldItemCount,
  getLevelCapForWave,
  removeHeldItem,
} from './stats';
import {
  createPokemonInstance,
  fullHealPokemon,
  getNewMovesAtLevel,
  prepareForNextWaveInBiome,
  recalculatePokemonStats,
} from './pokemonFactory';

export interface StarterDraftSelection {
  speciesId: number;
  shiny: boolean;
  shinyTier?: ShinyTier;
  natureId: string;
  abilityId: string;
  gender: Gender;
  passiveUnlocked: boolean;
  inheritedTraitId?: string;
}

function getSpeciesBst(speciesId: number): number {
  const b = getSpecies(speciesId).baseStats;
  return b.hp + b.atk + b.def + b.spa + b.spd + b.spe;
}

function rollShinyTier(rng: SeededRng, shinyChance: number): ShinyTier {
  if (!rng.chance(shinyChance)) return 0;
  const r = rng.next();
  if (r < 0.12) return 3; // Epic Custom Shiny ★★★
  if (r < 0.42) return 2; // Rare Custom Shiny ★★
  return 1;               // Classic Shiny ★
}

/**
 * Filter a biome's pool by current wave progression so early waves NEVER spawn fully-evolved beasts!
 * - Waves 1-10: Unevolved base-stage Pokémon only (BST <= 355)
 * - Waves 11-20: Unevolved / early-stage Pokémon (BST <= 415)
 * - Waves 21-35: Base & mid-stage evolutions (BST <= 480)
 * - Waves 36-55: Standard evolutions (BST <= 545)
 * - Waves 56+: Full evolutions & Legendaries
 */
function filterPoolByWaveBalance(pool: number[], wave: number, isBoss: boolean): number[] {
  let maxBst = 999;
  let requireUnevolved = false;

  if (wave <= 10) {
    maxBst = isBoss ? 410 : 355;
    requireUnevolved = !isBoss;
  } else if (wave <= 20) {
    maxBst = isBoss ? 465 : 415;
    requireUnevolved = !isBoss;
  } else if (wave <= 35) {
    maxBst = isBoss ? 525 : 480;
  } else if (wave <= 55) {
    maxBst = isBoss ? 580 : 545;
  }

  const filtered = pool.filter((id) => {
    const sp = getSpecies(id);
    if (requireUnevolved && !sp.isStarterEligible) return false;
    return getSpeciesBst(id) <= maxBst;
  });

  if (filtered.length > 0) return filtered;

  // Fallback: relax unevolved constraint but keep BST cap
  const relaxed = pool.filter((id) => getSpeciesBst(id) <= maxBst + 60);
  return relaxed.length > 0 ? relaxed : pool;
}

/**
 * Determine whether a run uses Classic 200-stage finite progression (HYP-161 & HYP-204).
 */
export function isClassicProgression(state: Pick<RunState, 'mode' | 'progressionMode'>): boolean {
  if (state.progressionMode) return state.progressionMode === 'classic';
  return state.mode !== 'endless';
}

/**
 * Apply progressive late-game threat scaling (Wave 60+ Classic and Wave 201+ Endless — HYP-162).
 * Early game (Waves 1-59) is untouched so early progression remains fair.
 */
function applyLateGameThreatScaling(
  mon: PokemonInstance,
  wave: number,
  isBossOrAce: boolean,
  runConfig?: RunConfigOptions
): void {
  const diffMult = getRunDifficultyEnemyMult(runConfig);
  if (wave >= 60) {
    const ivFloor = Math.min(31, 16 + Math.floor((wave - 60) / 8));
    mon.ivs = {
      hp: Math.max(mon.ivs.hp, ivFloor),
      atk: Math.max(mon.ivs.atk, ivFloor),
      def: Math.max(mon.ivs.def, ivFloor),
      spa: Math.max(mon.ivs.spa, ivFloor),
      spd: Math.max(mon.ivs.spd, ivFloor),
      spe: Math.max(mon.ivs.spe, ivFloor),
    };
  }

  let totalMult = diffMult;
  if (wave >= 100) {
    const classicBoost = Math.min(0.16, ((wave - 100) / 100) * 0.16);
    const endlessBoost = wave > 200 ? Math.min(0.65, ((wave - 200) / 150) * 0.35) : 0;
    totalMult *= 1 + classicBoost + endlessBoost + (isBossOrAce ? 0.05 : 0);
  }

  if (Math.abs(totalMult - 1) > 0.01) {
    mon.statMultipliers = {
      ...(mon.statMultipliers ?? {}),
      atk: (mon.statMultipliers?.atk ?? 1) * totalMult,
      def: (mon.statMultipliers?.def ?? 1) * totalMult,
      spa: (mon.statMultipliers?.spa ?? 1) * totalMult,
      spd: (mon.statMultipliers?.spd ?? 1) * totalMult,
      spe: (mon.statMultipliers?.spe ?? 1) * (1 + (totalMult - 1) * 0.6),
    };
  }
  if (wave >= 60 || Math.abs(totalMult - 1) > 0.01) {
    recalculatePokemonStats(mon);
    mon.hp = mon.maxHp;
  }
}

/**
 * Construct the Wave 200 Echo Champion Final Boss encounter from an immutable Hall of Fame snapshot (HYP-168).
 */
export function createEchoFinaleEncounter(
  snapshot: ChampionPokemonSnapshot[],
  wave: number,
  rng: SeededRng,
  sourceLabel?: string
): ActiveEncounter {
  const bossLevel = getEnemyLevelForWave(wave, true);
  const enemies: PokemonInstance[] = snapshot.slice(0, 6).map((snap, idx) => {
    const isAce = idx === snapshot.length - 1;
    const mon = createPokemonInstance({
      speciesId: snap.speciesId,
      level: isAce ? bossLevel : Math.max(5, bossLevel - 2),
      rng,
      shiny: snap.shiny,
      shinyTier: snap.shinyTier ?? (snap.shiny ? 1 : 0),
      natureId: snap.natureId,
      abilityId: snap.abilityId,
      gender: snap.gender,
      passiveUnlocked: snap.passiveUnlocked,
      ivs: { ...snap.ivs },
      customFormId: snap.customFormId,
      isBoss: isAce,
      bossShields: isAce ? 4 : undefined,
    });
    if (snap.nickname) mon.nickname = snap.nickname;
    if (snap.typeOverrides) mon.typeOverrides = [...snap.typeOverrides];
    if (snap.statMultipliers) mon.statMultipliers = { ...snap.statMultipliers };
    if (snap.fusion) mon.fusion = structuredClone(snap.fusion);
    if (snap.teraType) mon.teraType = snap.teraType;
    if (snap.moves.length > 0) {
      mon.moves = snap.moves.slice(0, 4).map((mId) => {
        const def = getMove(mId);
        return { moveId: def.id, pp: def.pp, maxPp: def.pp };
      });
    }
    mon.heldItems = snap.heldItems.map((h) => ({ ...h }));
    applyLateGameThreatScaling(mon, wave, isAce);
    return mon;
  });

  return {
    type: 'trainer',
    trainerTitle: 'ECHO CHAMPION',
    trainerName: sourceLabel ?? 'Past Champion',
    enemies,
    activeEnemyIndex: 0,
    canCatch: false,
    turnCount: 0,
  };
}

export function generateEncounter(
  wave: number,
  biome: BiomeDef,
  rng: SeededRng,
  lureActive: boolean,
  shinyCharmStacks = 0,
  forceEncounterType?: 'boss' | 'trainer',
  echoTeamSnapshot?: ChampionPokemonSnapshot[],
  echoSourceLabel?: string,
  runConfig?: RunConfigOptions
): ActiveEncounter {
  // Wave 200 Echo Champion Finale (HYP-168) when a prior completed champion snapshot is pinned
  if (wave === 200 && echoTeamSnapshot && echoTeamSnapshot.length > 0) {
    return createEchoFinaleEncounter(echoTeamSnapshot, wave, rng, echoSourceLabel);
  }

  // Endless Milestone Apex Boss every 50 waves beyond 200 (HYP-234)
  const isEndlessMilestone = wave > 200 && wave % 50 === 0;
  const corruptedMult = runConfig?.corruptedWorld ? 2.0 : 1.0;
  const extraBossShields =
    (runConfig?.modifiers?.includes('boss_gauntlet') ? 1 : 0) +
    ((runConfig?.ascensionLevel ?? 0) >= 1 ? 1 : 0) +
    (isEndlessMilestone ? 1 : 0);

  const biomeWave = ((wave - 1) % 10) + 1;
  const charmMult = (1 + shinyCharmStacks * 0.85) * corruptedMult;
  const shinyChance = Math.min(0.35, (lureActive ? 1 / 42 : 1 / 96) * charmMult);
  // Custom Variant Forms spawn randomly with lower chances (~6% wild, ~14% boss, boosted by Lure, Shiny Charm & Corrupted World)
  const wildFormChance = Math.min(0.45, (lureActive ? 0.1 : 0.06) * charmMult);
  const bossFormChance = Math.min(0.6, (lureActive ? 0.22 : 0.14) * charmMult);

  if (isEndlessMilestone || forceEncounterType === 'trainer' || forceEncounterType === 'boss' || biomeWave === 10) {
    const blockNum = Math.floor((wave - 1) / 10);
    const isTrainerWave =
      isEndlessMilestone
        ? false
        : forceEncounterType === 'trainer'
          ? true
          : forceEncounterType === 'boss'
            ? false
            : wave !== 200 && blockNum % 2 === 0;

    if (isTrainerWave) {
      const level = getEnemyLevelForWave(wave, false);
      const teamIds = biome.trainerTeam;
      const count = wave <= 10 ? 2 : Math.min(teamIds.length, 3 + Math.floor(blockNum / 3));
      const enemies: PokemonInstance[] = [];
      for (let i = 0; i < count; i++) {
        const spId = teamIds[i % teamIds.length];
        const isAce = i === count - 1;
        const monLevel = isAce ? level + 1 : Math.max(4, level - 1);
        const aceForm = isAce && rng.chance(0.18 * corruptedMult) ? rollRandomCustomForm(rng).id : undefined;
        const sTier = rollShinyTier(rng, 1 / 256 * corruptedMult);
        const mon = createPokemonInstance({
          speciesId: spId,
          level: monLevel,
          rng,
          shiny: sTier > 0,
          shinyTier: sTier,
          customFormId: aceForm,
        });
        applyLateGameThreatScaling(mon, wave, isAce, runConfig);
        equipEnemyHeldItems(mon, wave, isAce ? 'elite' : 'trainer', rng);
        enemies.push(mon);
      }
      return {
        type: 'trainer',
        trainerName: biome.trainerName,
        trainerTitle: biome.trainerTitle,
        enemies,
        activeEnemyIndex: 0,
        canCatch: false,
        turnCount: 0,
      };
    } else {
      // Biome Boss or Endless Milestone Apex Boss with multi-segment shields
      const balancedBossPool = filterPoolByWaveBalance(biome.bossPool, wave, true);
      const milestoneLegends = [150, 249, 250, 384, 483, 484, 487, 643, 644, 716, 717, 888, 889];
      const bossSpeciesId =
        wave === 200
          ? 384
          : isEndlessMilestone
            ? rng.pick(milestoneLegends)
            : rng.pick(balancedBossPool);
      const bossLevel = getEnemyLevelForWave(wave, true);
      const shields = (wave >= 100 ? 4 : wave >= 40 ? 3 : 2) + extraBossShields;
      const bossFormId =
        isEndlessMilestone || rng.chance(bossFormChance) ? rollRandomCustomForm(rng).id : undefined;
      const sTier = rollShinyTier(rng, shinyChance * 1.5);
      const boss = createPokemonInstance({
        speciesId: bossSpeciesId,
        level: bossLevel,
        rng,
        shiny: sTier > 0,
        shinyTier: sTier,
        customFormId: bossFormId,
        isBoss: true,
        bossShields: shields,
      });
      if (isEndlessMilestone) {
        boss.nickname = `Apex ${getSpecies(bossSpeciesId).name}`;
      }
      // Seeded rare exceptional boss traits: Alpha (HYP-216), Perfect (HYP-215), Ancient (HYP-212)
      const bossTraitRoll = rng.next();
      if (wave >= 15 && bossTraitRoll < 0.08 * corruptedMult) {
        applyExceptionalTrait(boss, 'ancient', rng);
      } else if (wave >= 5 && bossTraitRoll < 0.22 * corruptedMult) {
        applyExceptionalTrait(boss, 'alpha', rng);
      } else if (bossTraitRoll < 0.27 * corruptedMult) {
        applyExceptionalTrait(boss, 'perfect', rng);
      }
      applyLateGameThreatScaling(boss, wave, true, runConfig);
      equipEnemyHeldItems(boss, wave, 'boss', rng);
      return {
        type: 'boss',
        enemies: [boss],
        activeEnemyIndex: 0,
        canCatch: true,
        turnCount: 0,
      };
    }
  }

  // Standard wild wave (1..9) — supports Configurable Randomiser (HYP-232) or wave-balanced biome pool
  const rawPool = runConfig?.randomizer?.wilds
    ? SPECIES_LIST.map((s) => s.id)
    : lureActive && rng.chance(0.22)
      ? biome.bossPool
      : biome.wildPool;
  const balancedWildPool = filterPoolByWaveBalance(rawPool, wave, false);
  const wildSpeciesId = rng.pick(balancedWildPool);
  const wildLevel = getEnemyLevelForWave(wave, false);
  const wildFormId = rng.chance(wildFormChance) ? rollRandomCustomForm(rng).id : undefined;
  const sTier = rollShinyTier(rng, shinyChance);
  const wild = createPokemonInstance({
    speciesId: wildSpeciesId,
    level: wildLevel,
    rng,
    shiny: sTier > 0,
    shinyTier: sTier,
    customFormId: wildFormId,
  });
  // Seeded rare exceptional wild traits: Alpha (HYP-216), Perfect (HYP-215), Ancient (HYP-212)
  const wildTraitRoll = rng.next();
  const traitRateMult = (lureActive ? 1.5 : 1) * corruptedMult;
  if (wave >= 15 && wildTraitRoll < 0.025 * traitRateMult) {
    applyExceptionalTrait(wild, 'ancient', rng);
  } else if (wave >= 5 && wildTraitRoll < 0.08 * traitRateMult) {
    applyExceptionalTrait(wild, 'alpha', rng);
  } else if (wildTraitRoll < 0.11 * traitRateMult) {
    applyExceptionalTrait(wild, 'perfect', rng);
  }
  applyLateGameThreatScaling(wild, wave, false, runConfig);
  equipEnemyHeldItems(wild, wave, 'wild', rng);

  return {
    type: 'wild',
    enemies: [wild],
    activeEnemyIndex: 0,
    canCatch: true,
    lureActive,
    turnCount: 0,
  };
}

export function createNewRun(
  starters: StarterDraftSelection[],
  mode: RunMode,
  seed = Math.floor(Math.random() * 0xffffffff),
  options?: {
    progressionMode?: ProgressionMode;
    playerMode?: PlayerMode;
    echoTeamSnapshot?: ChampionPokemonSnapshot[];
    echoSourceHallId?: string;
    echoSourceLabel?: string;
    runConfig?: RunConfigOptions;
    metaBonuses?: RunState['metaBonuses'];
    startGoldBonus?: number;
    starterIvFloor?: number;
    bonusGreatBalls?: number;
    bonusUltraBalls?: number;
  }
): RunState {
  const rng = new SeededRng(seed);
  const ivVal = Math.min(31, Math.max(24, options?.starterIvFloor ?? 24));
  const party: PokemonInstance[] = starters.map((s) => {
    const mon = createPokemonInstance({
      speciesId: s.speciesId,
      level: 5,
      rng,
      shiny: s.shiny,
      shinyTier: s.shinyTier ?? (s.shiny ? 1 : 0),
      natureId: s.natureId,
      abilityId: s.abilityId,
      gender: s.gender,
      passiveUnlocked: s.passiveUnlocked,
      ivs: { hp: ivVal, atk: ivVal, def: ivVal, spa: ivVal, spd: ivVal, spe: ivVal },
    });
    if (s.inheritedTraitId) {
      mon.inheritedTraitId = s.inheritedTraitId;
    }
    return mon;
  });

  const isBossRush = mode === 'boss_rush';
  const progressionMode: ProgressionMode =
    options?.progressionMode ?? (mode === 'endless' ? 'endless' : 'classic');
  const playerMode: PlayerMode =
    options?.playerMode ??
    (mode === 'coop' ? 'coop' : mode === 'versus' ? 'versus' : 'solo');

  const { biome, biomeWave } = getBiomeForWave(1);
  const encounter = generateEncounter(
    1,
    biome,
    rng,
    false,
    0,
    isBossRush ? 'boss' : undefined,
    undefined,
    undefined,
    options?.runConfig
  );

  // HYP-204: ALL run modes (Classic, Endless, Boss Rush, Solo, Co-op, Versus) unify around the Adventure Map!
  return {
    runId: `run_${Date.now().toString(36)}`,
    mode,
    progressionMode,
    playerMode,
    bossRush: isBossRush || undefined,
    bossRushMaxActs: isBossRush ? 3 : undefined,
    seed,
    rngState: rng.state,
    wave: 1,
    biomeId: biome.id,
    biomeWave,
    levelCap: getLevelCapForWave(1),
    gold: 250 + (options?.startGoldBonus ?? 0),
    rerollCount: 0,
    party,
    activePartyIndex: 0,
    bag: {
      poke_ball: 5,
      great_ball: 1 + (options?.bonusGreatBalls ?? 0),
      quick_ball: 1,
      ...(options?.bonusUltraBalls ? { ultra_ball: options.bonusUltraBalls } : {}),
    },
    xItemStages: {},
    encounter,
    phase: 'map',
    lootOptions: [],
    pendingMoveLearns: [],
    pendingEvolutions: [],
    lureWavesRemaining: 0,
    wavesCleared: 0,
    pokemonCaught: 0,
    startedAt: Date.now(),
    updatedAt: Date.now(),
    adventureMap: isBossRush
      ? generateBossRushMap(1, biome.id, seed)
      : generateAdventureMap(1, biome.id, seed),
    activeEvent: null,
    seenEventIds: [],
    rival: createInitialRival(seed),
    unlockedTransforms: [],
    transformUsedThisBattle: false,
    dnaSplicers: 1,
    relics: [],
    pendingCatch: null,
    echoTeamSnapshot: options?.echoTeamSnapshot ? structuredClone(options.echoTeamSnapshot) : undefined,
    echoSourceHallId: options?.echoSourceHallId,
    echoSourceLabel: options?.echoSourceLabel,
    completedRewardWaves: [],
    hallOfFameRecorded: false,
    switchCountThisBattle: 0,
    participantsThisBattle: [],
    runConfig: options?.runConfig,
    metaBonuses: options?.metaBonuses,
  };
}

function rollRarity(rng: SeededRng, luckBoost: number): LootRarity {
  const weights: Array<[LootRarity, number]> = [
    ['poke', Math.max(20, RARITY_META.poke.weight - luckBoost * 8)],
    ['great', RARITY_META.great.weight + luckBoost * 2],
    ['ultra', RARITY_META.ultra.weight + luckBoost * 3],
    ['rogue', RARITY_META.rogue.weight + luckBoost * 2],
    ['master', RARITY_META.master.weight + luckBoost * 1],
  ];
  const total = weights.reduce((s, [, w]) => s + w, 0);
  let r = rng.next() * total;
  for (const [tier, w] of weights) {
    r -= w;
    if (r <= 0) return tier;
  }
  return 'poke';
}

export function rollPostWaveLoot(state: RunState): LootOption[] {
  const rng = new SeededRng(state.rngState);
  const shinyLuck = state.party.filter((p) => p.shiny).length;
  const lureLuck = state.lureWavesRemaining > 0 ? 1 : 0;
  const bossBonus = state.biomeWave === 10 ? 2 : 0;
  const relicLuck = getRelicCount(state, 'lucky_clover');
  const luckBoost = Math.min(5, shinyLuck + lureLuck + bossBonus + relicLuck);

  const lootPool = ITEM_LIST.filter(
    (item) =>
      item.category === 'held_berry' ||
      item.category === 'held_type' ||
      item.category === 'held_utility' ||
      item.category === 'enchant' ||
      item.category === 'x_item' ||
      item.category === 'candy' ||
      item.category === 'meta' ||
      item.category === 'ball' ||
      item.category === 'transform'
  );

  const chosenIds = new Set<string>();
  const options: LootOption[] = [];

  // Offer a dedicated Team Relic (HYP-202) on Boss/Milestone waves or 28% of standard waves when eligible
  const eligibleRelics = RELIC_LIST.filter((r) => {
    const cur = getRelicCount(state, r.id);
    if (cur >= r.maxStack) return false;
    if (cur === 0 && (state.relics?.length ?? 0) >= MAX_RELIC_SLOTS) return false;
    return true;
  });
  const offerRelicSlot =
    eligibleRelics.length > 0 && (state.biomeWave === 10 || state.wave % 5 === 0 || rng.chance(0.28));

  for (let i = 0; i < 3; i++) {
    if (i === 2 && offerRelicSlot) {
      const pickedRelic = rng.pick(eligibleRelics);
      options.push({
        id: `loot_${state.wave}_${state.rerollCount}_${i}`,
        itemId: `relic:${pickedRelic.id}`,
        rarity: pickedRelic.rarity,
        quantity: 1,
      });
      continue;
    }

    const rarity = rollRarity(rng, luckBoost);
    let candidates = lootPool.filter((it) => it.rarity === rarity && !chosenIds.has(it.id));
    if (candidates.length === 0) {
      candidates = lootPool.filter((it) => !chosenIds.has(it.id));
    }
    const picked = rng.pick(candidates);
    chosenIds.add(picked.id);

    const quantity =
      picked.category === 'ball' && picked.id !== 'master_ball'
        ? picked.id === 'poke_ball'
          ? 5
          : picked.id === 'great_ball'
            ? 3
            : 2
        : 1;

    options.push({
      id: `loot_${state.wave}_${state.rerollCount}_${i}`,
      itemId: picked.id,
      rarity: picked.rarity,
      quantity,
    });
  }

  state.rngState = rng.state;
  state.lootOptions = options;
  return options;
}

export function getRerollCost(state: RunState): number {
  const base = 100 + state.wave * 15;
  return Math.floor(base * Math.pow(1.6, state.rerollCount));
}

export function rerollShopLoot(state: RunState): boolean {
  const cost = getRerollCost(state);
  if (state.gold < cost) return false;
  state.gold -= cost;
  state.rerollCount += 1;
  rollPostWaveLoot(state);
  return true;
}

const CHAOS_ORB_ABILITIES = [
  'huge_power',
  'speed_boost',
  'adaptability',
  'multiscale',
  'beast_boost',
  'moxie',
  'magic_guard',
  'regenerator',
  'sheer_force',
  'technician',
];

export function applyTransformItem(
  state: RunState,
  itemId: string,
  mon: PokemonInstance
): { ok: boolean; message: string } {
  const item = getItem(itemId);
  const sp = getSpecies(mon.speciesId);
  const rng = new SeededRng(state.rngState);

  switch (item.transformKind) {
    case 'mint': {
      if (!item.mintNatureId) return { ok: false, message: 'Invalid mint.' };
      mon.natureId = item.mintNatureId;
      recalculatePokemonStats(mon);
      return { ok: true, message: `${sp.name}'s nature changed to ${NATURES[item.mintNatureId]?.name}!` };
    }
    case 'type_core': {
      if (!item.coreType) return { ok: false, message: 'Invalid type core.' };
      const primary = mon.typeOverrides?.[0] ?? sp.types[0];
      mon.typeOverrides = primary === item.coreType ? [primary] : [primary, item.coreType];
      return { ok: true, message: `${sp.name} absorbed ${item.name} and became ${mon.typeOverrides.join('/').toUpperCase()}!` };
    }
    case 'ability_capsule': {
      const idx = sp.abilities.indexOf(mon.abilityId);
      const nextAb = sp.abilities[(idx + 1) % sp.abilities.length];
      if (nextAb === mon.abilityId && sp.abilities.length === 1) {
        return { ok: false, message: `${sp.name} only has one standard ability!` };
      }
      mon.abilityId = nextAb;
      return { ok: true, message: `${sp.name}'s ability switched to ${getAbility(nextAb).name}!` };
    }
    case 'ability_patch': {
      if (mon.passiveUnlocked) return { ok: false, message: `${sp.name}'s Passive is already active!` };
      mon.passiveUnlocked = true;
      return { ok: true, message: `${sp.name} unlocked Passive: ${getAbility(sp.passiveAbility).name}!` };
    }
    case 'chaos_orb': {
      const pool = CHAOS_ORB_ABILITIES.filter((a) => a !== mon.abilityId);
      const rolled = rng.pick(pool);
      mon.abilityId = rolled;
      state.rngState = rng.state;
      return { ok: true, message: `Chaos Orb mutated ${sp.name}'s ability into ${getAbility(rolled).name}!` };
    }
    case 'form_catalyst': {
      const form = rollRandomCustomForm(rng);
      mon.customFormId = form.id;
      recalculatePokemonStats(mon);
      const bonusMove = getMove(form.bonusMoveId);
      if (!mon.moves.some((m) => m.moveId === bonusMove.id)) {
        if (mon.moves.length < 4) {
          mon.moves.push({ moveId: bonusMove.id, pp: bonusMove.pp, maxPp: bonusMove.pp });
        } else if (!state.pendingMoveLearns.some((p) => p.pokemonUid === mon.uid && p.moveId === bonusMove.id)) {
          state.pendingMoveLearns.push({ pokemonUid: mon.uid, moveId: bonusMove.id });
        }
      }
      state.rngState = rng.state;
      return { ok: true, message: `${sp.name} transformed into ${form.name} ${sp.name}!` };
    }
    case 'shiny_mirror': {
      if (mon.shiny) return { ok: false, message: `${sp.name} is already Shiny!` };
      mon.shiny = true;
      return { ok: true, message: `${sp.name} began gleaming with a Shiny aura!` };
    }
    case 'stat_elixir': {
      if (!item.elixirMults) return { ok: false, message: 'Invalid elixir.' };
      mon.statMultipliers = { ...(mon.statMultipliers ?? {}) };
      for (const [k, factor] of Object.entries(item.elixirMults)) {
        const key = k as keyof NonNullable<PokemonInstance['statMultipliers']>;
        mon.statMultipliers[key] = Math.min(2.5, Math.max(0.5, (mon.statMultipliers[key] ?? 1) * (factor ?? 1)));
      }
      recalculatePokemonStats(mon);
      return { ok: true, message: `${sp.name} drank ${item.name} — stats permanently mutated!` };
    }
    case 'tm_move': {
      if (!item.tmMoveId) return { ok: false, message: 'Invalid TM.' };
      const moveDef = getMove(item.tmMoveId);
      if (mon.moves.some((m) => m.moveId === moveDef.id)) {
        return { ok: false, message: `${sp.name} already knows ${moveDef.name}!` };
      }
      if (mon.moves.length < 4) {
        mon.moves.push({ moveId: moveDef.id, pp: moveDef.pp, maxPp: moveDef.pp });
        return { ok: true, message: `${sp.name} learned ${moveDef.name}!` };
      }
      state.pendingMoveLearns.push({ pokemonUid: mon.uid, moveId: moveDef.id });
      return { ok: true, message: `${sp.name} is ready to learn ${moveDef.name}!` };
    }
    default:
      return { ok: false, message: 'Cannot apply transformation.' };
  }
}

export function buyShopItem(
  state: RunState,
  itemId: string,
  targetPartyIndex?: number
): { ok: boolean; message: string } {
  const item = getItem(itemId);
  if (!item.shopPrice) return { ok: false, message: 'Not available in shop.' };
  if (state.gold < item.shopPrice) return { ok: false, message: 'Not enough gold!' };

  if (item.category === 'ball') {
    state.gold -= item.shopPrice;
    state.bag[item.id] = (state.bag[item.id] ?? 0) + 1;
    return { ok: true, message: `Bought 1x ${item.name}!` };
  }

  if (item.category === 'lure') {
    state.gold -= item.shopPrice;
    state.lureWavesRemaining += 5;
    return { ok: true, message: `Activated Lure for 5 waves!` };
  }

  const mon = targetPartyIndex !== undefined ? state.party[targetPartyIndex] : undefined;
  if (!mon) return { ok: false, message: 'Select a Pokémon first.' };

  if (item.category === 'transform') {
    const res = applyTransformItem(state, item.id, mon);
    if (res.ok) state.gold -= item.shopPrice;
    return res;
  }

  if (item.category === 'healing') {
    if (state.runConfig?.modifiers?.includes('no_shop_heal')) {
      return { ok: false, message: 'No Mart Potions modifier is active!' };
    }
    if (mon.hp <= 0) return { ok: false, message: `${getSpecies(mon.speciesId).name} has fainted! Use a Revive.` };
    if (mon.hp >= mon.maxHp) return { ok: false, message: `HP is already full!` };
    const heal = item.healPercent ? mon.maxHp : (item.healAmount ?? 25);
    mon.hp = Math.min(mon.maxHp, mon.hp + heal);
    state.gold -= item.shopPrice;
    return { ok: true, message: `Restored ${getSpecies(mon.speciesId).name}'s HP!` };
  }

  if (item.category === 'revive') {
    if (mon.hp > 0) return { ok: false, message: `${getSpecies(mon.speciesId).name} hasn't fainted!` };
    mon.hp = Math.max(1, Math.floor(mon.maxHp * (item.revivePercent ?? 0.5)));
    mon.status = null;
    state.gold -= item.shopPrice;
    return { ok: true, message: `Revived ${getSpecies(mon.speciesId).name}!` };
  }

  if (item.category === 'status') {
    if (mon.status === null) return { ok: false, message: `No status condition to cure!` };
    mon.status = null;
    mon.sleepTurns = 0;
    state.gold -= item.shopPrice;
    return { ok: true, message: `Cured ${getSpecies(mon.speciesId).name}'s status!` };
  }

  if (item.category === 'pp') {
    const needsPp = mon.moves.some((m) => m.pp < m.maxPp);
    if (!needsPp) return { ok: false, message: `All moves already have full PP!` };
    const amt = item.ppAmount ?? 10;
    mon.moves.forEach((m) => {
      m.pp = Math.min(m.maxPp, m.pp + amt);
    });
    state.gold -= item.shopPrice;
    return { ok: true, message: `Restored PP for ${getSpecies(mon.speciesId).name}!` };
  }

  return { ok: false, message: 'Cannot use this item.' };
}

export function claimLootReward(
  state: RunState,
  optionId: string,
  targetPartyIndex?: number
): { ok: boolean; message: string; vouchersEarned?: number } {
  const opt = state.lootOptions.find((o) => o.id === optionId);
  if (!opt) return { ok: false, message: 'Reward not found.' };

  // Dedicated Team Relic reward (HYP-202)
  if (opt.itemId.startsWith('relic:')) {
    const relicId = opt.itemId.slice('relic:'.length);
    if (!RELICS[relicId]) return { ok: false, message: 'Relic not found.' };
    return addRunRelic(state, relicId, opt.quantity);
  }

  const item = getItem(opt.itemId);

  if (item.category === 'ball') {
    state.bag[item.id] = (state.bag[item.id] ?? 0) + opt.quantity;
    return { ok: true, message: `Added ${opt.quantity}x ${item.name} to Bag!` };
  }

  if (item.category === 'meta') {
    const v = item.voucherCount ?? 1;
    return { ok: true, message: `Earned +${v} Egg Voucher(s)!`, vouchersEarned: v };
  }

  if (item.category === 'x_item' && item.xStat) {
    const stat = item.xStat as BattleStatKey;
    state.xItemStages[stat] = Math.min(6, (state.xItemStages[stat] ?? 0) + 1);
    for (const mon of state.party) {
      applyStatStageDelta(mon, stat, 1);
    }
    return { ok: true, message: `Party ${stat.toUpperCase()} +1 for the rest of this biome!` };
  }

  const mon = targetPartyIndex !== undefined ? state.party[targetPartyIndex] : state.party[0];
  if (!mon) return { ok: false, message: 'Select a Pokémon!' };

  if (item.category === 'candy') {
    if (mon.level >= state.levelCap) {
      return { ok: false, message: `Already at Wave Level Cap (Lv. ${state.levelCap})!` };
    }
    mon.level += 1;
    mon.exp = expForLevel(mon.level);
    recalculatePokemonStats(mon);

    const newMoves = getNewMovesAtLevel(mon, mon.level);
    for (const mId of newMoves) {
      if (mon.moves.length < 4) {
        const def = getMove(mId);
        mon.moves.push({ moveId: def.id, pp: def.pp, maxPp: def.pp });
      } else if (!state.pendingMoveLearns.some((p) => p.pokemonUid === mon.uid && p.moveId === mId)) {
        state.pendingMoveLearns.push({ pokemonUid: mon.uid, moveId: mId });
      }
    }

    const sp = getSpecies(mon.speciesId);
    if (sp.evolution?.level && mon.level >= sp.evolution.level) {
      if (!state.pendingEvolutions.some((e) => e.pokemonUid === mon.uid)) {
        const branches = getBranchingEvolutions(mon, state.biomeId, state.bag);
        state.pendingEvolutions.push({
          pokemonUid: mon.uid,
          fromSpeciesId: mon.speciesId,
          toSpeciesId: branches[0]?.targetSpeciesId ?? sp.evolution.targetId,
          branches: branches.length > 1 ? branches : undefined,
        });
      }
    }
    return { ok: true, message: `${sp.name} leveled up to Lv. ${mon.level}!` };
  }

  if (
    item.category === 'held_berry' ||
    item.category === 'held_type' ||
    item.category === 'held_utility' ||
    item.category === 'enchant'
  ) {
    addHeldItem(mon, item.id, opt.quantity, item.maxStack ?? 5);
    return { ok: true, message: `${getSpecies(mon.speciesId).name} equipped ${item.name}!` };
  }

  if (item.category === 'transform') {
    return applyTransformItem(state, item.id, mon);
  }

  return { ok: false, message: 'Could not claim reward.' };
}

export function transferHeldItem(
  state: RunState,
  fromPartyIndex: number,
  toPartyIndex: number,
  itemId: string
): boolean {
  if (fromPartyIndex === toPartyIndex) return false;
  const from = state.party[fromPartyIndex];
  const to = state.party[toPartyIndex];
  if (!from || !to) return false;
  const item = getItem(itemId);
  if (!removeHeldItem(from, itemId, 1)) return false;
  addHeldItem(to, itemId, 1, item.maxStack ?? 5);
  return true;
}

/**
 * Designate a healthy party member as the lead Pokémon for the next battle.
 * Rejects out-of-range or fainted Pokémon without altering party membership, HP, or inventory.
 */
export function selectLeadPokemon(state: RunState, partyIndex: number): boolean {
  if (!Number.isInteger(partyIndex) || partyIndex < 0 || partyIndex >= state.party.length) {
    return false;
  }
  const target = state.party[partyIndex];
  if (!target || target.hp <= 0) {
    return false;
  }
  state.activePartyIndex = partyIndex;
  state.updatedAt = Date.now();
  return true;
}

/**
 * Ensure activePartyIndex points to a living Pokémon before an encounter begins.
 * Preserves any valid conscious lead selection; falls back to first conscious member otherwise.
 */
export function ensureValidActivePartyIndex(state: RunState): number {
  if (
    state.activePartyIndex >= 0 &&
    state.activePartyIndex < state.party.length &&
    state.party[state.activePartyIndex] &&
    state.party[state.activePartyIndex].hp > 0
  ) {
    return state.activePartyIndex;
  }
  const aliveIdx = state.party.findIndex((p) => p.hp > 0);
  state.activePartyIndex = aliveIdx !== -1 ? aliveIdx : 0;
  return state.activePartyIndex;
}

/**
 * Resolve a queued full-party catch (HYP-148):
 * - If replaceIndex is a valid party index (0..5), replaces that member while preserving its held items on the newcomer.
 * - If replaceIndex is null, releases/declines the caught Pokémon.
 * Always keeps activePartyIndex pointing to a living party member.
 */
export function resolvePendingCatch(
  state: RunState,
  replaceIndex: number | null
): { ok: boolean; message: string } {
  const caught = state.pendingCatch;
  if (!caught) return { ok: false, message: 'No pending catch to resolve.' };

  if (replaceIndex === null) {
    state.pendingCatch = null;
    state.updatedAt = Date.now();
    return { ok: true, message: `Released ${getSpecies(caught.speciesId).name}.` };
  }

  if (!Number.isInteger(replaceIndex) || replaceIndex < 0 || replaceIndex >= state.party.length) {
    return { ok: false, message: 'Invalid party slot.' };
  }

  const outgoing = state.party[replaceIndex];
  const incoming = structuredClone(caught);
  // Preserve outgoing member's held items on the newcomer so investment isn't lost!
  for (const h of outgoing.heldItems) {
    const def = getItem(h.itemId);
    addHeldItem(incoming, h.itemId, h.count, def.maxStack ?? 5);
  }
  if (incoming.hp <= 0) {
    incoming.hp = Math.max(1, Math.floor(incoming.maxHp * 0.5));
  }

  state.party[replaceIndex] = incoming;
  state.pendingCatch = null;
  ensureValidActivePartyIndex(state);
  state.updatedAt = Date.now();
  return {
    ok: true,
    message: `${getSpecies(incoming.speciesId).name} replaced ${getSpecies(outgoing.speciesId).name}!`,
  };
}

export function advanceToNextWave(state: RunState): {
  biomeChanged: boolean;
  newBiomeName?: string;
  classicVictory: boolean;
} {
  state.wavesCleared += 1;

  // Classic progression (Solo OR 2P Co-op OR Versus) ends in Victory after Wave 200! (HYP-161 & HYP-204)
  if (isClassicProgression(state) && state.wave >= 200) {
    state.phase = 'victory';
    state.updatedAt = Date.now();
    return { biomeChanged: false, classicVictory: true };
  }

  const prevBiomeId = state.biomeId;
  state.wave += 1;
  const { biome, biomeWave } = getBiomeForWave(state.wave);
  state.biomeId = biome.id;
  state.biomeWave = biomeWave;
  state.levelCap = getLevelCapForWave(state.wave);
  state.rerollCount = 0;
  state.switchCountThisBattle = 0;
  state.participantsThisBattle = [];

  if (state.lureWavesRemaining > 0) {
    state.lureWavesRemaining -= 1;
  }

  const biomeChanged = biome.id !== prevBiomeId || biomeWave === 1;
  if (biomeChanged) {
    // Full party heal & reset biome X-item stages
    state.party.forEach(fullHealPokemon);
    state.xItemStages = {};
  } else {
    // Persist HP, PP, status, held items, and stat stages within biome!
    state.party.forEach(prepareForNextWaveInBiome);
  }

  // Ensure activePartyIndex points to a living Pokémon
  ensureValidActivePartyIndex(state);

  clearBattleTransformations(state);
  const rng = new SeededRng(state.rngState);
  const shinyCharmStacks = state.party.reduce((sum, p) => sum + getHeldItemCount(p, 'shiny_charm'), 0);
  state.encounter = generateEncounter(
    state.wave,
    biome,
    rng,
    state.lureWavesRemaining > 0,
    shinyCharmStacks,
    undefined,
    state.echoTeamSnapshot,
    state.echoSourceLabel,
    state.runConfig
  );
  state.rngState = rng.state;
  // Ensure every run has an Adventure Map (migrates legacy non-map saves seamlessly — HYP-204)
  if (!state.adventureMap) {
    const act = Math.max(1, Math.floor((state.wave - 1) / 10) + 1);
    state.adventureMap = generateAdventureMap(act, biome.id, state.seed);
  }
  state.phase = 'map';
  state.lootOptions = [];
  state.updatedAt = Date.now();

  return {
    biomeChanged,
    newBiomeName: biomeChanged ? biome.name : undefined,
    classicVictory: false,
  };
}
