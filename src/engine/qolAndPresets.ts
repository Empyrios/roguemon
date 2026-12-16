import { AdventureMapNode, AdventureMapState, BiomeId, PokemonInstance } from '../types/pokemon';
import { getSpecies } from '../data/species';
import { getAbility } from '../data/abilities';
import { getItem } from '../data/items';
import { NATURES } from '../data/natures';
import { getActiveItemSets } from '../data/contentExpansion';
import { getCustomFormCombatPassive } from '../data/exceptionalCreatures';
import { NODE_META } from './mapGenerator';
import { BIOME_ORDER } from '../data/biomes';
import { SeededRng } from './prng';

export interface PartyPreset {
  id: string;
  name: string;
  speciesIds: number[];
  createdAt: number;
}

const PRESETS_KEY = 'roguemon_party_presets_v1';

export function loadPartyPresets(): PartyPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function savePartyPreset(name: string, speciesIds: number[]): PartyPreset[] {
  const existing = loadPartyPresets();
  const cleanName = name.trim().slice(0, 24) || 'My Squad';
  const next: PartyPreset[] = [
    { id: `preset_${Date.now().toString(36)}`, name: cleanName, speciesIds: speciesIds.slice(0, 6), createdAt: Date.now() },
    ...existing,
  ].slice(0, 12);
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function deletePartyPreset(presetId: string): PartyPreset[] {
  const next = loadPartyPresets().filter((p) => p.id !== presetId);
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export interface PresetValidationResult {
  validSpeciesIds: number[];
  totalCost: number;
  warnings: string[];
}

/**
 * Revalidate a saved Party Preset against current starter unlocks, point budget,
 * duplicate rules, and optional co-op partner picks (HYP-199).
 * Never bypasses draft rules or mutates an active run.
 */
export function validatePartyPresetForDraft(
  preset: PartyPreset,
  starters: Record<number, { unlocked?: boolean; costReductions?: number } | undefined>,
  getCost: (speciesId: number) => number,
  maxBudget = 10,
  blockedSpeciesIds: number[] = []
): PresetValidationResult {
  const validSpeciesIds: number[] = [];
  const warnings: string[] = [];
  const seen = new Set<number>(blockedSpeciesIds);
  let totalCost = 0;

  if (!preset || !Array.isArray(preset.speciesIds)) {
    return { validSpeciesIds: [], totalCost: 0, warnings: ['Malformed preset data ignored.'] };
  }

  for (const rawId of preset.speciesIds) {
    if (typeof rawId !== 'number' || !Number.isInteger(rawId) || rawId < 1 || rawId > 1025) {
      warnings.push(`Invalid species #${String(rawId)} skipped.`);
      continue;
    }
    if (seen.has(rawId)) {
      warnings.push(`${getSpecies(rawId).name} skipped (duplicate or already picked by partner).`);
      continue;
    }
    const unlock = starters[rawId];
    if (!unlock?.unlocked) {
      warnings.push(`${getSpecies(rawId).name} is locked and was skipped.`);
      continue;
    }
    const cost = getCost(rawId);
    if (validSpeciesIds.length >= 6) {
      warnings.push(`${getSpecies(rawId).name} skipped (party limit 6).`);
      continue;
    }
    if (totalCost + cost > maxBudget) {
      warnings.push(`${getSpecies(rawId).name} (${cost} pts) skipped — exceeds ${maxBudget} pt budget.`);
      continue;
    }
    seen.add(rawId);
    validSpeciesIds.push(rawId);
    totalCost += cost;
  }

  return { validSpeciesIds, totalCost, warnings };
}

export interface InteractionExplanation {
  category: 'nature' | 'ability' | 'passive' | 'item' | 'set' | 'form' | 'trait' | 'status';
  title: string;
  detail: string;
  active: boolean;
  stackInfo?: string;
}

/**
 * Generate structured, state-aware explanations of a Pokémon's active & conditional item, ability,
 * form, trait, and set interactions without leaking hidden enemy mechanics (HYP-192).
 */
export function explainPokemonInteractionsStructured(
  mon: PokemonInstance,
  opts?: { isEnemy?: boolean; weather?: string | null }
): InteractionExplanation[] {
  const out: InteractionExplanation[] = [];
  const sp = getSpecies(mon.speciesId);
  const hpRatio = mon.hp / Math.max(1, mon.maxHp);

  const nat = NATURES[mon.natureId];
  if (nat?.up && nat?.down) {
    out.push({
      category: 'nature',
      title: `Nature (${nat.name})`,
      detail: `+10% ${nat.up.toUpperCase()}, -10% ${nat.down.toUpperCase()}.`,
      active: true,
    });
  }

  const ab = getAbility(mon.abilityId);
  const lowHpAbilities = new Set(['overgrow', 'blaze', 'torrent', 'swarm']);
  const statusAbilities = new Set(['guts', 'marvel_scale', 'quick_feet']);
  let abActive = true;
  let abNote = ab.description;
  if (lowHpAbilities.has(mon.abilityId)) {
    abActive = hpRatio <= 1 / 3;
    abNote = `${ab.description} (${abActive ? 'ACTIVE — HP ≤ 33%' : `Inactive — triggers at ≤33% HP, currently ${Math.round(hpRatio * 100)}%`})`;
  } else if (statusAbilities.has(mon.abilityId)) {
    abActive = mon.status !== null;
    abNote = `${ab.description} (${abActive ? `ACTIVE — ${mon.status}` : 'Inactive — requires primary status'})`;
  }
  out.push({
    category: 'ability',
    title: `Ability: ${ab.name}`,
    detail: abNote,
    active: abActive,
  });

  if (mon.passiveUnlocked && !opts?.isEnemy) {
    const pas = getAbility(sp.passiveAbility);
    out.push({
      category: 'passive',
      title: `Passive: ${pas.name}`,
      detail: pas.description,
      active: true,
    });
  }

  if (mon.awakenedPassiveId && !opts?.isEnemy) {
    out.push({
      category: 'passive',
      title: `Awakened Passive: ${mon.awakenedPassiveId.replace(/_/g, ' ').toUpperCase()}`,
      detail: 'Within-run achievement awakening active for the rest of this run.',
      active: true,
    });
  }

  if (mon.ancientAbilityId) {
    out.push({
      category: 'trait',
      title: `Forgotten Ability: ${mon.ancientAbilityId.replace(/_/g, ' ').toUpperCase()}`,
      detail: 'Ancient primordial rule active in combat with signature trade-off.',
      active: true,
    });
  }

  if (mon.customFormId) {
    const fp = getCustomFormCombatPassive(mon.customFormId);
    if (fp.label) {
      out.push({
        category: 'form',
        title: `Custom Form Passive`,
        detail: fp.label,
        active: true,
      });
    }
  }

  if (mon.inheritedTraitId && !opts?.isEnemy) {
    out.push({
      category: 'trait',
      title: `Inherited Trait: ${mon.inheritedTraitId.replace(/_/g, ' ').toUpperCase()}`,
      detail: 'Equipped from defeated exceptional enemy (+10% signature bonus, -5% opposing defense trade-off).',
      active: true,
    });
  }

  // Never spoil hidden enemy held items if unrevealed; player party shows full stack & cap info
  const visibleItems = opts?.isEnemy ? mon.heldItems.slice(0, 2) : mon.heldItems;
  for (const h of visibleItems) {
    const it = getItem(h.itemId);
    const maxStack = it.maxStack ?? 5;
    const isBerry = it.category === 'held_berry';
    const activeNow = !isBerry || hpRatio <= 0.5 || mon.status !== null;
    out.push({
      category: 'item',
      title: `${it.icon} ${it.name}`,
      detail: isBerry && !activeNow ? `${it.description} (Dormant until trigger threshold)` : it.description,
      active: activeNow,
      stackInfo: `${h.count}/${maxStack}${h.count >= maxStack ? ' MAX' : ''}`,
    });
  }

  for (const s of getActiveItemSets(mon)) {
    out.push({
      category: 'set',
      title: `Set Synergy: ${s.name}`,
      detail: s.description,
      active: true,
    });
  }

  return out;
}

/**
 * Generate human-readable explanations of a Pokémon's active stat, ability, item, form, and set interactions
 * (HYP-191, HYP-192, HYP-201).
 */
export function explainPokemonInteractions(mon: PokemonInstance, opts?: { isEnemy?: boolean }): string[] {
  return explainPokemonInteractionsStructured(mon, opts).map((e) =>
    `${e.title}${e.stackInfo ? ` [${e.stackInfo}]` : ''}: ${e.detail}`
  );
}

/**
 * Generate a map-compatible Boss Rush layout (HYP-227): alternating Rest Camps / Vaults & Bosses.
 */
export function generateBossRushMap(act: number, biomeId: BiomeId, seed: number): AdventureMapState {
  const rng = new SeededRng((seed ^ (act * 99991)) >>> 0);
  const nodes: AdventureMapNode[] = [];
  const rows: AdventureMapNode[][] = [];
  const nextBiomes = BIOME_ORDER.filter((b) => b !== biomeId);

  for (let row = 0; row < 10; row++) {
    const rowNodes: AdventureMapNode[] = [];
    const colCount = row === 8 ? 1 : row === 9 ? 2 : 2;
    for (let col = 0; col < colCount; col++) {
      const type =
        row === 9
          ? 'biome_fork'
          : row % 2 === 0
            ? 'boss'
            : col === 0
              ? 'rest_camp'
              : 'ancient_vault';
      const nextBiomeId = type === 'biome_fork' ? nextBiomes[(col + act) % nextBiomes.length] : undefined;
      const node: AdventureMapNode = {
        id: `br_a${act}_r${row}_c${col}`,
        row,
        col,
        type,
        biomeId,
        nextBiomeId,
        connections: [],
        visited: false,
        label: NODE_META[type].label,
      };
      rowNodes.push(node);
      nodes.push(node);
    }
    rows.push(rowNodes);
  }

  for (let r = 0; r < 9; r++) {
    for (const node of rows[r]) {
      node.connections = rows[r + 1].map((n) => n.id);
    }
  }
  // Keep rng deterministic use
  rng.next();

  return { act, biomeId, nodes, currentNodeId: null, completedNodeIds: [] };
}

/**
 * Joint Co-op Starter Draft Shared Budget validator (HYP-225) & Asymmetric Roles (HYP-228).
 */
export const COOP_SHARED_STARTER_BUDGET = 16;

export function validateJointCoopDraftBudget(hostCost: number, guestCost: number): {
  ok: boolean;
  remaining: number;
} {
  const total = hostCost + guestCost;
  return { ok: total <= COOP_SHARED_STARTER_BUDGET, remaining: COOP_SHARED_STARTER_BUDGET - total };
}

export type AsymmetricCoopRole = 'vanguard' | 'tactician';

export const ASYMMETRIC_COOP_ROLES: Record<
  AsymmetricCoopRole,
  { id: AsymmetricCoopRole; name: string; offenseMult: number; supportHealMult: number; description: string }
> = {
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard Striker',
    offenseMult: 1.15,
    supportHealMult: 1.0,
    description: '+15% direct attack damage in Co-op battles.',
  },
  tactician: {
    id: 'tactician',
    name: 'Tactical Support',
    offenseMult: 1.0,
    supportHealMult: 1.5,
    description: '+50% Partner Support Aura healing & Rescue efficiency.',
  },
};
