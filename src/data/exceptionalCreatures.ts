import {
  ActiveEncounter,
  BiomeId,
  CustomFormId,
  EvolutionBranchOption,
  HallOfFameEntry,
  MetaSave,
  MoveUpgradeKind,
  PokemonInstance,
} from '../types/pokemon';
import { getMove } from './moves';
import { getSpecies } from './species';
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
    description: 'Alpha Individual: Larger intimidating presence (+15% stats, Alpha Aura +1 Atk/Def on entry, +50% Bounty Gold).',
  },
  perfect: {
    id: 'perfect',
    label: 'PERFECT',
    icon: '💎',
    auraColor: 'rgba(56,189,248,0.85)',
    description: 'Perfect Specimen: Flawless 31 IVs across all six stats with distinct crystalline discovery sheen.',
  },
  awakened: {
    id: 'awakened',
    label: 'AWAKENED',
    icon: '⚡',
    auraColor: 'rgba(250,204,21,0.85)',
    description: 'Awakened Individual: Unlocked within-run achievement passive & +8% offensive focus.',
  },
  ancient: {
    id: 'ancient',
    label: 'ANCIENT',
    icon: '🗿',
    auraColor: 'rgba(168,85,247,0.85)',
    description: 'Ancient Form: Forgotten primordial ability with tactical trade-off & +12% Def/SpD.',
  },
};

/**
 * Forgotten Abilities for Ancient Forms (HYP-212): each has a genuine battle effect & trade-off.
 */
export interface ForgottenAbilityDef {
  id: string;
  name: string;
  offenseMult: number;
  defenseMult: number;
  speedMult: number;
  recoilOnSuperEffective?: number;
  description: string;
}

export const FORGOTTEN_ABILITIES: Record<string, ForgottenAbilityDef> = {
  primordial_echo: {
    id: 'primordial_echo',
    name: 'Primordial Echo',
    offenseMult: 1.18,
    defenseMult: 1.0,
    speedMult: 1.0,
    recoilOnSuperEffective: 0.08,
    description: '+18% attack damage; takes 8% recoil when landing super-effective strikes.',
  },
  fossil_carapace: {
    id: 'fossil_carapace',
    name: 'Fossil Carapace',
    offenseMult: 1.0,
    defenseMult: 0.82,
    speedMult: 0.9,
    description: '-18% incoming damage while above 50% HP; -10% Speed.',
  },
  temporal_drift: {
    id: 'temporal_drift',
    name: 'Temporal Drift',
    offenseMult: 1.06,
    defenseMult: 1.08,
    speedMult: 1.18,
    description: '+18% Speed & +6% damage, but +8% incoming damage taken.',
  },
};

export const FORGOTTEN_ABILITY_IDS = Object.keys(FORGOTTEN_ABILITIES);

/**
 * Within-run Achievement-Triggered Awakened Passives (HYP-214).
 */
export interface AwakenedPassiveDef {
  id: string;
  name: string;
  triggerLabel: string;
  description: string;
}

export const AWAKENED_PASSIVES: Record<string, AwakenedPassiveDef> = {
  giant_slayer: {
    id: 'giant_slayer',
    name: 'Giant Slayer',
    triggerLabel: 'Defeat a Boss in this run',
    description: '+15% damage dealt to Boss & Elite foes.',
  },
  executioner_focus: {
    id: 'executioner_focus',
    name: 'Executioner Focus',
    triggerLabel: 'Score 3 Super-Effective KOs in this run',
    description: '+12% attack power and +10% crit surge.',
  },
  unbreakable_will: {
    id: 'unbreakable_will',
    name: 'Unbreakable Will',
    triggerLabel: 'Survive a hit below 25% HP',
    description: '-15% incoming damage whenever HP is below 50%.',
  },
};

/**
 * Inherited Traits unlocked permanently from defeating exceptional enemies (HYP-218).
 * Distinct from Candies, Mastery, and Skill Tree: equippable (max 1 per starter) with real trade-off.
 */
export interface InheritedTraitDef {
  id: string;
  name: string;
  sourceTrait: ExceptionalTraitId;
  offenseMult: number;
  defenseMult: number;
  speedMult: number;
  goldMult: number;
  description: string;
}

export const INHERITED_TRAITS: Record<string, InheritedTraitDef> = {
  alpha_ferocity: {
    id: 'alpha_ferocity',
    name: 'Alpha Ferocity',
    sourceTrait: 'alpha',
    offenseMult: 1.1,
    defenseMult: 1.05,
    speedMult: 1.0,
    goldMult: 1.0,
    description: '+10% damage dealt, but +5% damage taken.',
  },
  ancient_bastion: {
    id: 'ancient_bastion',
    name: 'Ancient Bastion',
    sourceTrait: 'ancient',
    offenseMult: 1.0,
    defenseMult: 0.9,
    speedMult: 0.95,
    goldMult: 1.0,
    description: '-10% damage taken, but -5% Speed.',
  },
  perfect_precision: {
    id: 'perfect_precision',
    name: 'Perfect Precision',
    sourceTrait: 'perfect',
    offenseMult: 1.06,
    defenseMult: 1.04,
    speedMult: 1.08,
    goldMult: 1.0,
    description: '+8% Speed & +6% damage, but +4% damage taken.',
  },
  divine_harmony: {
    id: 'divine_harmony',
    name: 'Divine Harmony',
    sourceTrait: 'awakened',
    offenseMult: 1.08,
    defenseMult: 1.06,
    speedMult: 1.0,
    goldMult: 1.15,
    description: '+8% damage & +15% Gold, but +6% damage taken.',
  },
};

export function getInheritedTraitIdForEnemy(enemy: PokemonInstance): string | null {
  if (enemy.speciesId === 493) return 'divine_harmony';
  if (!enemy.exceptionalTrait) return null;
  switch (enemy.exceptionalTrait) {
    case 'alpha':
      return 'alpha_ferocity';
    case 'ancient':
      return 'ancient_bastion';
    case 'perfect':
      return 'perfect_precision';
    case 'awakened':
      return 'divine_harmony';
  }
}

/**
 * Apply an exceptional trait (Alpha, Perfect Specimen, Awakened, Ancient) to a Pokémon instance
 * (HYP-164, HYP-212, HYP-214, HYP-215, HYP-216).
 */
export function applyExceptionalTrait(
  mon: PokemonInstance,
  trait: ExceptionalTraitId,
  rng?: SeededRng
): PokemonInstance {
  mon.exceptionalTrait = trait;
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
      mon.awakenedPassiveId = mon.awakenedPassiveId ?? 'executioner_focus';
      mon.statMultipliers = {
        ...(mon.statMultipliers ?? {}),
        atk: (mon.statMultipliers?.atk ?? 1) * 1.08,
        spa: (mon.statMultipliers?.spa ?? 1) * 1.08,
      };
      break;
    case 'ancient': {
      mon.statMultipliers = {
        ...(mon.statMultipliers ?? {}),
        def: (mon.statMultipliers?.def ?? 1) * 1.12,
        spd: (mon.statMultipliers?.spd ?? 1) * 1.12,
      };
      const pickIdx = rng
        ? Math.floor(rng.next() * FORGOTTEN_ABILITY_IDS.length)
        : mon.speciesId % FORGOTTEN_ABILITY_IDS.length;
      mon.ancientAbilityId = FORGOTTEN_ABILITY_IDS[pickIdx] ?? 'primordial_echo';
      if (!mon.customFormId) {
        mon.customFormId = 'ancient';
      }
      break;
    }
  }
  recalculatePokemonStats(mon);
  mon.hp = mon.maxHp;
  return mon;
}

/**
 * Evaluate within-run individual awakening milestones (HYP-214).
 * Triggers at most ONCE per individual Pokémon in a run (no farming/duplication).
 */
export function evaluateRunAwakening(mon: PokemonInstance): AwakenedPassiveDef | null {
  if (mon.awakenedPassiveId) return null; // Already awakened once this run
  const m = mon.runMilestones;
  if (!m) return null;

  let unlockedId: string | null = null;
  if (m.bossKos >= 1) unlockedId = 'giant_slayer';
  else if (m.superEffectiveKos >= 3) unlockedId = 'executioner_focus';
  else if (m.lowHpSurvivals >= 1) unlockedId = 'unbreakable_will';

  if (!unlockedId) return null;
  mon.awakenedPassiveId = unlockedId;
  if (!mon.exceptionalTrait) mon.exceptionalTrait = 'awakened';
  mon.passiveUnlocked = true;
  return AWAKENED_PASSIVES[unlockedId] ?? null;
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

export const MOVE_UPGRADE_DEFS: Record<
  MoveUpgradeKind,
  { kind: MoveUpgradeKind; label: string; shortTag: string; cost: number; requiresDamage: boolean; description: string }
> = {
  pp_boost: {
    kind: 'pp_boost',
    label: 'PP Mastery (+4 Max PP)',
    shortTag: '+PP',
    cost: 180,
    requiresDamage: false,
    description: '+4 Max PP (up to 64) and full PP restore.',
  },
  multi_strike: {
    kind: 'multi_strike',
    label: 'Echo Strike (+1 Bonus Hit)',
    shortTag: '+HIT',
    cost: 320,
    requiresDamage: true,
    description: 'Damaging move strikes an additional time for 35% power.',
  },
  siphon_heal: {
    kind: 'siphon_heal',
    label: 'Vital Siphon (20% Drain)',
    shortTag: 'DRAIN',
    cost: 300,
    requiresDamage: true,
    description: 'Restores 20% of damage dealt as HP.',
  },
  spread_arc: {
    kind: 'spread_arc',
    label: 'Arc Cleave (Shield-Break & Splash)',
    shortTag: 'ARC',
    cost: 340,
    requiresDamage: true,
    description: 'Strikes through Boss Shields harder and splashes 35% damage to the next foe.',
  },
};

/**
 * Upgrade a Pokémon move slot via Move Customisation (HYP-208).
 * Supports PP efficiency, additional hits, siphon healing, and spread/arc targeting.
 */
export function upgradePokemonMoveSlot(
  mon: PokemonInstance,
  moveIndex: number,
  kind: MoveUpgradeKind = 'pp_boost'
): boolean {
  const slot = mon.moves[moveIndex];
  if (!slot) return false;
  const moveDef = getMove(slot.moveId);
  const upDef = MOVE_UPGRADE_DEFS[kind];
  if (upDef.requiresDamage && (moveDef.category === 'status' || moveDef.power <= 0)) {
    return false;
  }

  if (kind === 'pp_boost') {
    if (slot.maxPp >= 64) return false;
    slot.maxPp = Math.min(64, slot.maxPp + 4);
    slot.pp = slot.maxPp;
    if (!slot.upgrade) {
      slot.upgrade = { kind: 'pp_boost', level: 1, label: upDef.shortTag };
    } else if (slot.upgrade.kind === 'pp_boost' && slot.upgrade.level < 2) {
      slot.upgrade.level += 1;
    }
    return true;
  }

  // Non-PP rare upgrades: max 1 distinct rare upgrade per move
  if (slot.upgrade && slot.upgrade.kind !== 'pp_boost') {
    return false;
  }
  slot.upgrade = { kind, level: 1, label: upDef.shortTag };
  return true;
}

/**
 * Compute branching custom evolution options for an evolving Pokémon (HYP-203).
 * Uses biome, held/bag items, and run milestones to offer meaningful choices + safe fallback.
 */
export function getBranchingEvolutions(
  mon: PokemonInstance,
  biomeId: BiomeId,
  bag: Record<string, number>
): EvolutionBranchOption[] {
  const sp = getSpecies(mon.speciesId);
  const branches: EvolutionBranchOption[] = [];

  // Special multi-target species: Eevee (#133)
  if (mon.speciesId === 133) {
    const biomeMap: Partial<Record<BiomeId, { id: number; label: string }>> = {
      volcano: { id: 136, label: 'Flareon (Volcano)' },
      desert: { id: 136, label: 'Flareon (Desert)' },
      lake: { id: 134, label: 'Vaporeon (Lake)' },
      beach: { id: 134, label: 'Vaporeon (Beach)' },
      power_plant: { id: 135, label: 'Jolteon (Power Plant)' },
      forest: { id: 470, label: 'Leafeon (Forest)' },
      snowfield: { id: 471, label: 'Glaceon (Snowfield)' },
      fairy_glade: { id: 700, label: 'Sylveon (Fairy Glade)' },
      abyss: { id: 197, label: 'Umbreon (Abyss)' },
      graveyard: { id: 197, label: 'Umbreon (Graveyard)' },
    };
    const primary = biomeMap[biomeId] ?? { id: 196, label: 'Espeon (Daylight)' };
    branches.push({
      targetSpeciesId: primary.id,
      label: primary.label,
      requirement: `Biome resonance (${biomeId})`,
      bonusDesc: 'Natural biome-attuned evolution.',
    });
    const altId = primary.id === 197 ? 196 : 197;
    branches.push({
      targetSpeciesId: altId,
      label: altId === 197 ? 'Umbreon (Lunar Branch)' : 'Espeon (Solar Branch)',
      requirement: 'Bond / Night-Day resonance',
      bonusDesc: 'Alternative mystic evolution branch.',
    });
    return branches;
  }

  if (!sp.evolution) return [];

  // Standard branch (always available)
  const targetSp = getSpecies(sp.evolution.targetId);
  branches.push({
    targetSpeciesId: sp.evolution.targetId,
    label: `${targetSp.name} (Classic)`,
    requirement: `Lv. ${sp.evolution.level ?? mon.level}`,
    bonusDesc: 'Standard evolution path.',
  });

  // Biome-Attuned Custom Branch (unlocked by biome + battle experience OR Form Catalyst in bag)
  const biomeFormMap: Partial<Record<BiomeId, CustomFormId>> = {
    volcano: 'volcanic',
    snowfield: 'frostborn',
    power_plant: 'stormforged',
    abyss: 'abyssal',
    space: 'astral',
    fairy_glade: 'radiant',
    cave: 'crystal',
    swamp: 'venomous',
    graveyard: 'shadow',
    desert: 'ancient',
  };
  const customForm = biomeFormMap[biomeId] ?? 'radiant';
  const hasCatalyst = (bag['form_catalyst'] ?? 0) > 0;
  const hasBattleExp = (mon.runMilestones?.kos ?? 0) >= 2 || (mon.bondPoints ?? 0) >= 25;

  if (hasCatalyst || hasBattleExp) {
    branches.push({
      targetSpeciesId: sp.evolution.targetId,
      label: `${customForm.toUpperCase()} ${targetSp.name}`,
      requirement: hasCatalyst ? 'Consumes 1x Form Catalyst' : `Biome (${biomeId}) + Battle Mastery`,
      consumeItemId: hasCatalyst ? 'form_catalyst' : undefined,
      customFormId: customForm,
      bonusDesc: `Awakens ${customForm} Variant Form passive on evolution!`,
    });
  }

  return branches;
}

/**
 * Curated Local Echo Challenges with special battle restrictions (HYP-207).
 * Versioned local definitions; online community publishing remains deferred to HYP-209/HYP-166.
 */
export interface CuratedEchoChallengeDef {
  id: string;
  version: number;
  title: string;
  description: string;
  restrictions: {
    noTransforms?: boolean;
    noHealingItems?: boolean;
    requireMonoType?: boolean;
  };
  rewardVouchers: number;
  rewardShards: number;
  team: Array<{ speciesId: number; level: number; customFormId?: CustomFormId; trait?: ExceptionalTraitId }>;
}

export const CURATED_ECHO_CHALLENGES: CuratedEchoChallengeDef[] = [
  {
    id: 'curated_purist_v1',
    version: 1,
    title: 'Purist Trial (No Transformations)',
    description: 'Face a classic Kanto Apex squad with all Mega/Max/Tera/Z-Move/Bond Surge disabled.',
    restrictions: { noTransforms: true },
    rewardVouchers: 2,
    rewardShards: 50,
    team: [
      { speciesId: 6, level: 48 },
      { speciesId: 130, level: 48 },
      { speciesId: 149, level: 50, trait: 'alpha' },
    ],
  },
  {
    id: 'curated_ironman_v1',
    version: 1,
    title: 'Ironman Gauntlet (No Healing Items)',
    description: 'Defeat an Ancient-empowered squad without using healing items or revives.',
    restrictions: { noHealingItems: true },
    rewardVouchers: 2,
    rewardShards: 60,
    team: [
      { speciesId: 248, level: 52, trait: 'ancient' },
      { speciesId: 376, level: 52 },
      { speciesId: 445, level: 54, trait: 'perfect' },
    ],
  },
  {
    id: 'curated_astral_apex_v1',
    version: 1,
    title: 'Astral Apex (No Transforms & No Healing)',
    description: 'Ultimate curated Echo test against Radiant & Astral legends under strict tournament rules.',
    restrictions: { noTransforms: true, noHealingItems: true },
    rewardVouchers: 3,
    rewardShards: 85,
    team: [
      { speciesId: 282, level: 58, customFormId: 'radiant' },
      { speciesId: 384, level: 60, customFormId: 'astral', trait: 'alpha' },
      { speciesId: 493, level: 62, trait: 'ancient' },
    ],
  },
];

/**
 * Score a Hall of Fame entry transparently for Strongest Historical Rematch (HYP-211).
 */
export function computeHallEntryStrength(entry: HallOfFameEntry): number {
  return entry.team.reduce(
    (sum, m) => sum + m.level * 10 + m.maxHp + m.stats.atk + m.stats.spa + m.stats.spe,
    0
  );
}

/**
 * Select the strongest historical Hall of Fame Champion team by total party level & stats
 * (deterministic tie-break: most recent completedAt) for Echo Arena & Strongest Rematch (HYP-210, HYP-211).
 */
export function selectStrongestHallEntry(meta: MetaSave): HallOfFameEntry | null {
  const list = meta.hallOfFame ?? [];
  if (list.length === 0) return null;
  let best = list[0];
  let bestScore = computeHallEntryStrength(best);
  for (let i = 1; i < list.length; i++) {
    const entry = list[i];
    const score = computeHallEntryStrength(entry);
    if (score > bestScore || (score === bestScore && entry.completedAt > best.completedAt)) {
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
