import { BaseStats, CustomFormId, Gender, MoveSlot, PokemonInstance, ShinyTier } from '../types/pokemon';
import { getSpecies } from '../data/species';
import { getMove } from '../data/moves';
import { NATURE_LIST } from '../data/natures';
import { getCustomForm } from '../data/customForms';
import { SeededRng } from './prng';
import {
  calculateStats,
  createDefaultStatStages,
  createDefaultVolatiles,
  expForLevel,
} from './stats';

let uidCounter = 1;
function makeUid(rng: SeededRng): string {
  uidCounter += 1;
  return `mon_${Date.now().toString(36)}_${uidCounter}_${rng.int(1000, 9999)}`;
}

export function buildMovesForLevel(speciesId: number, level: number): MoveSlot[] {
  const sp = getSpecies(speciesId);
  const eligible = sp.learnset
    .filter((entry) => entry.level <= level)
    .map((entry) => entry.moveId);

  // Deduplicate keeping the latest learned moves (up to 4)
  const unique: string[] = [];
  for (let i = eligible.length - 1; i >= 0; i--) {
    if (!unique.includes(eligible[i])) {
      unique.unshift(eligible[i]);
    }
    if (unique.length >= 4) break;
  }

  if (unique.length === 0) {
    unique.push('tackle');
  }

  return unique.map((moveId) => {
    const def = getMove(moveId);
    return { moveId: def.id, pp: def.pp, maxPp: def.pp };
  });
}

export interface CreatePokemonOptions {
  speciesId: number;
  level: number;
  rng: SeededRng;
  shiny?: boolean;
  shinyTier?: ShinyTier;
  customFormId?: CustomFormId;
  natureId?: string;
  abilityId?: string;
  passiveUnlocked?: boolean;
  gender?: Gender;
  ivs?: BaseStats;
  isBoss?: boolean;
  bossShields?: number;
}

export function createPokemonInstance(opts: CreatePokemonOptions): PokemonInstance {
  const sp = getSpecies(opts.speciesId);
  const ivs: BaseStats = opts.ivs ?? {
    hp: opts.rng.int(10, 31),
    atk: opts.rng.int(10, 31),
    def: opts.rng.int(10, 31),
    spa: opts.rng.int(10, 31),
    spd: opts.rng.int(10, 31),
    spe: opts.rng.int(10, 31),
  };

  const natureId = opts.natureId ?? opts.rng.pick(NATURE_LIST).id;
  const abilityId = opts.abilityId ?? opts.rng.pick(sp.abilities);
  const gender: Gender = opts.gender ?? (opts.rng.chance(0.5) ? 'M' : 'F');
  const stats = calculateStats(sp.baseStats, ivs, opts.level, natureId, opts.customFormId);

  // Bosses get an HP boost proportional to shields so multi-segment bars feel epic
  const maxHp = opts.isBoss ? Math.floor(stats.hp * 1.45) : stats.hp;
  const bossShields = opts.isBoss ? (opts.bossShields ?? 2) : undefined;

  const moves = buildMovesForLevel(sp.id, opts.level);
  const form = getCustomForm(opts.customFormId);
  if (form && !moves.some((m) => m.moveId === form.bonusMoveId)) {
    const bonusDef = getMove(form.bonusMoveId);
    const slot: MoveSlot = { moveId: bonusDef.id, pp: bonusDef.pp, maxPp: bonusDef.pp };
    if (moves.length < 4) moves.push(slot);
    else moves[moves.length - 1] = slot;
  }

  return {
    uid: makeUid(opts.rng),
    speciesId: sp.id,
    level: opts.level,
    exp: expForLevel(opts.level),
    nextLevelExp: expForLevel(opts.level + 1),
    hp: maxHp,
    maxHp,
    stats: { ...stats, hp: maxHp },
    ivs,
    natureId,
    abilityId,
    passiveUnlocked: opts.passiveUnlocked ?? false,
    gender,
    shiny: Boolean(opts.shiny || (opts.shinyTier && opts.shinyTier > 0)),
    shinyTier: opts.shinyTier ?? (opts.shiny ? 1 : 0),
    customFormId: opts.customFormId,
    status: null,
    sleepTurns: 0,
    moves,
    heldItems: [],
    statStages: createDefaultStatStages(),
    volatiles: createDefaultVolatiles(),
    isBoss: opts.isBoss,
    bossShields,
    bossMaxShields: bossShields,
  };
}

export function getDisplayName(mon: PokemonInstance): string {
  const base = mon.nickname || getSpecies(mon.speciesId).name;
  const form = getCustomForm(mon.customFormId);
  return form ? `${form.name} ${base}` : base;
}

export function recalculatePokemonStats(mon: PokemonInstance): void {
  const sp = getSpecies(mon.speciesId);
  const oldMax = mon.maxHp;
  let base = sp.baseStats;
  if (mon.fusion) {
    const sec = getSpecies(mon.fusion.secondarySpeciesId).baseStats;
    const blend = (x: number, y: number) => Math.min(220, Math.round(((x + y) / 2) * 1.04));
    base = {
      hp: blend(base.hp, sec.hp),
      atk: blend(base.atk, sec.atk),
      def: blend(base.def, sec.def),
      spa: blend(base.spa, sec.spa),
      spd: blend(base.spd, sec.spd),
      spe: blend(base.spe, sec.spe),
    };
  }
  const newStats = calculateStats(
    base,
    mon.ivs,
    mon.level,
    mon.natureId,
    mon.customFormId,
    mon.statMultipliers
  );
  const hpGain = Math.max(0, newStats.hp - oldMax);
  mon.stats = newStats;
  mon.maxHp = newStats.hp;
  if (mon.hp > 0) {
    mon.hp = Math.min(mon.maxHp, Math.max(1, mon.hp + hpGain));
  }
  mon.nextLevelExp = expForLevel(mon.level + 1);
}

/** Returns any new move IDs learned at `newLevel` that the Pokémon doesn't already know */
export function getNewMovesAtLevel(mon: PokemonInstance, newLevel: number): string[] {
  const sp = getSpecies(mon.speciesId);
  const known = new Set(mon.moves.map((m) => m.moveId));
  return sp.learnset
    .filter((e) => e.level === newLevel && !known.has(e.moveId))
    .map((e) => e.moveId);
}

/** Evolve a Pokémon in-place to its evolution target, updating stats and ability */
export function evolvePokemon(mon: PokemonInstance, targetSpeciesId: number): string[] {
  const oldSp = getSpecies(mon.speciesId);
  const newSp = getSpecies(targetSpeciesId);
  const oldAbilityIndex = Math.max(0, oldSp.abilities.indexOf(mon.abilityId));
  mon.speciesId = newSp.id;
  mon.abilityId = newSp.abilities[oldAbilityIndex] ?? newSp.abilities[0];
  recalculatePokemonStats(mon);

  // Check for evolution-level moves
  const known = new Set(mon.moves.map((m) => m.moveId));
  return newSp.learnset
    .filter((e) => e.level <= mon.level && e.level >= Math.max(1, mon.level - 2) && !known.has(e.moveId))
    .map((e) => e.moveId);
}

/** Full biome-transition heal (HP, PP, Status, clears battle stat stages & volatiles) */
export function fullHealPokemon(mon: PokemonInstance): void {
  mon.hp = mon.maxHp;
  mon.status = null;
  mon.sleepTurns = 0;
  mon.moves.forEach((m) => {
    m.pp = m.maxPp;
  });
  mon.statStages = createDefaultStatStages();
  mon.volatiles = createDefaultVolatiles();
}

/** Clear volatile battle-only flags between waves while preserving HP, PP, status, and stat stages within a biome */
export function prepareForNextWaveInBiome(mon: PokemonInstance): void {
  mon.volatiles = createDefaultVolatiles();
}
