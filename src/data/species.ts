import { BiomeId, EggTier, EvolutionDef, LearnsetEntry, PokemonType, SpeciesDef } from '../types/pokemon';
import rawAllSpecies from './allSpecies.json';

type CompactSpeciesTuple = [
  id: number,
  slug: string,
  name: string,
  types: string[],
  stats: [number, number, number, number, number, number],
  catchRate: number,
  baseExp: number,
  starterCost: number,
  isStarter: number,
  abilities: string[],
  passive: string,
  learnset: [number, string][],
  evolution: [number, number] | null,
  biomes: string[],
  eggTier: string,
  generation: number
];

function hydrateSpecies(c: CompactSpeciesTuple): SpeciesDef {
  const types = (c[3].length >= 2 ? [c[3][0], c[3][1]] : [c[3][0]]) as
    | [PokemonType]
    | [PokemonType, PokemonType];

  const evolution: EvolutionDef | undefined = c[12]
    ? { targetId: c[12][0], level: c[12][1] }
    : undefined;

  return {
    id: c[0],
    slug: c[1],
    name: c[2],
    generation: c[15] ?? 1,
    types,
    baseStats: {
      hp: c[4][0],
      atk: c[4][1],
      def: c[4][2],
      spa: c[4][3],
      spd: c[4][4],
      spe: c[4][5],
    },
    catchRate: c[5],
    baseExp: c[6],
    starterCost: c[7],
    isStarterEligible: c[8] === 1,
    abilities: c[9],
    passiveAbility: c[10],
    learnset: c[11].map(([level, moveId]): LearnsetEntry => ({ level, moveId })),
    evolution,
    biomes: c[13] as BiomeId[],
    eggTier: c[14] as EggTier,
  };
}

export const SPECIES_LIST: SpeciesDef[] = (rawAllSpecies as unknown as CompactSpeciesTuple[]).map(hydrateSpecies);
export const SPECIES: Record<number, SpeciesDef> = Object.fromEntries(SPECIES_LIST.map((s) => [s.id, s]));
export const STARTER_SPECIES: SpeciesDef[] = SPECIES_LIST.filter((s) => s.isStarterEligible).sort((a, b) => a.id - b.id);

// Precompute parent map for O(1) getBaseStarterId lookups across all 1,025 species
const PARENT_MAP: Record<number, number> = {};
for (const sp of SPECIES_LIST) {
  if (sp.evolution?.targetId) {
    PARENT_MAP[sp.evolution.targetId] = sp.id;
  }
}

export function getBaseStarterId(speciesId: number): number {
  let current = speciesId;
  for (let depth = 0; depth < 4; depth++) {
    const parent = PARENT_MAP[current];
    if (!parent) break;
    current = parent;
  }
  return current;
}

export function getSpecies(id: number): SpeciesDef {
  return SPECIES[id] ?? SPECIES[1];
}

// Default unlocked starters: 115+ iconic starters & fan-favorites across ALL 9 generations!
export const INITIAL_UNLOCKED_STARTERS: number[] = [
  // All 27 Regional Starters (Gen 1-9)
  1, 4, 7,       // Gen 1: Bulbasaur, Charmander, Squirtle
  152, 155, 158, // Gen 2: Chikorita, Cyndaquil, Totodile
  252, 255, 258, // Gen 3: Treecko, Torchic, Mudkip
  387, 390, 393, // Gen 4: Turtwig, Chimchar, Piplup
  495, 498, 501, // Gen 5: Snivy, Tepig, Oshawott
  650, 653, 656, // Gen 6: Chespin, Fennekin, Froakie
  722, 725, 728, // Gen 7: Rowlet, Litten, Popplio
  810, 813, 816, // Gen 8: Grookey, Scorbunny, Sobble
  906, 909, 912, // Gen 9: Sprigatito, Fuecoco, Quaxly

  // Gen 1 Fan Favorites
  10, 13, 16, 25, 27, 29, 32, 35, 37, 39, 41, 43, 50, 52, 54, 58, 60, 63, 66, 69,
  72, 74, 77, 79, 81, 90, 92, 95, 104, 111, 116, 120, 123, 129, 133, 147,

  // Gen 2 Fan Favorites
  172, 175, 179, 183, 194, 198, 200, 214, 215, 216, 220, 228, 231, 246,

  // Gen 3 Fan Favorites
  263, 270, 276, 278, 280, 285, 304, 309, 318, 322, 328, 333, 349, 355, 361, 363, 371, 374,

  // Gen 4 Fan Favorites
  396, 403, 418, 427, 436, 443, 447, 453, 459,

  // Gen 5 Fan Favorites
  524, 529, 532, 543, 551, 554, 559, 570, 607, 610, 624, 633, 636,

  // Gen 6 Fan Favorites
  661, 674, 679, 696, 698, 704,

  // Gen 7 Fan Favorites
  736, 744, 749, 757, 778, 782,

  // Gen 8 Fan Favorites
  821, 848, 859, 872, 885,

  // Gen 9 Fan Favorites
  921, 928, 932, 935, 957, 963, 969, 971, 996,
];
