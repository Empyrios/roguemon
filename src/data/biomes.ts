import { BiomeDef, BiomeId, PokemonType, SpeciesDef } from '../types/pokemon';
import { SPECIES_LIST } from './species';

export const BIOME_ORDER: BiomeId[] = [
  'town',
  'plains',
  'forest',
  'beach',
  'lake',
  'swamp',
  'desert',
  'cave',
  'dojo',
  'snowfield',
  'volcano',
  'power_plant',
  'graveyard',
  'fairy_glade',
  'abyss',
  'space',
];

export const DARK_BIOMES = new Set<BiomeId>(['cave', 'swamp', 'graveyard', 'abyss', 'space']);

function getBst(sp: SpeciesDef): number {
  const b = sp.baseStats;
  return b.hp + b.atk + b.def + b.spa + b.spd + b.spe;
}

/** Strict thematic pools per biome so EVERY area has its own distinct set of Pokémon! */
function buildStrictPool(
  primaryTypes: PokemonType[],
  secondaryTypes: PokemonType[] = [],
  allowLegendaries = false
): { wildPool: number[]; bossPool: number[] } {
  const pSet = new Set(primaryTypes);
  const sSet = new Set(secondaryTypes);
  const wildPool: number[] = [];
  const bossPool: number[] = [];

  for (const sp of SPECIES_LIST) {
    const matchesPrimary = pSet.has(sp.types[0]);
    const matchesSecondary = sp.types[1] !== undefined && sSet.has(sp.types[1]);
    if (!matchesPrimary && !matchesSecondary) continue;

    const bst = getBst(sp);
    const isLeg = bst >= 580 && !sp.evolution;
    if (isLeg && !allowLegendaries) continue;

    wildPool.push(sp.id);
    if (bst >= 430 || !sp.evolution) {
      bossPool.push(sp.id);
    }
  }

  return {
    wildPool: wildPool.length > 0 ? wildPool : [1, 4, 7, 25],
    bossPool: bossPool.length > 0 ? bossPool : [6, 149, 384],
  };
}

// Curated Pallet Town starter-route pool (classic early-route Normal/Flying/Bug/Grass/Electric)
const townWildIds = SPECIES_LIST.filter(
  (s) =>
    s.isStarterEligible &&
    getBst(s) <= 345 &&
    (['normal', 'flying', 'bug', 'grass', 'electric'] as PokemonType[]).includes(s.types[0])
).map((s) => s.id);
const townBossIds = [1, 4, 7, 25, 133, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912];

const plainsPool = buildStrictPool(['normal', 'flying'], ['normal']);
const forestPool = buildStrictPool(['grass', 'bug'], ['grass']);
const beachPool = buildStrictPool(['water'], ['flying', 'ground']);
const lakePool = buildStrictPool(['water'], ['water', 'ice']);
const swampPool = buildStrictPool(['poison'], ['poison', 'bug']);
const desertPool = buildStrictPool(['ground'], ['ground', 'rock']);
const cavePool = buildStrictPool(['rock'], ['rock', 'steel']);
const dojoPool = buildStrictPool(['fighting'], ['fighting']);
const snowPool = buildStrictPool(['ice'], ['ice']);
const volcanoPool = buildStrictPool(['fire'], ['fire', 'dragon'], true);
const powerPool = buildStrictPool(['electric', 'steel'], ['electric', 'steel'], true);
const graveyardPool = buildStrictPool(['ghost'], ['ghost', 'dark']);
const fairyPool = buildStrictPool(['fairy'], ['fairy', 'psychic']);
const abyssPool = buildStrictPool(['dark', 'ghost'], ['dark', 'dragon'], true);
const spacePool = buildStrictPool(['psychic', 'dragon'], ['psychic', 'dragon'], true);

export const BIOMES: Record<BiomeId, BiomeDef> = {
  town: {
    id: 'town',
    name: 'Pallet Town',
    description: 'Sunlit starting route where young, unevolved Pokémon roam the tall grass.',
    order: 0,
    themeGradient: 'from-sky-600 via-sky-400/80 to-emerald-800',
    groundColor: '#4d7c0f',
    accentColor: '#4ade80',
    wildPool: townWildIds,
    bossPool: townBossIds,
    trainerName: 'Blue',
    trainerTitle: 'Rival',
    trainerTeam: [16, 133, 4],
  },
  plains: {
    id: 'plains',
    name: 'Verdant Plains',
    description: 'Golden-hour meadows home to swift Normal and Flying Pokémon.',
    order: 1,
    themeGradient: 'from-sky-700 via-emerald-700/80 to-lime-900',
    groundColor: '#65a30d',
    accentColor: '#a3e635',
    wildPool: plainsPool.wildPool,
    bossPool: plainsPool.bossPool,
    trainerName: 'Whitney',
    trainerTitle: 'Gym Leader',
    trainerTeam: [35, 241, 143],
  },
  forest: {
    id: 'forest',
    name: 'Viridian Forest',
    description: 'An ancient emerald canopy teeming with Grass and Bug species.',
    order: 2,
    themeGradient: 'from-emerald-950 via-green-800/85 to-teal-950',
    groundColor: '#15803d',
    accentColor: '#22c55e',
    wildPool: forestPool.wildPool,
    bossPool: forestPool.bossPool,
    trainerName: 'Erika',
    trainerTitle: 'Gym Leader',
    trainerTeam: [45, 286, 724, 908],
  },
  beach: {
    id: 'beach',
    name: 'Azure Beach',
    description: 'Tropical golden coastline frequented by coastal Water and seabird Pokémon.',
    order: 3,
    themeGradient: 'from-cyan-500 via-sky-500 to-amber-500',
    groundColor: '#d97706',
    accentColor: '#38bdf8',
    wildPool: beachPool.wildPool,
    bossPool: beachPool.bossPool,
    trainerName: 'Marlon',
    trainerTitle: 'Gym Leader',
    trainerTeam: [279, 565, 768, 964],
  },
  lake: {
    id: 'lake',
    name: 'Cerulean Lake',
    description: 'Crystal-clear waterfalls and deep pools inhabited by aquatic Pokémon.',
    order: 4,
    themeGradient: 'from-cyan-700 via-blue-800/85 to-indigo-950',
    groundColor: '#0284c7',
    accentColor: '#38bdf8',
    wildPool: lakePool.wildPool,
    bossPool: lakePool.bossPool,
    trainerName: 'Misty',
    trainerTitle: 'Gym Leader',
    trainerTeam: [121, 130, 658, 350],
  },
  swamp: {
    id: 'swamp',
    name: 'Venomous Marsh',
    description: 'A bioluminescent twilight bog dominated by Poison and marshland predators.',
    order: 5,
    themeGradient: 'from-purple-950 via-emerald-950 to-slate-950',
    groundColor: '#4c1d95',
    accentColor: '#a3e635',
    wildPool: swampPool.wildPool,
    bossPool: swampPool.bossPool,
    trainerName: 'Koga',
    trainerTitle: 'Elite Four',
    trainerTeam: [169, 454, 758, 980],
  },
  desert: {
    id: 'desert',
    name: 'Scorched Desert',
    description: 'Sun-baked dunes and ancient sandstone ruins ruled by Ground Pokémon.',
    order: 6,
    themeGradient: 'from-amber-700 via-orange-800 to-stone-950',
    groundColor: '#b45309',
    accentColor: '#fbbf24',
    wildPool: desertPool.wildPool,
    bossPool: desertPool.bossPool,
    trainerName: 'Clay',
    trainerTitle: 'Gym Leader',
    trainerTeam: [530, 553, 330, 445],
  },
  cave: {
    id: 'cave',
    name: 'Mt. Moon Cavern',
    description: 'Crystal-lit subterranean tunnels rich in Rock and mineral species.',
    order: 7,
    themeGradient: 'from-stone-900 via-amber-950/80 to-neutral-950',
    groundColor: '#57534e',
    accentColor: '#d97706',
    wildPool: cavePool.wildPool,
    bossPool: cavePool.bossPool,
    trainerName: 'Brock',
    trainerTitle: 'Gym Leader',
    trainerTeam: [208, 306, 248, 934],
  },
  dojo: {
    id: 'dojo',
    name: 'Crimson Dojo',
    description: 'A cherry-blossom mountain temple where master Fighting Pokémon train.',
    order: 8,
    themeGradient: 'from-rose-900 via-orange-800 to-stone-950',
    groundColor: '#9f1239',
    accentColor: '#fb7185',
    wildPool: dojoPool.wildPool,
    bossPool: dojoPool.bossPool,
    trainerName: 'Bea',
    trainerTitle: 'Gym Leader',
    trainerTeam: [68, 448, 701, 979],
  },
  snowfield: {
    id: 'snowfield',
    name: 'Glacial Tundra',
    description: 'Aurora-lit frozen plains inhabited by resilient Ice Pokémon.',
    order: 9,
    themeGradient: 'from-indigo-950 via-cyan-900 to-slate-950',
    groundColor: '#0e7490',
    accentColor: '#67e8f9',
    wildPool: snowPool.wildPool,
    bossPool: snowPool.bossPool,
    trainerName: 'Grusha',
    trainerTitle: 'Gym Leader',
    trainerTeam: [461, 473, 873, 998],
  },
  volcano: {
    id: 'volcano',
    name: 'Cinnabar Volcano',
    description: 'Scorching magma chambers where Fire titans and volcanic beasts clash.',
    order: 10,
    themeGradient: 'from-red-950 via-orange-800/80 to-stone-950',
    groundColor: '#9a3412',
    accentColor: '#fb923c',
    wildPool: volcanoPool.wildPool,
    bossPool: volcanoPool.bossPool,
    trainerName: 'Leon',
    trainerTitle: 'Champion',
    trainerTeam: [6, 815, 937, 911],
  },
  power_plant: {
    id: 'power_plant',
    name: 'Kanto Power Plant',
    description: 'Crackling high-voltage turbines attracting Electric and Steel species.',
    order: 11,
    themeGradient: 'from-slate-900 via-amber-900/75 to-slate-950',
    groundColor: '#475569',
    accentColor: '#facc15',
    wildPool: powerPool.wildPool,
    bossPool: powerPool.bossPool,
    trainerName: 'Iono',
    trainerTitle: 'Gym Leader',
    trainerTeam: [26, 462, 849, 1000],
  },
  graveyard: {
    id: 'graveyard',
    name: 'Haunted Tower',
    description: 'A moonlit gothic bell-tower prowled by spectral Ghost Pokémon.',
    order: 12,
    themeGradient: 'from-slate-950 via-indigo-950 to-slate-900',
    groundColor: '#312e81',
    accentColor: '#818cf8',
    wildPool: graveyardPool.wildPool,
    bossPool: graveyardPool.bossPool,
    trainerName: 'Morty',
    trainerTitle: 'Gym Leader',
    trainerTeam: [94, 609, 778, 887],
  },
  fairy_glade: {
    id: 'fairy_glade',
    name: 'Enchanted Glade',
    description: 'A luminous twilight woodland sparkling with Fairy and mystic Pokémon.',
    order: 13,
    themeGradient: 'from-fuchsia-950 via-pink-900 to-indigo-950',
    groundColor: '#86198f',
    accentColor: '#f472b6',
    wildPool: fairyPool.wildPool,
    bossPool: fairyPool.bossPool,
    trainerName: 'Diantha',
    trainerTitle: 'Champion',
    trainerTeam: [282, 468, 700, 959],
  },
  abyss: {
    id: 'abyss',
    name: 'Shadow Abyss',
    description: 'An eclipse chasm haunted by apex Dark, Ghost, and Dragon predators.',
    order: 14,
    themeGradient: 'from-purple-950 via-violet-900/85 to-slate-950',
    groundColor: '#3b0764',
    accentColor: '#c084fc',
    wildPool: abyssPool.wildPool,
    bossPool: abyssPool.bossPool,
    trainerName: 'Volo',
    trainerTitle: 'Wielder',
    trainerTeam: [442, 635, 983, 487],
  },
  space: {
    id: 'space',
    name: 'Astral Space',
    description: 'The star-lit edge of reality where Psychic, Dragon, and Legendary beings dwell.',
    order: 15,
    themeGradient: 'from-indigo-950 via-fuchsia-950/80 to-slate-950',
    groundColor: '#1e1b4b',
    accentColor: '#e879f9',
    wildPool: spacePool.wildPool,
    bossPool: spacePool.bossPool,
    trainerName: 'Steven',
    trainerTitle: 'Champion',
    trainerTeam: [376, 373, 791, 890, 384],
  },
};

export function getBiomeForWave(wave: number): { biome: BiomeDef; biomeWave: number } {
  const blockIndex = Math.floor((wave - 1) / 10);
  const biomeId = BIOME_ORDER[blockIndex % BIOME_ORDER.length];
  const biomeWave = ((wave - 1) % 10) + 1;
  return { biome: BIOMES[biomeId], biomeWave };
}
