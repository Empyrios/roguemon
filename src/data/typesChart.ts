import { PokemonType } from '../types/pokemon';

export const ALL_TYPES: PokemonType[] = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
];

export const TYPE_COLORS: Record<PokemonType, { bg: string; border: string; text: string; hex: string }> = {
  normal: { bg: 'bg-stone-500', border: 'border-stone-300', text: 'text-white', hex: '#A8A77A' },
  fire: { bg: 'bg-orange-600', border: 'border-orange-300', text: 'text-white', hex: '#EE8130' },
  water: { bg: 'bg-blue-600', border: 'border-blue-300', text: 'text-white', hex: '#6390F0' },
  electric: { bg: 'bg-amber-400', border: 'border-amber-200', text: 'text-slate-950', hex: '#F7D02C' },
  grass: { bg: 'bg-emerald-600', border: 'border-emerald-300', text: 'text-white', hex: '#7AC74C' },
  ice: { bg: 'bg-cyan-400', border: 'border-cyan-200', text: 'text-slate-950', hex: '#96D9D6' },
  fighting: { bg: 'bg-red-700', border: 'border-red-400', text: 'text-white', hex: '#C22E28' },
  poison: { bg: 'bg-purple-600', border: 'border-purple-300', text: 'text-white', hex: '#A33EA1' },
  ground: { bg: 'bg-amber-700', border: 'border-amber-400', text: 'text-white', hex: '#E2BF65' },
  flying: { bg: 'bg-indigo-400', border: 'border-indigo-200', text: 'text-slate-950', hex: '#A98FF3' },
  psychic: { bg: 'bg-pink-500', border: 'border-pink-300', text: 'text-white', hex: '#F95587' },
  bug: { bg: 'bg-lime-600', border: 'border-lime-300', text: 'text-white', hex: '#A6B91A' },
  rock: { bg: 'bg-yellow-700', border: 'border-yellow-400', text: 'text-white', hex: '#B6A136' },
  ghost: { bg: 'bg-violet-800', border: 'border-violet-400', text: 'text-white', hex: '#735797' },
  dragon: { bg: 'bg-indigo-700', border: 'border-indigo-400', text: 'text-white', hex: '#6F35FC' },
  dark: { bg: 'bg-neutral-800', border: 'border-neutral-500', text: 'text-white', hex: '#705746' },
  steel: { bg: 'bg-slate-500', border: 'border-slate-300', text: 'text-white', hex: '#B7B7CE' },
  fairy: { bg: 'bg-rose-400', border: 'border-rose-200', text: 'text-slate-950', hex: '#D685AD' },
};

// Official Gen 6+ 18-type effectiveness chart: ATTACKING_TYPE -> DEFENDING_TYPE -> multiplier
// Only non-1x values need to be listed.
const CHART: Record<PokemonType, Partial<Record<PokemonType, number>>> = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

export function getTypeEffectiveness(moveType: PokemonType, defenderTypes: PokemonType[]): number {
  let mult = 1;
  const row = CHART[moveType];
  for (const defType of defenderTypes) {
    const m = row[defType];
    if (m !== undefined) {
      mult *= m;
    }
  }
  return mult;
}

export function getEffectivenessLabel(mult: number): {
  label: string;
  shortLabel: string;
  colorClass: string;
} | null {
  if (mult === 0) {
    return { label: 'Immune', shortLabel: '0x IMMUNE', colorClass: 'bg-slate-700 text-slate-300 border-slate-500' };
  }
  if (mult >= 4) {
    return { label: '4x Super Effective', shortLabel: '4x SUPER', colorClass: 'bg-emerald-500 text-slate-950 border-emerald-200' };
  }
  if (mult >= 2) {
    return { label: '2x Super Effective', shortLabel: '2x SUPER', colorClass: 'bg-lime-400 text-slate-950 border-lime-200' };
  }
  if (mult <= 0.25) {
    return { label: '0.25x Not Very Effective', shortLabel: '0.25x WEAK', colorClass: 'bg-rose-800 text-rose-100 border-rose-500' };
  }
  if (mult < 1) {
    return { label: '0.5x Not Very Effective', shortLabel: '0.5x WEAK', colorClass: 'bg-amber-700 text-amber-100 border-amber-400' };
  }
  return null;
}
