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

/**
 * Generate human-readable explanations of a Pokémon's active stat, ability, item, form, and set interactions
 * (HYP-191, HYP-192, HYP-201).
 */
export function explainPokemonInteractions(mon: PokemonInstance): string[] {
  const lines: string[] = [];
  const sp = getSpecies(mon.speciesId);
  const nat = NATURES[mon.natureId];
  if (nat?.up && nat?.down) {
    lines.push(`Nature (${nat.name}): +10% ${nat.up.toUpperCase()}, -10% ${nat.down.toUpperCase()}.`);
  }
  const ab = getAbility(mon.abilityId);
  lines.push(`Ability — ${ab.name}: ${ab.description}`);
  if (mon.passiveUnlocked) {
    const pas = getAbility(sp.passiveAbility);
    lines.push(`Passive — ${pas.name}: ${pas.description}`);
  }
  if (mon.customFormId) {
    const fp = getCustomFormCombatPassive(mon.customFormId);
    if (fp.label) lines.push(`Custom Form Passive: ${fp.label}.`);
  }
  for (const h of mon.heldItems) {
    const it = getItem(h.itemId);
    lines.push(`Held (${it.name} x${h.count}): ${it.description}`);
  }
  for (const s of getActiveItemSets(mon)) {
    lines.push(`Set Synergy — ${s.name}: ${s.description}`);
  }
  return lines;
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
