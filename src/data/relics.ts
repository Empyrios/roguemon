import { PokemonInstance, RelicStack, RunState } from '../types/pokemon';
import { getEffectiveTypes } from '../engine/stats';

export interface RelicDef {
  id: string;
  name: string;
  icon: string;
  rarity: 'great' | 'ultra' | 'rogue' | 'master';
  maxStack: number;
  color: string;
  description: string;
  beneficiarySummary: string;
}

export const MAX_RELIC_SLOTS = 6;

export const RELIC_LIST: RelicDef[] = [
  {
    id: 'squad_banner',
    name: 'Squad Banner',
    icon: '🚩',
    rarity: 'ultra',
    maxStack: 3,
    color: '#38bdf8',
    description: '+6% damage per stack for each living ally beyond your lead (rewards a full 6-mon party!).',
    beneficiarySummary: 'All living party members',
  },
  {
    id: 'baton_amulet',
    name: 'Baton Amulet',
    icon: '🎗️',
    rarity: 'ultra',
    maxStack: 2,
    color: '#f59e0b',
    description: 'Switching in grants the incoming Pokémon +1 Speed and +1 Atk/SpA (+2 at max stack) on entry.',
    beneficiarySummary: 'Incoming switch-in allies',
  },
  {
    id: 'type_harmony_prism',
    name: 'Type Harmony Prism',
    icon: '🔷',
    rarity: 'rogue',
    maxStack: 2,
    color: '#a855f7',
    description: '+4% damage reduction per stack for every unique type across your living party.',
    beneficiarySummary: 'Entire party (scales with type diversity)',
  },
  {
    id: 'exp_share_core',
    name: 'EXP Share Core',
    icon: '📡',
    rarity: 'great',
    maxStack: 3,
    color: '#22c55e',
    description: '+25% EXP per stack for all conscious party members, keeping your bench battle-ready.',
    beneficiarySummary: 'All conscious party members',
  },
  {
    id: 'vitality_totem',
    name: 'Vitality Totem',
    icon: '💚',
    rarity: 'great',
    maxStack: 3,
    color: '#10b981',
    description: 'Restores 8% max HP per stack to every living party member after each battle.',
    beneficiarySummary: 'All living party members',
  },
  {
    id: 'golden_chalice',
    name: 'Golden Chalice',
    icon: '🏆',
    rarity: 'great',
    maxStack: 4,
    color: '#facc15',
    description: '+25% Gold earned from battles and treasure rooms per stack.',
    beneficiarySummary: 'Run economy',
  },
  {
    id: 'shield_breaker_sigil',
    name: 'Shieldbreaker Sigil',
    icon: '⚔️',
    rarity: 'rogue',
    maxStack: 3,
    color: '#f43f5e',
    description: '+14% damage per stack against Bosses, Rivals, and Elite Trainers.',
    beneficiarySummary: 'All party members vs Boss/Trainer',
  },
  {
    id: 'pp_wellspring',
    name: 'PP Wellspring',
    icon: '💧',
    rarity: 'great',
    maxStack: 2,
    color: '#06b6d4',
    description: 'Restores +2 PP per stack to every move across your party after each battle.',
    beneficiarySummary: 'All party moves',
  },
  {
    id: 'lucky_clover',
    name: 'Lucky Clover',
    icon: '🍀',
    rarity: 'ultra',
    maxStack: 3,
    color: '#4ade80',
    description: '+1 Loot Rarity luck tier per stack when rolling post-battle rewards.',
    beneficiarySummary: 'Post-wave reward rolls',
  },
  {
    id: 'capture_beacon',
    name: 'Capture Beacon',
    icon: '🎯',
    rarity: 'great',
    maxStack: 3,
    color: '#fb7185',
    description: '+20% catch rate and +1 bonus species Candy per stack on every capture.',
    beneficiarySummary: 'All Pokéball throws',
  },
  {
    id: 'vanguard_crest',
    name: 'Vanguard Crest',
    icon: '🛡️',
    rarity: 'master',
    maxStack: 2,
    color: '#fbbf24',
    description: '+5% Atk & SpA per stack for each conscious teammate within 6 levels of your highest-level Pokémon.',
    beneficiarySummary: 'Well-leveled balanced parties',
  },
  {
    id: 'revival_bell',
    name: 'Revival Bell',
    icon: '🔔',
    rarity: 'master',
    maxStack: 1,
    color: '#e879f9',
    description: 'After every battle, automatically revives 1 fainted ally at 35% HP.',
    beneficiarySummary: 'Fainted party members',
  },
];

export const RELICS: Record<string, RelicDef> = Object.fromEntries(
  RELIC_LIST.map((r) => [r.id, r])
);

export function getRelic(relicId: string): RelicDef | undefined {
  return RELICS[relicId];
}

export function getRelicCount(state: RunState | undefined, relicId: string): number {
  if (!state?.relics) return 0;
  return state.relics.find((r) => r.relicId === relicId)?.count ?? 0;
}

/**
 * Add a relic to the dedicated team-wide relic inventory (HYP-202).
 * Respects MAX_RELIC_SLOTS (6 unique relics) and per-relic maxStack.
 */
export function addRunRelic(
  state: RunState,
  relicId: string,
  qty = 1
): { ok: boolean; message: string } {
  const def = RELICS[relicId];
  if (!def) return { ok: false, message: 'Unknown relic.' };
  if (!state.relics) state.relics = [];

  const existing = state.relics.find((r) => r.relicId === relicId);
  if (existing) {
    if (existing.count >= def.maxStack) {
      return { ok: false, message: `${def.name} is already at max stack (${def.maxStack})!` };
    }
    existing.count = Math.min(def.maxStack, existing.count + qty);
    return { ok: true, message: `Upgraded Team Relic: ${def.name} (x${existing.count})!` };
  }

  if (state.relics.length >= MAX_RELIC_SLOTS) {
    return { ok: false, message: `Team Relic inventory is full (${MAX_RELIC_SLOTS}/${MAX_RELIC_SLOTS})!` };
  }

  state.relics.push({ relicId, count: Math.min(def.maxStack, qty) });
  return { ok: true, message: `Acquired Team Relic: ${def.name}!` };
}

export interface TeamSynergySummary {
  livingCount: number;
  qualifiedLeveledCount: number;
  uniqueTypesCount: number;
  /** Natural full-team cohesion damage bonus (HYP-160) + Squad Banner + Vanguard Crest */
  offenseMultiplier: number;
  /** Natural full-team cohesion defense bonus (HYP-160) + Type Harmony Prism */
  damageTakenMultiplier: number;
  /** Bonus multiplier vs bosses/trainers from Shieldbreaker Sigil */
  bossDamageMultiplier: number;
  /** Gold multiplier from Golden Chalice */
  goldMultiplier: number;
  /** EXP multiplier from EXP Share Core */
  expMultiplier: number;
  /** Catch rate multiplier from Capture Beacon */
  catchRateMultiplier: number;
}

/**
 * Compute live team-wide synergy & relic bonuses dynamically from current party & relics.
 * Automatically recalculates whenever party members join, faint, level up, or change types (HYP-160 & HYP-202).
 */
export function getTeamSynergySummary(state: RunState | undefined): TeamSynergySummary {
  if (!state || !Array.isArray(state.party) || state.party.length === 0) {
    return {
      livingCount: 0,
      qualifiedLeveledCount: 0,
      uniqueTypesCount: 0,
      offenseMultiplier: 1,
      damageTakenMultiplier: 1,
      bossDamageMultiplier: 1,
      goldMultiplier: 1,
      expMultiplier: 1,
      catchRateMultiplier: 1,
    };
  }

  const living = state.party.filter((p) => p.hp > 0);
  const livingCount = living.length;
  const maxLv = living.reduce((m, p) => Math.max(m, p.level), 1);
  const qualifiedLeveledCount = living.filter((p) => p.level >= maxLv - 6).length;

  const uniqueTypes = new Set<string>();
  for (const mon of living) {
    for (const t of getEffectiveTypes(mon)) {
      uniqueTypes.add(t);
    }
  }
  const uniqueTypesCount = uniqueTypes.size;

  // Natural full-team cohesion bonus (HYP-160):
  // Rewards raising 2..6 well-leveled teammates (+4% offense & -3.5% damage taken per extra qualified ally, max +20% / -17.5%)
  const extraQualified = Math.max(0, qualifiedLeveledCount - 1);
  const cohesionOffense = 1 + Math.min(0.2, extraQualified * 0.04);
  const cohesionDefense = Math.max(0.82, 1 - extraQualified * 0.035);

  // Team Relic multipliers (HYP-202)
  const squadStacks = getRelicCount(state, 'squad_banner');
  const vanguardStacks = getRelicCount(state, 'vanguard_crest');
  const harmonyStacks = getRelicCount(state, 'type_harmony_prism');
  const breakerStacks = getRelicCount(state, 'shield_breaker_sigil');
  const chaliceStacks = getRelicCount(state, 'golden_chalice');
  const expStacks = getRelicCount(state, 'exp_share_core');
  const catchStacks = getRelicCount(state, 'capture_beacon');

  const squadBonus = 1 + squadStacks * Math.max(0, livingCount - 1) * 0.06;
  const vanguardBonus = 1 + vanguardStacks * qualifiedLeveledCount * 0.05;
  const harmonyDefense = Math.max(0.65, 1 - harmonyStacks * Math.min(8, uniqueTypesCount) * 0.04);

  return {
    livingCount,
    qualifiedLeveledCount,
    uniqueTypesCount,
    offenseMultiplier: cohesionOffense * squadBonus * vanguardBonus,
    damageTakenMultiplier: Math.max(0.58, cohesionDefense * harmonyDefense),
    bossDamageMultiplier: 1 + breakerStacks * 0.14,
    goldMultiplier: 1 + chaliceStacks * 0.25,
    expMultiplier: 1 + expStacks * 0.25,
    catchRateMultiplier: 1 + catchStacks * 0.2,
  };
}

/**
 * Apply end-of-battle Team Relic recovery triggers (Vitality Totem, PP Wellspring, Revival Bell).
 */
export function applyPostBattleRelics(state: RunState): string[] {
  const notes: string[] = [];
  const vitStacks = getRelicCount(state, 'vitality_totem');
  if (vitStacks > 0) {
    const pct = Math.min(0.3, vitStacks * 0.08);
    for (const mon of state.party) {
      if (mon.hp > 0 && mon.hp < mon.maxHp) {
        mon.hp = Math.min(mon.maxHp, mon.hp + Math.max(1, Math.floor(mon.maxHp * pct)));
      }
    }
    notes.push(`Vitality Totem restored ${Math.round(pct * 100)}% HP to the party.`);
  }

  const ppStacks = getRelicCount(state, 'pp_wellspring');
  if (ppStacks > 0) {
    const ppAmt = ppStacks * 2;
    for (const mon of state.party) {
      for (const m of mon.moves) {
        m.pp = Math.min(m.maxPp, m.pp + ppAmt);
      }
    }
    notes.push(`PP Wellspring restored +${ppAmt} PP across the party.`);
  }

  const bellStacks = getRelicCount(state, 'revival_bell');
  if (bellStacks > 0) {
    const fainted = state.party.find((p) => p.hp <= 0);
    if (fainted) {
      fainted.hp = Math.max(1, Math.floor(fainted.maxHp * 0.35));
      fainted.status = null;
      notes.push(`Revival Bell revived a fainted teammate!`);
    }
  }

  return notes;
}

/**
 * Calculate soft-capped offensive held-item stack count (HYP-160) so stacking 1-3 items on a
 * carry gives full value while extreme 4+ single-mon stacking sees gentle diminishing returns.
 */
export function getSoftCappedStacks(rawStacks: number): number {
  if (rawStacks <= 3) return rawStacks;
  return 3 + (rawStacks - 3) * 0.6;
}

export function getActiveRelicDefs(relics: RelicStack[] | undefined): Array<{ def: RelicDef; count: number }> {
  if (!relics) return [];
  return relics
    .map((r) => ({ def: RELICS[r.relicId], count: r.count }))
    .filter((x): x is { def: RelicDef; count: number } => Boolean(x.def));
}

export function isRelicApplicableToMon(relicId: string, mon: PokemonInstance, maxPartyLevel: number): boolean {
  if (mon.hp <= 0) return relicId === 'revival_bell';
  if (relicId === 'vanguard_crest') return mon.level >= maxPartyLevel - 6;
  return true;
}
