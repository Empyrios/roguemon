import {
  ActiveEncounter,
  CustomFormId,
  HallOfFameEntry,
  MetaSave,
  PokemonInstance,
} from '../types/pokemon';
import { recalculatePokemonStats } from '../engine/pokemonFactory';
import { createEchoFinaleEncounter } from '../engine/runEngine';
import { SeededRng } from '../engine/prng';

export type ExceptionalTraitId = 'alpha' | 'perfect' | 'awakened' | 'ancient';

export interface ExceptionalTraitDef {
  id: ExceptionalTraitId;
  label: string;
  icon: string;
  auraColor: string;
  description: string;
}

export const EXCEPTIONAL_TRAITS: Record<ExceptionalTraitId, ExceptionalTraitDef> = {
  alpha: {
    id: 'alpha',
    label: 'ALPHA',
    icon: '🔴',
    auraColor: 'rgba(239,68,68,0.85)',
    description: 'Alpha Individual: +15% all stats & bonus Bounty Gold/Candies.',
  },
  perfect: {
    id: 'perfect',
    label: 'PERFECT',
    icon: '💎',
    auraColor: 'rgba(56,189,248,0.85)',
    description: 'Perfect Specimen: Flawless 31 IVs across all six stats.',
  },
  awakened: {
    id: 'awakened',
    label: 'AWAKENED',
    icon: '⚡',
    auraColor: 'rgba(250,204,21,0.85)',
    description: 'Awakened Individual: Passive ability unlocked & +8% offensive power.',
  },
  ancient: {
    id: 'ancient',
    label: 'ANCIENT',
    icon: '🗿',
    auraColor: 'rgba(168,85,247,0.85)',
    description: 'Ancient Form: Forgotten resilience (+12% Def/SpD) & primordial aura.',
  },
};

/**
 * Apply an exceptional trait (Alpha, Perfect Specimen, Awakened, Ancient) to a Pokémon instance
 * (HYP-164, HYP-212, HYP-214, HYP-215, HYP-216).
 */
export function applyExceptionalTrait(mon: PokemonInstance, trait: ExceptionalTraitId): PokemonInstance {
  switch (trait) {
    case 'alpha':
      mon.statMultipliers = {
        ...(mon.statMultipliers ?? {}),
        hp: (mon.statMultipliers?.hp ?? 1) * 1.15,
        atk: (mon.statMultipliers?.atk ?? 1) * 1.15,
        def: (mon.statMultipliers?.def ?? 1) * 1.15,
        spa: (mon.statMultipliers?.spa ?? 1) * 1.15,
        spd: (mon.statMultipliers?.spd ?? 1) * 1.15,
        spe: (mon.statMultipliers?.spe ?? 1) * 1.1,
      };
      break;
    case 'perfect':
      mon.ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
      break;
    case 'awakened':
      mon.passiveUnlocked = true;
      mon.statMultipliers = {
        ...(mon.statMultipliers ?? {}),
        atk: (mon.statMultipliers?.atk ?? 1) * 1.08,
        spa: (mon.statMultipliers?.spa ?? 1) * 1.08,
      };
      break;
    case 'ancient':
      mon.statMultipliers = {
        ...(mon.statMultipliers ?? {}),
        def: (mon.statMultipliers?.def ?? 1) * 1.12,
        spd: (mon.statMultipliers?.spd ?? 1) * 1.12,
      };
      break;
  }
  recalculatePokemonStats(mon);
  mon.hp = mon.maxHp;
  return mon;
}

/**
 * Inherit a permanent +5% combat essence boost when defeating an exceptional foe (HYP-218).
 */
export function inheritDefeatedTrait(victor: PokemonInstance, stat: 'atk' | 'spa' | 'spe' | 'def'): void {
  victor.statMultipliers = {
    ...(victor.statMultipliers ?? {}),
    [stat]: Math.min(2.5, (victor.statMultipliers?.[stat] ?? 1) * 1.05),
  };
  recalculatePokemonStats(victor);
}

/**
 * Distinct mechanical combat passives for all 14 Custom Forms (HYP-147).
 */
export function getCustomFormCombatPassive(formId?: CustomFormId): {
  offenseMult: number;
  defenseMult: number;
  lifestealBonus: number;
  goldMult: number;
  label: string;
} {
  switch (formId) {
    case 'shadow':
      return { offenseMult: 1.14, defenseMult: 1.06, lifestealBonus: 0, goldMult: 1, label: 'Glass Shadow (+14% DMG)' };
    case 'radiant':
      return { offenseMult: 1.06, defenseMult: 0.92, lifestealBonus: 0.06, goldMult: 1, label: 'Radiant Grace (+6% drain, -8% taken)' };
    case 'crystal':
      return { offenseMult: 1.04, defenseMult: 0.88, lifestealBonus: 0, goldMult: 1.1, label: 'Prism Carapace (-12% taken)' };
    case 'volcanic':
      return { offenseMult: 1.12, defenseMult: 1.0, lifestealBonus: 0, goldMult: 1, label: 'Magma Core (+12% DMG)' };
    case 'abyssal':
      return { offenseMult: 1.1, defenseMult: 0.94, lifestealBonus: 0.05, goldMult: 1, label: 'Abyssal Siphon (+10% DMG, +5% drain)' };
    case 'cyber':
      return { offenseMult: 1.08, defenseMult: 0.95, lifestealBonus: 0, goldMult: 1.15, label: 'Overclocked (+8% DMG, +15% Gold)' };
    case 'ancient':
      return { offenseMult: 1.08, defenseMult: 0.9, lifestealBonus: 0, goldMult: 1, label: 'Primordial Might (+8% DMG, -10% taken)' };
    case 'frostborn':
      return { offenseMult: 1.09, defenseMult: 0.93, lifestealBonus: 0, goldMult: 1, label: 'Permafrost (+9% DMG, -7% taken)' };
    case 'stormforged':
      return { offenseMult: 1.12, defenseMult: 0.98, lifestealBonus: 0, goldMult: 1, label: 'Tempest Surge (+12% DMG)' };
    case 'venomous':
      return { offenseMult: 1.1, defenseMult: 0.96, lifestealBonus: 0.04, goldMult: 1, label: 'Toxic Fang (+10% DMG, +4% drain)' };
    case 'astral':
      return { offenseMult: 1.11, defenseMult: 0.94, lifestealBonus: 0, goldMult: 1.1, label: 'Astral Resonance (+11% DMG)' };
    case 'gilded':
      return { offenseMult: 1.05, defenseMult: 0.96, lifestealBonus: 0, goldMult: 1.45, label: 'Gilded Aura (+45% Gold)' };
    case 'bloodmoon':
      return { offenseMult: 1.12, defenseMult: 1.02, lifestealBonus: 0.1, goldMult: 1, label: 'Crimson Harvest (+12% DMG, +10% drain)' };
    case 'prismatic':
      return { offenseMult: 1.14, defenseMult: 0.9, lifestealBonus: 0.05, goldMult: 1.25, label: 'Prismatic Apex (+14% DMG, -10% taken)' };
    default:
      return { offenseMult: 1, defenseMult: 1, lifestealBonus: 0, goldMult: 1, label: '' };
  }
}

/**
 * Upgrade a Pokémon move's max PP (and replenish PP) via Move Customisation (HYP-208).
 */
export function upgradePokemonMoveSlot(mon: PokemonInstance, moveIndex: number): boolean {
  const slot = mon.moves[moveIndex];
  if (!slot || slot.maxPp >= 64) return false;
  slot.maxPp = Math.min(64, slot.maxPp + 4);
  slot.pp = slot.maxPp;
  return true;
}

/**
 * Select the strongest historical Hall of Fame Champion team by total party level & stats
 * for Echo Arena & Strongest Historical Rematch (HYP-207, HYP-210, HYP-211).
 */
export function selectStrongestHallEntry(meta: MetaSave): HallOfFameEntry | null {
  const list = meta.hallOfFame ?? [];
  if (list.length === 0) return null;
  let best = list[0];
  let bestScore = -1;
  for (const entry of list) {
    const score = entry.team.reduce(
      (sum, m) => sum + m.level * 10 + m.maxHp + m.stats.atk + m.stats.spa + m.stats.spe,
      0
    );
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  return best;
}

export function createEchoArenaEncounter(
  entry: HallOfFameEntry,
  wave: number,
  seed: number,
  challengeLabel?: string
): ActiveEncounter {
  const rng = new SeededRng(seed ^ 0xec40);
  return createEchoFinaleEncounter(
    entry.team,
    wave,
    rng,
    challengeLabel ?? `Echo Arena · ${new Date(entry.completedAt).toLocaleDateString()}`
  );
}
