import { BiomeId, LootRarity, PokemonInstance, PokemonType, RunState } from '../types/pokemon';
import { addHeldItem, removeHeldItem } from '../engine/stats';
import { getItem } from './items';

// === 8 STANDARDISED ITEM RARITY TIERS (HYP-158) ===
export type StandardRarityTier =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'cursed'
  | 'divine';

export const EIGHT_TIER_RARITY: Record<
  StandardRarityTier,
  { id: StandardRarityTier; label: string; hex: string; badgeClass: string }
> = {
  common: { id: 'common', label: 'Common', hex: '#94a3b8', badgeClass: 'bg-slate-600 text-slate-100' },
  uncommon: { id: 'uncommon', label: 'Uncommon', hex: '#22c55e', badgeClass: 'bg-emerald-600 text-white' },
  rare: { id: 'rare', label: 'Rare', hex: '#38bdf8', badgeClass: 'bg-sky-600 text-white' },
  epic: { id: 'epic', label: 'Epic', hex: '#a855f7', badgeClass: 'bg-purple-600 text-white' },
  legendary: { id: 'legendary', label: 'Legendary', hex: '#f59e0b', badgeClass: 'bg-amber-500 text-slate-950' },
  mythic: { id: 'mythic', label: 'Mythic', hex: '#f43f5e', badgeClass: 'bg-rose-600 text-white' },
  cursed: { id: 'cursed', label: 'Cursed', hex: '#be123c', badgeClass: 'bg-rose-950 border border-rose-400 text-rose-200' },
  divine: { id: 'divine', label: 'Divine', hex: '#fef08a', badgeClass: 'bg-gradient-to-r from-amber-300 to-cyan-300 text-slate-950' },
};

export function mapLootToStandardTier(rarity: LootRarity): StandardRarityTier {
  switch (rarity) {
    case 'poke':
      return 'common';
    case 'great':
      return 'rare';
    case 'ultra':
      return 'epic';
    case 'rogue':
      return 'legendary';
    case 'master':
      return 'mythic';
  }
}

// === BIOME ENVIRONMENTAL BATTLE MODIFIERS (HYP-171) ===
export interface BiomeBattleModifier {
  biomeId: BiomeId;
  name: string;
  boostedTypes: PokemonType[];
  weakenedTypes?: PokemonType[];
  boostMult: number;
  description: string;
}

export const BIOME_MODIFIERS: Record<BiomeId, BiomeBattleModifier> = {
  town: { biomeId: 'town', name: 'Hometown Breeze', boostedTypes: ['normal'], boostMult: 1.1, description: 'Normal-type moves gain +10% power.' },
  plains: { biomeId: 'plains', name: 'Open Tailwind', boostedTypes: ['normal', 'flying'], boostMult: 1.12, description: 'Normal & Flying moves gain +12% power.' },
  forest: { biomeId: 'forest', name: 'Verdant Canopy', boostedTypes: ['grass', 'bug'], boostMult: 1.15, description: 'Grass & Bug moves gain +15% power.' },
  lake: { biomeId: 'lake', name: 'Mist Surge', boostedTypes: ['water'], weakenedTypes: ['fire'], boostMult: 1.15, description: 'Water moves +15% power; Fire -10%.' },
  beach: { biomeId: 'beach', name: 'Coastal Tide', boostedTypes: ['water', 'ground'], boostMult: 1.12, description: 'Water & Ground moves gain +12% power.' },
  desert: { biomeId: 'desert', name: 'Raging Sandstorm', boostedTypes: ['ground', 'rock'], boostMult: 1.15, description: 'Ground & Rock moves gain +15% power.' },
  cave: { biomeId: 'cave', name: 'Echoing Cavern', boostedTypes: ['rock', 'steel'], boostMult: 1.15, description: 'Rock & Steel moves gain +15% power.' },
  swamp: { biomeId: 'swamp', name: 'Miasma Fog', boostedTypes: ['poison', 'water'], boostMult: 1.15, description: 'Poison & Water moves gain +15% power.' },
  dojo: { biomeId: 'dojo', name: 'Fighting Spirit', boostedTypes: ['fighting'], boostMult: 1.15, description: 'Fighting moves gain +15% power.' },
  snowfield: { biomeId: 'snowfield', name: 'Subzero Hail', boostedTypes: ['ice'], weakenedTypes: ['fire'], boostMult: 1.15, description: 'Ice moves +15% power; Fire -10%.' },
  volcano: { biomeId: 'volcano', name: 'Scorching Magma', boostedTypes: ['fire'], weakenedTypes: ['water'], boostMult: 1.18, description: 'Fire moves +18% power; Water -10%.' },
  power_plant: { biomeId: 'power_plant', name: 'Charged Terrain', boostedTypes: ['electric', 'steel'], boostMult: 1.15, description: 'Electric & Steel moves gain +15% power.' },
  graveyard: { biomeId: 'graveyard', name: 'Spectral Chill', boostedTypes: ['ghost', 'dark'], boostMult: 1.15, description: 'Ghost & Dark moves gain +15% power.' },
  fairy_glade: { biomeId: 'fairy_glade', name: 'Misty Glade', boostedTypes: ['fairy', 'psychic'], boostMult: 1.15, description: 'Fairy & Psychic moves gain +15% power.' },
  abyss: { biomeId: 'abyss', name: 'Abyssal Pressure', boostedTypes: ['dark', 'dragon'], boostMult: 1.18, description: 'Dark & Dragon moves gain +18% power.' },
  space: { biomeId: 'space', name: 'Astral Distortion', boostedTypes: ['psychic', 'dragon'], boostMult: 1.18, description: 'Psychic & Dragon moves gain +18% power.' },
};

export function getBiomeTypeModifier(biomeId: BiomeId, moveType: PokemonType): number {
  const mod = BIOME_MODIFIERS[biomeId];
  if (!mod) return 1.0;
  if (mod.boostedTypes.includes(moveType)) return mod.boostMult;
  if (mod.weakenedTypes?.includes(moveType)) return 0.9;
  return 1.0;
}

// === ITEM SET BONUSES & SYNERGIES (HYP-170) ===
export interface ItemSetBonusDef {
  id: string;
  name: string;
  requiredItems: string[];
  minCount: number;
  offenseMult?: number;
  defenseMult?: number;
  goldMult?: number;
  description: string;
}

export const ITEM_SET_BONUSES: ItemSetBonusDef[] = [
  {
    id: 'vampiric_lord',
    name: 'Vampiric Lord Set',
    requiredItems: ['vampiric_fang', 'shell_bell', 'leftovers'],
    minCount: 2,
    offenseMult: 1.1,
    defenseMult: 0.92,
    description: '2+ sustain relics: +10% damage & -8% damage taken.',
  },
  {
    id: 'precision_striker',
    name: 'Precision Striker Set',
    requiredItems: ['scope_lens', 'multi_lens', 'quick_claw'],
    minCount: 2,
    offenseMult: 1.14,
    description: '2+ precision items: +14% offensive output.',
  },
  {
    id: 'iron_citadel',
    name: 'Iron Citadel Set',
    requiredItems: ['focus_band', 'eviolite_shard', 'leftovers'],
    minCount: 2,
    defenseMult: 0.86,
    description: '2+ defensive items: -14% damage taken.',
  },
  {
    id: 'gilded_baron',
    name: 'Gilded Baron Set',
    requiredItems: ['crown_of_greed', 'grip_claw', 'enchant_midas_touch'],
    minCount: 2,
    goldMult: 1.35,
    description: '2+ wealth items: +35% Gold from all battles.',
  },
];

export function getActiveItemSets(mon: PokemonInstance): ItemSetBonusDef[] {
  const heldIds = new Set(mon.heldItems.filter((h) => h.count > 0).map((h) => h.itemId));
  return ITEM_SET_BONUSES.filter((set) => {
    const matches = set.requiredItems.filter((id) => heldIds.has(id)).length;
    return matches >= set.minCount;
  });
}

// === CURSED ITEMS & DIVINE PACTS (HYP-165 & HYP-205) ===
export interface CursedPactDef {
  id: string;
  name: string;
  kind: 'cursed' | 'divine';
  icon: string;
  offenseMult: number;
  defenseMult: number;
  goldMult: number;
  description: string;
}

export const CURSED_AND_DIVINE_PACTS: CursedPactDef[] = [
  { id: 'blood_chalice', name: 'Blood Pact Chalice', kind: 'cursed', icon: '🩸', offenseMult: 1.3, defenseMult: 1.18, goldMult: 1.0, description: 'Cursed: +30% damage dealt, but take +18% more damage.' },
  { id: 'greed_shackles', name: "Greed's Shackles", kind: 'cursed', icon: '⛓️', offenseMult: 0.92, defenseMult: 1.05, goldMult: 1.75, description: 'Cursed: +75% Gold earned, but -8% damage dealt.' },
  { id: 'divine_vanguard', name: 'Pact of the Vanguard', kind: 'divine', icon: '🌟', offenseMult: 1.18, defenseMult: 0.92, goldMult: 1.15, description: 'Divine Blessing: +18% DMG, -8% taken, +15% Gold.' },
  { id: 'divine_fortune', name: 'Pact of Celestial Fate', kind: 'divine', icon: '🔮', offenseMult: 1.1, defenseMult: 0.95, goldMult: 1.4, description: 'Divine Blessing: +10% DMG, -5% taken, +40% Gold.' },
];

// === ITEM FORGE / CRAFTING RECIPES (HYP-206) ===
export interface ForgeRecipeDef {
  id: string;
  name: string;
  ingredientA: string;
  ingredientB: string;
  goldCost: number;
  outputItemId: string;
  description: string;
}

export const FORGE_RECIPES: ForgeRecipeDef[] = [
  {
    id: 'forge_sitrus',
    name: 'Concentrate Sitrus Berry',
    ingredientA: 'oran_berry',
    ingredientB: 'oran_berry',
    goldCost: 150,
    outputItemId: 'sitrus_berry',
    description: 'Fuse 2 Oran Berries into a potent Sitrus Berry (25% max HP heal).',
  },
  {
    id: 'forge_leftovers',
    name: 'Refine Leftovers',
    ingredientA: 'sitrus_berry',
    ingredientB: 'lum_berry',
    goldCost: 350,
    outputItemId: 'leftovers',
    description: 'Combine Sitrus + Lum Berry into permanent per-turn Leftovers.',
  },
  {
    id: 'forge_multi_lens',
    name: 'Calibrate Multi-Hit Lens',
    ingredientA: 'scope_lens',
    ingredientB: 'quick_claw',
    goldCost: 600,
    outputItemId: 'multi_lens',
    description: 'Forge Scope Lens + Quick Claw into a Multi-Hit Lens.',
  },
  {
    id: 'forge_vampiric_fang',
    name: 'Temper Vampiric Fang',
    ingredientA: 'shell_bell',
    ingredientB: 'leftovers',
    goldCost: 650,
    outputItemId: 'vampiric_fang',
    description: 'Combine Shell Bell + Leftovers into a life-draining Vampiric Fang.',
  },
];

export function craftForgeRecipe(
  state: RunState,
  partyIdx: number,
  recipeId: string
): { ok: boolean; message: string } {
  const recipe = FORGE_RECIPES.find((r) => r.id === recipeId);
  const mon = state.party[partyIdx];
  if (!recipe || !mon) return { ok: false, message: 'Invalid recipe or target.' };
  if (state.gold < recipe.goldCost) return { ok: false, message: `Need ${recipe.goldCost}G to forge!` };

  const countA = mon.heldItems.find((h) => h.itemId === recipe.ingredientA)?.count ?? 0;
  const countB = mon.heldItems.find((h) => h.itemId === recipe.ingredientB)?.count ?? 0;
  if (recipe.ingredientA === recipe.ingredientB) {
    if (countA < 2) return { ok: false, message: `Need 2x ${getItem(recipe.ingredientA).name} on this Pokémon.` };
  } else if (countA < 1 || countB < 1) {
    return {
      ok: false,
      message: `Need ${getItem(recipe.ingredientA).name} + ${getItem(recipe.ingredientB).name} on this Pokémon.`,
    };
  }

  removeHeldItem(mon, recipe.ingredientA, 1);
  removeHeldItem(mon, recipe.ingredientB, 1);
  const outDef = getItem(recipe.outputItemId);
  addHeldItem(mon, recipe.outputItemId, 1, outDef.maxStack ?? 5);
  state.gold -= recipe.goldCost;
  state.updatedAt = Date.now();
  return { ok: true, message: `Forged ${outDef.name}!` };
}
