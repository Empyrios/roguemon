import { BaseStats, BattleStatKey, PokemonInstance, PokemonType, StatKey, StatStages, VolatileState } from '../types/pokemon';
import { getNatureMultiplier } from '../data/natures';
import { getSpecies } from '../data/species';
import { getCustomForm } from '../data/customForms';

export function createDefaultStatStages(): StatStages {
  return { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 };
}

export function createDefaultVolatiles(): VolatileState {
  return {
    confusionTurns: 0,
    flinched: false,
    leechSeed: false,
    protected: false,
    protectStreak: 0,
    toxicCounter: 0,
  };
}

export function clampStage(stage: number): number {
  return Math.max(-6, Math.min(6, stage));
}

export function getStatStageMultiplier(stage: number): number {
  const s = clampStage(stage);
  if (s >= 0) return (2 + s) / 2;
  return 2 / (2 - s);
}

export function getAccuracyStageMultiplier(stage: number): number {
  const s = clampStage(stage);
  if (s >= 0) return (3 + s) / 3;
  return 3 / (3 - s);
}

export function calculateStats(
  base: BaseStats,
  ivs: BaseStats,
  level: number,
  natureId: string,
  customFormId?: PokemonInstance['customFormId'],
  statMultipliers?: Partial<Record<StatKey, number>>
): BaseStats {
  const form = getCustomForm(customFormId);
  const mult = (k: StatKey) => (form ? form.statMults[k] : 1) * (statMultipliers?.[k] ?? 1);

  const rawHp = Math.floor(((2 * base.hp + ivs.hp) * level) / 100) + level + 10;
  const hp = Math.max(10, Math.floor(rawHp * mult('hp')));
  const calc = (statKey: 'atk' | 'def' | 'spa' | 'spd' | 'spe') => {
    const raw = Math.floor(((2 * base[statKey] + ivs[statKey]) * level) / 100) + 5;
    return Math.max(1, Math.floor(raw * getNatureMultiplier(natureId, statKey) * mult(statKey)));
  };
  return {
    hp,
    atk: calc('atk'),
    def: calc('def'),
    spa: calc('spa'),
    spd: calc('spd'),
    spe: calc('spe'),
  };
}

/** Effective Pokémon types including Active Transformation, Custom Variant Form & Type-Shifter Core mutations */
export function getEffectiveTypes(mon: PokemonInstance): PokemonType[] {
  if (mon.activeTransform?.overrideTypes && mon.activeTransform.overrideTypes.length > 0) {
    return mon.activeTransform.overrideTypes;
  }
  if (mon.typeOverrides && mon.typeOverrides.length > 0) {
    return mon.typeOverrides;
  }
  const sp = getSpecies(mon.speciesId);
  const form = getCustomForm(mon.customFormId);
  if (!form) return [...sp.types];
  if (sp.types.includes(form.addedType)) return [...sp.types];
  // Keep primary type + add/replace secondary with form's type
  return [sp.types[0], form.addedType];
}

/** Medium-Fast cubic EXP curve (clean, brisk pacing for roguelite waves) */
export function expForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor(0.8 * Math.pow(level, 3));
}

/** PokéRogue-style Level Cap per 10-wave biome bracket */
export function getLevelCapForWave(wave: number): number {
  const bracket = Math.floor((wave - 1) / 10); // 0 for waves 1-10, 1 for 11-20, ...
  if (bracket === 0) return 12;
  if (bracket === 1) return 20;
  if (bracket === 2) return 28;
  if (bracket === 3) return 36;
  if (bracket === 4) return 44;
  if (bracket === 5) return 52;
  if (bracket === 6) return 60;
  if (bracket === 7) return 68;
  if (bracket === 8) return 76;
  // Waves 91..200 scale smoothly up to 200; Endless scales beyond 200!
  return 76 + (bracket - 8) * 11;
}

/** Wild / Enemy level for a given wave */
export function getEnemyLevelForWave(wave: number, isBoss: boolean): number {
  const cap = getLevelCapForWave(wave);
  const biomeWave = ((wave - 1) % 10) + 1;
  const prevCap = wave <= 10 ? 5 : getLevelCapForWave(wave - 10);
  const ratio = (biomeWave - 1) / 9;
  const base = Math.round(prevCap + ratio * (cap - prevCap));
  if (isBoss) {
    // Scale boss level from current wave progression (+2 over wild baseline),
    // capped at the current wave's level cap (+1 from wave 50+) so bosses stay
    // challenging via shields & species pools without overwhelming level inflation.
    const maxBossLevel = cap + (wave >= 50 ? 1 : 0);
    return Math.max(5, Math.min(maxBossLevel, base + 2));
  }
  return Math.max(3, base);
}

/** Count how many stacks of a specific held item a Pokémon holds */
export function getHeldItemCount(mon: PokemonInstance, itemId: string): number {
  const found = mon.heldItems.find((h) => h.itemId === itemId);
  return found ? found.count : 0;
}

export function addHeldItem(mon: PokemonInstance, itemId: string, count = 1, maxStack = 99): void {
  const existing = mon.heldItems.find((h) => h.itemId === itemId);
  if (existing) {
    existing.count = Math.min(maxStack, existing.count + count);
  } else {
    mon.heldItems.push({ itemId, count: Math.min(maxStack, count) });
  }
}

export function removeHeldItem(mon: PokemonInstance, itemId: string, count = 1): boolean {
  const idx = mon.heldItems.findIndex((h) => h.itemId === itemId);
  if (idx === -1) return false;
  if (mon.heldItems[idx].count <= count) {
    mon.heldItems.splice(idx, 1);
  } else {
    mon.heldItems[idx].count -= count;
  }
  return true;
}

export function hasAbility(mon: PokemonInstance, abilityId: string): boolean {
  if (mon.abilityId === abilityId) return true;
  if (mon.fusion?.secondaryAbilityId === abilityId) return true;
  if (mon.passiveUnlocked) {
    const sp = getSpecies(mon.speciesId);
    if (sp.passiveAbility === abilityId) return true;
  }
  const form = getCustomForm(mon.customFormId);
  if (form?.bonusAbilityId === abilityId) return true;
  return false;
}

export function getEffectiveSpeed(mon: PokemonInstance): number {
  let spe = mon.stats.spe * getStatStageMultiplier(mon.statStages.spe);
  if (mon.status === 'PAR') spe *= 0.5;
  if (hasAbility(mon, 'swift_swim') || hasAbility(mon, 'chlorophyll')) {
    spe *= 1.25;
  }
  const stormStacks = getHeldItemCount(mon, 'enchant_storm_coil');
  const chronoStacks = getHeldItemCount(mon, 'enchant_chrono');
  if (stormStacks > 0) spe *= 1 + stormStacks * 0.12;
  if (chronoStacks > 0) spe *= 1 + chronoStacks * 0.15;
  if (mon.activeTransform?.statMults.spe) spe *= mon.activeTransform.statMults.spe;
  return Math.max(1, Math.floor(spe));
}

export function applyStatStageDelta(
  mon: PokemonInstance,
  stat: BattleStatKey,
  delta: number
): { appliedDelta: number; newStage: number } {
  const before = mon.statStages[stat];
  const after = clampStage(before + delta);
  mon.statStages[stat] = after;
  return { appliedDelta: after - before, newStage: after };
}
