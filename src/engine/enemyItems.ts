import { EncounterType, PokemonInstance, PokemonType } from '../types/pokemon';
import { getSpecies } from '../data/species';
import { getItem, ITEM_LIST } from '../data/items';
import { addHeldItem, getEffectiveTypes } from './stats';
import { SeededRng } from './prng';

/**
 * Map a Pokémon type to its matching held_type booster item ID from ITEMS.
 */
function findTypeBoosterItemId(types: PokemonType[]): string | null {
  for (const t of types) {
    const match = ITEM_LIST.find((it) => it.category === 'held_type' && it.boostType === t);
    if (match) return match.id;
  }
  return null;
}

/**
 * Deterministically equip enemies with functional held items scaled to wave and encounter type (HYP-163).
 * Uses the exact same ITEMS definitions and battle engine triggers as player Pokémon.
 */
export function equipEnemyHeldItems(
  mon: PokemonInstance,
  wave: number,
  encounterType: EncounterType | 'elite' | 'rival',
  rng: SeededRng
): void {
  // Very early wild waves (1-9) stay clean so new runs have an approachable opening
  if (encounterType === 'wild' && wave < 10) return;

  const sp = getSpecies(mon.speciesId);
  const types = getEffectiveTypes(mon);
  const stabBooster = findTypeBoosterItemId(types);
  const canEvolve = Boolean(sp.evolution);
  const isBulky = mon.stats.def + mon.stats.spd >= mon.stats.atk + mon.stats.spa;

  const equip = (itemId: string, count = 1) => {
    const def = getItem(itemId);
    addHeldItem(mon, itemId, count, def.maxStack ?? 3);
  };

  if (encounterType === 'wild') {
    const chance = Math.min(0.38, 0.1 + wave * 0.002);
    if (!rng.chance(chance)) return;
    if (wave < 35) {
      equip(rng.chance(0.65) ? 'oran_berry' : (stabBooster ?? 'oran_berry'));
    } else if (wave < 90) {
      const pool = ['sitrus_berry', 'lum_berry', stabBooster ?? 'scope_lens'];
      equip(rng.pick(pool));
    } else {
      const pool = ['sitrus_berry', 'lum_berry', 'leftovers', stabBooster ?? 'scope_lens', 'quick_claw'];
      equip(rng.pick(pool));
    }
    return;
  }

  // Trainers, Elites, Rivals, and Bosses receive deliberate, synergistic item builds
  if (encounterType === 'trainer') {
    if (wave < 15) {
      if (rng.chance(0.55)) equip('oran_berry');
      return;
    }
    if (canEvolve && wave >= 20 && rng.chance(0.45)) {
      equip('eviolite_shard');
    } else if (stabBooster && rng.chance(0.6)) {
      equip(stabBooster);
    } else {
      equip(isBulky ? 'leftovers' : 'scope_lens');
    }
    if (wave >= 50) {
      equip(rng.chance(0.5) ? 'sitrus_berry' : 'lum_berry');
    }
    if (wave >= 110) {
      const latePool = ['focus_band', 'quick_claw', 'shell_bell', 'leftovers'];
      equip(rng.pick(latePool));
    }
    return;
  }

  // Bosses, Elites, and Rivals — meaningful progressive loadouts (gentle early, synergistic mid/late)
  if (wave < 30) {
    if (wave >= 12) {
      equip('oran_berry');
    }
    return;
  }

  // Slot 1: Offensive or role anchor
  if (stabBooster) {
    equip(stabBooster, wave >= 120 ? 2 : 1);
  } else {
    equip(isBulky ? 'leftovers' : 'scope_lens');
  }

  // Slot 2: Sustain / status protection
  if (wave >= 35) {
    equip(isBulky ? 'leftovers' : rng.chance(0.55) ? 'sitrus_berry' : 'lum_berry');
  }

  // Slot 3: Late-game tactical threat item (Wave 80+)
  if (wave >= 80) {
    const tacticalPool =
      wave >= 130
        ? ['focus_band', 'quick_claw', 'vampiric_fang', 'multi_lens', 'scope_lens']
        : ['focus_band', 'quick_claw', 'shell_bell', 'lum_berry'];
    equip(rng.pick(tacticalPool));
  }
}
