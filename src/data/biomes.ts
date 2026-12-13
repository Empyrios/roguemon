import { BiomeDef, BiomeId } from '../types/pokemon';
import { SPECIES_LIST } from './species';

export const BIOME_ORDER: BiomeId[] = [
  'town',
  'plains',
  'forest',
  'lake',
  'cave',
  'volcano',
  'power_plant',
  'abyss',
  'space',
];

function buildPoolsForBiome(biomeId: BiomeId): { wildPool: number[]; bossPool: number[] } {
  const wildPool: number[] = [];
  const bossPool: number[] = [];

  for (const sp of SPECIES_LIST) {
    if (!sp.biomes.includes(biomeId)) continue;
    const bst =
      sp.baseStats.hp +
      sp.baseStats.atk +
      sp.baseStats.def +
      sp.baseStats.spa +
      sp.baseStats.spd +
      sp.baseStats.spe;

    if (bst >= 480 || !sp.evolution) {
      bossPool.push(sp.id);
    }
    if (bst <= 540 || biomeId === 'space' || biomeId === 'abyss') {
      wildPool.push(sp.id);
    }
  }

  return {
    wildPool: wildPool.length > 0 ? wildPool : [1, 4, 7, 25],
    bossPool: bossPool.length > 0 ? bossPool : [6, 149, 384],
  };
}

const townPools = buildPoolsForBiome('town');
const plainsPools = buildPoolsForBiome('plains');
const forestPools = buildPoolsForBiome('forest');
const lakePools = buildPoolsForBiome('lake');
const cavePools = buildPoolsForBiome('cave');
const volcanoPools = buildPoolsForBiome('volcano');
const powerPlantPools = buildPoolsForBiome('power_plant');
const abyssPools = buildPoolsForBiome('abyss');
const spacePools = buildPoolsForBiome('space');

export const BIOMES: Record<BiomeId, BiomeDef> = {
  town: {
    id: 'town',
    name: 'Pallet Town',
    description: 'A sunlit starting town where wild Pokémon from every region roam the tall grass.',
    order: 0,
    themeGradient: 'from-sky-600 via-sky-400/80 to-emerald-800',
    groundColor: '#4d7c0f',
    accentColor: '#4ade80',
    wildPool: townPools.wildPool,
    bossPool: townPools.bossPool,
    trainerName: 'Blue',
    trainerTitle: 'Rival',
    trainerTeam: [18, 65, 130, 6],
  },
  plains: {
    id: 'plains',
    name: 'Verdant Plains',
    description: 'Wind-swept golden meadows teeming with swift Normal, Flying, and Electric species.',
    order: 1,
    themeGradient: 'from-sky-700 via-emerald-700/80 to-lime-900',
    groundColor: '#65a30d',
    accentColor: '#a3e635',
    wildPool: plainsPools.wildPool,
    bossPool: plainsPools.bossPool,
    trainerName: 'Cynthia',
    trainerTitle: 'Champion',
    trainerTeam: [448, 468, 445, 442],
  },
  forest: {
    id: 'forest',
    name: 'Viridian Forest',
    description: 'An ancient emerald canopy sheltering Grass, Bug, and Poison Pokémon across all 9 generations.',
    order: 2,
    themeGradient: 'from-emerald-950 via-green-800/85 to-teal-950',
    groundColor: '#15803d',
    accentColor: '#22c55e',
    wildPool: forestPools.wildPool,
    bossPool: forestPools.bossPool,
    trainerName: 'Erika',
    trainerTitle: 'Gym Leader',
    trainerTeam: [3, 286, 724, 908],
  },
  lake: {
    id: 'lake',
    name: 'Cerulean Lake',
    description: 'Shimmering azure waters inhabited by Water, Ice, and amphibious Pokémon.',
    order: 3,
    themeGradient: 'from-cyan-700 via-blue-800/85 to-indigo-950',
    groundColor: '#0284c7',
    accentColor: '#38bdf8',
    wildPool: lakePools.wildPool,
    bossPool: lakePools.bossPool,
    trainerName: 'Misty',
    trainerTitle: 'Gym Leader',
    trainerTeam: [121, 130, 658, 350],
  },
  cave: {
    id: 'cave',
    name: 'Mt. Moon Cavern',
    description: 'Crystal-lit subterranean tunnels rich in Rock, Ground, Steel, and Fighting species.',
    order: 4,
    themeGradient: 'from-stone-900 via-amber-950/80 to-neutral-950',
    groundColor: '#57534e',
    accentColor: '#d97706',
    wildPool: cavePools.wildPool,
    bossPool: cavePools.bossPool,
    trainerName: 'Brock',
    trainerTitle: 'Gym Leader',
    trainerTeam: [208, 306, 248, 823],
  },
  volcano: {
    id: 'volcano',
    name: 'Cinnabar Volcano',
    description: 'Scorching magma chambers where Fire, Dragon, and Rock titans clash.',
    order: 5,
    themeGradient: 'from-red-950 via-orange-800/80 to-stone-950',
    groundColor: '#9a3412',
    accentColor: '#fb923c',
    wildPool: volcanoPools.wildPool,
    bossPool: volcanoPools.bossPool,
    trainerName: 'Leon',
    trainerTitle: 'Champion',
    trainerTeam: [6, 815, 887, 911],
  },
  power_plant: {
    id: 'power_plant',
    name: 'Kanto Power Plant',
    description: 'Crackling high-voltage turbines attracting Electric and Steel Pokémon.',
    order: 6,
    themeGradient: 'from-slate-900 via-amber-900/75 to-slate-950',
    groundColor: '#475569',
    accentColor: '#facc15',
    wildPool: powerPlantPools.wildPool,
    bossPool: powerPlantPools.bossPool,
    trainerName: 'Iono',
    trainerTitle: 'Gym Leader',
    trainerTeam: [26, 462, 849, 1000],
  },
  abyss: {
    id: 'abyss',
    name: 'Shadow Abyss',
    description: 'A pitch-black eclipse chasm haunted by Ghost, Dark, Poison, and Dragon predators.',
    order: 7,
    themeGradient: 'from-purple-950 via-violet-900/85 to-slate-950',
    groundColor: '#3b0764',
    accentColor: '#c084fc',
    wildPool: abyssPools.wildPool,
    bossPool: abyssPools.bossPool,
    trainerName: 'Volo',
    trainerTitle: 'Wielder',
    trainerTeam: [442, 609, 887, 487],
  },
  space: {
    id: 'space',
    name: 'Astral Space',
    description: 'The star-lit edge of reality where Psychic, Dragon, Paradox, and Legendary beings dwell.',
    order: 8,
    themeGradient: 'from-indigo-950 via-fuchsia-950/80 to-slate-950',
    groundColor: '#1e1b4b',
    accentColor: '#e879f9',
    wildPool: spacePools.wildPool,
    bossPool: spacePools.bossPool,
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
