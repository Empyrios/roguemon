import {
  ChampionPokemonSnapshot,
  EggTier,
  HallOfFameEntry,
  IncubatorEgg,
  MetaSave,
  PlayerMode,
  PokemonInstance,
  ProgressionMode,
  RunState,
  SaveBundle,
  ShinyTier,
  StarterUnlock,
} from '../types/pokemon';
import type { CoopBattleState, MultiplayerRoomState } from '../engine/multiplayerEngine';
import { getBaseStarterId, getSpecies, INITIAL_UNLOCKED_STARTERS, STARTER_SPECIES } from '../data/species';
import { NATURE_LIST } from '../data/natures';
import { safeParseJson, sanitizeRunState, stripDangerousKeys } from './saveValidator';

const META_KEY = 'roguemon_meta_v1';
const RUN_KEY = 'roguemon_active_run_v1';
const MP_SESSION_KEY = 'roguemon_mp_session_v1';
export const SAVE_VERSION = 2;

export interface MultiplayerSessionSnapshot {
  roomCode: string;
  role: 'host' | 'guest';
  guestName?: string;
  room: MultiplayerRoomState | null;
  coopBattle: CoopBattleState | null;
  updatedAt: number;
}

export function loadMultiplayerSession(): MultiplayerSessionSnapshot | null {
  try {
    const raw = localStorage.getItem(MP_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MultiplayerSessionSnapshot>;
    if (!parsed || typeof parsed.roomCode !== 'string' || !parsed.roomCode.trim()) return null;
    if (parsed.role !== 'host' && parsed.role !== 'guest') return null;
    return {
      roomCode: parsed.roomCode.trim().toUpperCase(),
      role: parsed.role,
      guestName: typeof parsed.guestName === 'string' ? parsed.guestName : undefined,
      room: parsed.room ?? null,
      coopBattle: parsed.coopBattle ?? null,
      updatedAt: parsed.updatedAt ?? Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveMultiplayerSession(session: MultiplayerSessionSnapshot | null): void {
  try {
    if (!session) {
      localStorage.removeItem(MP_SESSION_KEY);
    } else {
      localStorage.setItem(MP_SESSION_KEY, JSON.stringify({ ...session, updatedAt: Date.now() }));
    }
  } catch {
    // Ignore quota errors gracefully
  }
}

export function normalizeRunModes(run: RunState): RunState {
  const progressionMode: ProgressionMode =
    run.progressionMode ?? (run.mode === 'endless' ? 'endless' : 'classic');
  const playerMode: PlayerMode =
    run.playerMode ??
    (run.mode === 'coop'
      ? 'coop'
      : run.mode === 'versus'
        ? 'versus'
        : run.multiplayerRoomId
          ? 'coop'
          : 'solo');
  return {
    ...run,
    progressionMode,
    playerMode,
    relics: Array.isArray(run.relics) ? run.relics : [],
  };
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(META_KEY);
    localStorage.removeItem(RUN_KEY);
    localStorage.removeItem(MP_SESSION_KEY);
    localStorage.removeItem('roguemon_multiplayer_room_v1');
  } catch {
    // Ignore storage errors gracefully
  }
}

export function createDefaultMetaSave(): MetaSave {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const starters: Record<number, StarterUnlock> = {};
  for (const sp of STARTER_SPECIES) {
    const unlocked = INITIAL_UNLOCKED_STARTERS.includes(sp.id);
    starters[sp.id] = {
      speciesId: sp.id,
      unlocked,
      shinyUnlocked: false,
      unlockedShinyTiers: [],
      candies: unlocked ? 2 : 0,
      costReductions: 0,
      passiveUnlocked: false,
      seen: unlocked,
      caughtCount: unlocked ? 1 : 0,
      unlockedAbilities: [sp.abilities[0]],
      unlockedNatures: ['hardy', 'adamant', 'modest', 'timid', 'jolly', 'bold', 'calm'],
    };
  }

  return {
    version: SAVE_VERSION,
    starters,
    vouchers: 5, // Give new players 5 starter Egg Vouchers to try the Gacha!
    eggs: [],
    highestWaveClassic: 0,
    highestWaveEndless: 0,
    classicClears: 0,
    totalRuns: 0,
    totalCaught: INITIAL_UNLOCKED_STARTERS.length,
    hallOfFame: [],
    metaShards: 30, // Starter Meta Shards so new players can explore the Skill Tree
    skillTree: {},
    achievements: {},
    speciesMastery: {},
    runHistory: [],
    maxAscensionUnlocked: 0,
    dailyCompletions: [],
    settings: {
      muted: false,
      volume: 0.45,
      lowHpBeep: false,
      haptics: true,
      battleSpeed: 1,
      reducedMotion: prefersReducedMotion,
    },
  };
}

export function loadMetaSave(): MetaSave {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return createDefaultMetaSave();
    const parsed = JSON.parse(raw) as Partial<MetaSave>;
    const defaults = createDefaultMetaSave();
    // Merge any newly added starter species seamlessly
    const mergedStarters: Record<number, StarterUnlock> = { ...defaults.starters };
    if (parsed.starters) {
      for (const [k, v] of Object.entries(parsed.starters)) {
        const id = Number(k);
        if (mergedStarters[id]) {
          mergedStarters[id] = {
            ...mergedStarters[id],
            ...v,
            // Ensure newly added default starters are unlocked on existing saves too!
            unlocked: Boolean(v.unlocked || INITIAL_UNLOCKED_STARTERS.includes(id)),
            seen: Boolean(v.seen || v.unlocked || INITIAL_UNLOCKED_STARTERS.includes(id)),
          };
        }
      }
    }
    return {
      ...defaults,
      ...parsed,
      starters: mergedStarters,
      hallOfFame: Array.isArray(parsed.hallOfFame) ? parsed.hallOfFame : [],
      metaShards: typeof parsed.metaShards === 'number' ? parsed.metaShards : defaults.metaShards,
      skillTree: parsed.skillTree && typeof parsed.skillTree === 'object' ? parsed.skillTree : {},
      achievements: parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : {},
      speciesMastery: parsed.speciesMastery && typeof parsed.speciesMastery === 'object' ? parsed.speciesMastery : {},
      runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory : [],
      maxAscensionUnlocked: typeof parsed.maxAscensionUnlocked === 'number' ? parsed.maxAscensionUnlocked : 0,
      dailyCompletions: Array.isArray(parsed.dailyCompletions) ? parsed.dailyCompletions : [],
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createDefaultMetaSave();
  }
}

export function saveMetaSave(meta: MetaSave): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadActiveRun(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const parsed = safeParseJson(raw);
    if (!parsed.ok) return null;
    const sanitized = sanitizeRunState(parsed.data);
    return sanitized ? normalizeRunModes(sanitized) : null;
  } catch {
    return null;
  }
}

export function saveActiveRun(run: RunState | null): void {
  try {
    if (!run) {
      localStorage.removeItem(RUN_KEY);
    } else {
      localStorage.setItem(RUN_KEY, JSON.stringify({ ...run, updatedAt: Date.now() }));
    }
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getEffectiveStarterCost(speciesId: number, unlock?: StarterUnlock): number {
  const sp = getSpecies(speciesId);
  const red = unlock?.costReductions ?? 0;
  return Math.max(1, sp.starterCost - red);
}

export function recordSpeciesSeen(meta: MetaSave, speciesId: number): MetaSave {
  const baseId = getBaseStarterId(speciesId);
  const entry = meta.starters[baseId];
  if (!entry || entry.seen) return meta;
  return {
    ...meta,
    starters: {
      ...meta.starters,
      [baseId]: { ...entry, seen: true },
    },
  };
}

export function recordSpeciesCaught(
  meta: MetaSave,
  speciesId: number,
  shiny: boolean,
  candiesAwarded: number,
  abilityId?: string,
  natureId?: string,
  shinyTier: ShinyTier = shiny ? 1 : 0
): MetaSave {
  const baseId = getBaseStarterId(speciesId);
  const existing = meta.starters[baseId];
  if (!existing) return meta;

  const unlockedAbilities = abilityId && !existing.unlockedAbilities.includes(abilityId)
    ? [...existing.unlockedAbilities, abilityId]
    : existing.unlockedAbilities;

  const unlockedNatures = natureId && !existing.unlockedNatures.includes(natureId)
    ? [...existing.unlockedNatures, natureId]
    : existing.unlockedNatures;

  const prevTiers = existing.unlockedShinyTiers ?? (existing.shinyUnlocked ? [1] : []);
  const unlockedShinyTiers: ShinyTier[] =
    shinyTier > 0 && !prevTiers.includes(shinyTier) ? [...prevTiers, shinyTier].sort() : prevTiers;

  return {
    ...meta,
    totalCaught: meta.totalCaught + 1,
    starters: {
      ...meta.starters,
      [baseId]: {
        ...existing,
        unlocked: true,
        seen: true,
        shinyUnlocked: existing.shinyUnlocked || shiny || shinyTier > 0,
        unlockedShinyTiers,
        candies: existing.candies + candiesAwarded,
        caughtCount: existing.caughtCount + 1,
        unlockedAbilities,
        unlockedNatures,
      },
    },
  };
}

export function purchaseCostReduction(meta: MetaSave, speciesId: number): MetaSave | null {
  const entry = meta.starters[speciesId];
  if (!entry || !entry.unlocked || entry.costReductions >= 2) return null;
  const cost = entry.costReductions === 0 ? 5 : 10;
  if (entry.candies < cost) return null;
  return {
    ...meta,
    starters: {
      ...meta.starters,
      [speciesId]: {
        ...entry,
        candies: entry.candies - cost,
        costReductions: entry.costReductions + 1,
      },
    },
  };
}

export function purchasePassiveUnlock(meta: MetaSave, speciesId: number): MetaSave | null {
  const entry = meta.starters[speciesId];
  if (!entry || !entry.unlocked || entry.passiveUnlocked) return null;
  const cost = 8;
  if (entry.candies < cost) return null;
  return {
    ...meta,
    starters: {
      ...meta.starters,
      [speciesId]: {
        ...entry,
        candies: entry.candies - cost,
        passiveUnlocked: true,
      },
    },
  };
}

// === EGG GACHA ===
const EGG_WAVES: Record<EggTier, number> = {
  common: 5,
  rare: 10,
  epic: 18,
  legendary: 30,
  manaphy: 20,
};

export function pullEggFromGacha(
  meta: MetaSave,
  machine: 'shiny' | 'legendary' | 'move'
): { meta: MetaSave; egg: IncubatorEgg } | null {
  if (meta.vouchers <= 0) return null;
  if (meta.eggs.length >= 24) return null;

  const r = Math.random();
  let tier: EggTier = 'common';
  if (machine === 'legendary') {
    if (r < 0.08) tier = 'legendary';
    else if (r < 0.12) tier = 'manaphy';
    else if (r < 0.30) tier = 'epic';
    else if (r < 0.62) tier = 'rare';
  } else {
    if (r < 0.04) tier = 'legendary';
    else if (r < 0.07) tier = 'manaphy';
    else if (r < 0.22) tier = 'epic';
    else if (r < 0.55) tier = 'rare';
  }

  let pool = STARTER_SPECIES.filter((s) => (s.eggTier ?? 'common') === tier);
  if (pool.length === 0) pool = STARTER_SPECIES;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const shinyOdds = machine === 'shiny' ? 1 / 12 : 1 / 32;
  const totalWaves = EGG_WAVES[tier];

  const egg: IncubatorEgg = {
    id: `egg_${Date.now().toString(36)}_${Math.floor(Math.random() * 9999)}`,
    tier,
    speciesId: picked.id,
    wavesRemaining: totalWaves,
    totalWaves,
    shiny: Math.random() < shinyOdds,
  };

  return {
    egg,
    meta: {
      ...meta,
      vouchers: meta.vouchers - 1,
      eggs: [...meta.eggs, egg],
    },
  };
}

export function tickEggIncubators(meta: MetaSave): {
  meta: MetaSave;
  hatched: Array<{ speciesId: number; shiny: boolean; tier: EggTier; candies: number }>;
} {
  if (meta.eggs.length === 0) return { meta, hatched: [] };

  const remaining: IncubatorEgg[] = [];
  const hatched: Array<{ speciesId: number; shiny: boolean; tier: EggTier; candies: number }> = [];
  let updatedMeta = meta;

  for (const egg of meta.eggs) {
    const nextWaves = egg.wavesRemaining - 1;
    if (nextWaves <= 0) {
      const candies = egg.shiny ? 6 : egg.tier === 'legendary' ? 4 : 3;
      const sp = getSpecies(egg.speciesId);
      const randomNature = NATURE_LIST[Math.floor(Math.random() * NATURE_LIST.length)].id;
      const randomAbility = sp.abilities[Math.floor(Math.random() * sp.abilities.length)];
      updatedMeta = recordSpeciesCaught(updatedMeta, egg.speciesId, egg.shiny, candies, randomAbility, randomNature);
      hatched.push({ speciesId: egg.speciesId, shiny: egg.shiny, tier: egg.tier, candies });
    } else {
      remaining.push({ ...egg, wavesRemaining: nextWaves });
    }
  }

  return {
    meta: { ...updatedMeta, eggs: remaining },
    hatched,
  };
}

// === CROSS-DEVICE JSON EXPORT / IMPORT ===
export function buildSaveBundle(meta: MetaSave, activeRun: RunState | null): SaveBundle {
  return {
    version: SAVE_VERSION,
    exportedAt: Date.now(),
    meta,
    activeRun,
  };
}

export function exportSaveJson(meta: MetaSave, activeRun: RunState | null): string {
  return JSON.stringify(buildSaveBundle(meta, activeRun), null, 2);
}

export function parseSaveJson(jsonText: string): { ok: true; bundle: SaveBundle } | { ok: false; error: string } {
  const safe = safeParseJson(jsonText);
  if (!safe.ok) return safe;
  try {
    const parsed = stripDangerousKeys(safe.data) as Partial<SaveBundle>;
    if (!parsed || typeof parsed !== 'object' || !parsed.meta || typeof parsed.meta !== 'object') {
      return { ok: false, error: 'Invalid Roguemon save file: missing meta data.' };
    }
    if (!parsed.meta.starters || typeof parsed.meta.starters !== 'object') {
      return { ok: false, error: 'Invalid Roguemon save file: missing starter unlocks.' };
    }
    const defaults = createDefaultMetaSave();
    const mergedStarters: Record<number, StarterUnlock> = { ...defaults.starters };
    for (const [k, v] of Object.entries(parsed.meta.starters)) {
      const id = Number(k);
      if (mergedStarters[id] && v && typeof v === 'object') {
        mergedStarters[id] = { ...mergedStarters[id], ...v };
      }
    }
    const meta: MetaSave = {
      ...defaults,
      ...parsed.meta,
      starters: mergedStarters,
      hallOfFame: Array.isArray(parsed.meta.hallOfFame) ? parsed.meta.hallOfFame.slice(0, 100) : [],
      settings: { ...defaults.settings, ...(parsed.meta.settings ?? {}) },
    };
    const sanitizedRun = parsed.activeRun ? sanitizeRunState(parsed.activeRun) : null;
    const activeRun = sanitizedRun ? normalizeRunModes(sanitizedRun) : null;
    return {
      ok: true,
      bundle: {
        version: parsed.version ?? SAVE_VERSION,
        exportedAt: parsed.exportedAt ?? Date.now(),
        meta,
        activeRun,
      },
    };
  } catch (err) {
    return { ok: false, error: `Could not validate save bundle: ${(err as Error).message}` };
  }
}

export function downloadSaveFile(meta: MetaSave, activeRun: RunState | null): void {
  const json = exportSaveJson(meta, activeRun);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `roguemon-save-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// === PERSONAL HALL OF FAME & ECHO SNAPSHOTS (HYP-168 & HYP-169) ===
export function snapshotPokemonForHallOfFame(mon: PokemonInstance): ChampionPokemonSnapshot {
  return {
    speciesId: mon.speciesId,
    nickname: mon.nickname,
    level: mon.level,
    maxHp: mon.maxHp,
    stats: { ...mon.stats },
    ivs: { ...mon.ivs },
    natureId: mon.natureId,
    abilityId: mon.abilityId,
    passiveUnlocked: mon.passiveUnlocked,
    gender: mon.gender,
    shiny: mon.shiny,
    shinyTier: mon.shinyTier,
    customFormId: mon.customFormId,
    typeOverrides: mon.typeOverrides ? [...mon.typeOverrides] : undefined,
    statMultipliers: mon.statMultipliers ? { ...mon.statMultipliers } : undefined,
    moves: mon.moves.map((m) => m.moveId),
    heldItems: mon.heldItems.map((h) => ({ ...h })),
    fusion: mon.fusion ? structuredClone(mon.fusion) : undefined,
    teraType: mon.teraType,
  };
}

export function recordHallOfFameEntry(
  meta: MetaSave,
  run: RunState,
  extra?: { partnerName?: string; partnerParty?: PokemonInstance[]; defeatedEcho?: boolean }
): MetaSave {
  const existing = meta.hallOfFame ?? [];
  // Idempotent by runId so reload/reconnect never duplicates Hall of Fame records
  if (existing.some((e) => e.runId === run.runId)) {
    return meta;
  }

  const normalized = normalizeRunModes(run);
  const combinedParty =
    normalized.playerMode === 'coop' && extra?.partnerParty && extra.partnerParty.length > 0
      ? [...run.party.slice(0, 3), ...extra.partnerParty.slice(0, 3)]
      : run.party;

  const entry: HallOfFameEntry = {
    id: `hof_${run.runId}_${Date.now().toString(36)}`,
    runId: run.runId,
    completedAt: Date.now(),
    progressionMode: normalized.progressionMode ?? 'classic',
    playerMode: normalized.playerMode ?? 'solo',
    seed: run.seed,
    wavesCleared: Math.max(run.wavesCleared, run.wave),
    pokemonCaught: run.pokemonCaught,
    goldFinal: run.gold,
    durationMs: Math.max(0, Date.now() - run.startedAt),
    partnerName: extra?.partnerName,
    defeatedEcho: Boolean(extra?.defeatedEcho || (run.echoTeamSnapshot && run.echoTeamSnapshot.length > 0)),
    relics: (run.relics ?? []).map((r) => ({ ...r })),
    team: combinedParty.map(snapshotPokemonForHallOfFame),
  };

  return {
    ...meta,
    hallOfFame: [entry, ...existing].slice(0, 100),
  };
}

/**
 * Resolve the immutable Echo champion snapshot for a new run:
 * - Solo runs use the latest completed solo Classic run (or any latest completed run if none).
 * - Co-op runs use the latest completed Co-op run where available, falling back to latest completed run.
 */
export function getLatestEchoHallEntry(
  meta: MetaSave,
  playerMode: PlayerMode
): HallOfFameEntry | null {
  const entries = meta.hallOfFame ?? [];
  if (entries.length === 0) return null;
  const modeMatch = entries.find((e) => e.playerMode === playerMode && e.team.length > 0);
  if (modeMatch) return modeMatch;
  return entries.find((e) => e.team.length > 0) ?? null;
}
