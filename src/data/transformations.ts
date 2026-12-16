import { PokemonType, TransformationType } from '../types/pokemon';

export interface SpeciesTransformOverride {
  formName: string;
  types?: PokemonType[];
  statMults: { hp?: number; atk?: number; def?: number; spa?: number; spd?: number; spe?: number };
  auraColor: string;
  spriteFilter: string;
}

export const MEGA_SPECIES: Record<number, SpeciesTransformOverride> = {
  3: { formName: 'Mega Venusaur', statMults: { def: 1.25, spa: 1.2, spd: 1.2 }, auraColor: '#4ade80', spriteFilter: 'saturate(1.4) brightness(1.08)' },
  6: { formName: 'Mega Charizard X', types: ['fire', 'dragon'], statMults: { atk: 1.3, def: 1.2, spa: 1.18 }, auraColor: '#38bdf8', spriteFilter: 'hue-rotate(190deg) contrast(1.25) saturate(1.5)' },
  9: { formName: 'Mega Blastoise', statMults: { def: 1.2, spa: 1.32, spd: 1.15 }, auraColor: '#60a5fa', spriteFilter: 'saturate(1.45) contrast(1.12)' },
  18: { formName: 'Mega Pidgeot', statMults: { spa: 1.35, spe: 1.2 }, auraColor: '#fbbf24', spriteFilter: 'brightness(1.12) saturate(1.4)' },
  65: { formName: 'Mega Alakazam', statMults: { spa: 1.28, spd: 1.15, spe: 1.22 }, auraColor: '#f472b6', spriteFilter: 'brightness(1.15) saturate(1.5)' },
  94: { formName: 'Mega Gengar', statMults: { spa: 1.28, spe: 1.2 }, auraColor: '#c084fc', spriteFilter: 'hue-rotate(25deg) contrast(1.2) saturate(1.6)' },
  130: { formName: 'Mega Gyarados', types: ['water', 'dark'], statMults: { atk: 1.22, def: 1.2, spd: 1.2 }, auraColor: '#818cf8', spriteFilter: 'contrast(1.25) saturate(1.5)' },
  142: { formName: 'Mega Aerodactyl', statMults: { atk: 1.25, def: 1.2, spe: 1.18 }, auraColor: '#a8a29e', spriteFilter: 'contrast(1.2) brightness(1.08)' },
  150: { formName: 'Mega Mewtwo Y', statMults: { spa: 1.26, spd: 1.2, spe: 1.15 }, auraColor: '#e879f9', spriteFilter: 'brightness(1.15) saturate(1.6)' },
  181: { formName: 'Mega Ampharos', types: ['electric', 'dragon'], statMults: { def: 1.2, spa: 1.3, spd: 1.2 }, auraColor: '#facc15', spriteFilter: 'brightness(1.15) saturate(1.5)' },
  212: { formName: 'Mega Scizor', statMults: { atk: 1.18, def: 1.28, spd: 1.2 }, auraColor: '#f43f5e', spriteFilter: 'contrast(1.2) saturate(1.5)' },
  214: { formName: 'Mega Heracross', statMults: { atk: 1.32, def: 1.25, spd: 1.15 }, auraColor: '#6366f1', spriteFilter: 'contrast(1.2) saturate(1.5)' },
  229: { formName: 'Mega Houndoom', statMults: { def: 1.3, spa: 1.25, spe: 1.18 }, auraColor: '#f97316', spriteFilter: 'contrast(1.25) saturate(1.6)' },
  248: { formName: 'Mega Tyranitar', statMults: { atk: 1.2, def: 1.25, spd: 1.18, spe: 1.15 }, auraColor: '#84cc16', spriteFilter: 'contrast(1.22) saturate(1.4)' },
  254: { formName: 'Mega Sceptile', types: ['grass', 'dragon'], statMults: { atk: 1.2, spa: 1.3, spe: 1.2 }, auraColor: '#22c55e', spriteFilter: 'saturate(1.5) brightness(1.08)' },
  257: { formName: 'Mega Blaziken', statMults: { atk: 1.28, def: 1.15, spe: 1.22 }, auraColor: '#ef4444', spriteFilter: 'saturate(1.6) contrast(1.15)' },
  260: { formName: 'Mega Swampert', statMults: { atk: 1.28, def: 1.2, spd: 1.18, spe: 1.15 }, auraColor: '#38bdf8', spriteFilter: 'saturate(1.5) contrast(1.12)' },
  282: { formName: 'Mega Gardevoir', statMults: { spa: 1.28, spd: 1.18, spe: 1.2 }, auraColor: '#f472b6', spriteFilter: 'brightness(1.16) saturate(1.45)' },
  306: { formName: 'Mega Aggron', types: ['steel'], statMults: { atk: 1.22, def: 1.28, spd: 1.25 }, auraColor: '#cbd5e1', spriteFilter: 'contrast(1.25) brightness(1.1)' },
  359: { formName: 'Mega Absol', statMults: { atk: 1.18, spa: 1.3, spe: 1.28 }, auraColor: '#e2e8f0', spriteFilter: 'brightness(1.18) contrast(1.15)' },
  373: { formName: 'Mega Salamence', statMults: { atk: 1.15, def: 1.35, spe: 1.2 }, auraColor: '#38bdf8', spriteFilter: 'saturate(1.5) contrast(1.18)' },
  376: { formName: 'Mega Metagross', statMults: { atk: 1.15, def: 1.18, spd: 1.18, spe: 1.32 }, auraColor: '#94a3b8', spriteFilter: 'brightness(1.15) contrast(1.2)' },
  384: { formName: 'Mega Rayquaza', statMults: { atk: 1.2, def: 1.15, spa: 1.2, spe: 1.2 }, auraColor: '#34d399', spriteFilter: 'saturate(1.7) brightness(1.12)' },
  445: { formName: 'Mega Garchomp', statMults: { atk: 1.25, def: 1.18, spa: 1.3 }, auraColor: '#6366f1', spriteFilter: 'contrast(1.25) saturate(1.5)' },
  448: { formName: 'Mega Lucario', statMults: { atk: 1.28, spa: 1.2, spe: 1.22 }, auraColor: '#38bdf8', spriteFilter: 'saturate(1.6) contrast(1.18)' },
};

export const GMAX_SPECIES: Record<number, string> = {
  3: 'G-Max Venusaur',
  6: 'G-Max Charizard',
  9: 'G-Max Blastoise',
  25: 'G-Max Pikachu',
  68: 'G-Max Machamp',
  94: 'G-Max Gengar',
  131: 'G-Max Lapras',
  133: 'G-Max Eevee',
  143: 'G-Max Snorlax',
  812: 'G-Max Rillaboom',
  815: 'G-Max Cinderace',
  818: 'G-Max Inteleon',
  823: 'G-Max Corviknight',
  849: 'G-Max Toxtricity',
  861: 'G-Max Grimmsnarl',
  884: 'G-Max Duraludon',
  892: 'G-Max Urshifu',
};

export const PRIMAL_SPECIES: Record<number, SpeciesTransformOverride> = {
  382: { formName: 'Primal Kyogre', types: ['water'], statMults: { atk: 1.3, spa: 1.25, spd: 1.15 }, auraColor: '#0284c7', spriteFilter: 'saturate(1.8) brightness(1.15)' },
  383: { formName: 'Primal Groudon', types: ['ground', 'fire'], statMults: { atk: 1.22, def: 1.15, spa: 1.35 }, auraColor: '#f97316', spriteFilter: 'saturate(1.9) contrast(1.2) brightness(1.1)' },
};

export const ULTRA_BURST_SPECIES: Record<number, SpeciesTransformOverride> = {
  800: { formName: 'Ultra Necrozma', types: ['psychic', 'dragon'], statMults: { atk: 1.3, spa: 1.3, spe: 1.35 }, auraColor: '#fde047', spriteFilter: 'sepia(0.8) saturate(3) brightness(1.3)' },
};

export const SPECIES_BATTLE_FORMS: Record<number, SpeciesTransformOverride> = {
  658: { formName: 'Ash-Greninja', types: ['water', 'dark'], statMults: { atk: 1.28, spa: 1.3, spe: 1.12 }, auraColor: '#38bdf8', spriteFilter: 'saturate(1.6) contrast(1.15)' },
  681: { formName: 'Aegislash Blade', types: ['steel', 'ghost'], statMults: { atk: 1.45, spa: 1.45, def: 0.75, spd: 0.75 }, auraColor: '#facc15', spriteFilter: 'contrast(1.25) brightness(1.1)' },
  718: { formName: 'Zygarde Complete', types: ['dragon', 'ground'], statMults: { hp: 1.4, def: 1.15, spa: 1.2 }, auraColor: '#4ade80', spriteFilter: 'saturate(1.6) contrast(1.2)' },
  888: { formName: 'Zacian Crowned', types: ['fairy', 'steel'], statMults: { atk: 1.28, def: 1.15, spe: 1.1 }, auraColor: '#38bdf8', spriteFilter: 'saturate(1.5) brightness(1.12)' },
  889: { formName: 'Zamazenta Crowned', types: ['fighting', 'steel'], statMults: { def: 1.28, spd: 1.28, atk: 1.12 }, auraColor: '#f43f5e', spriteFilter: 'saturate(1.5) brightness(1.12)' },
  964: { formName: 'Palafin Hero', types: ['water'], statMults: { atk: 1.5, def: 1.25, spa: 1.35, spe: 1.15 }, auraColor: '#60a5fa', spriteFilter: 'saturate(1.7) brightness(1.15)' },
  1017: { formName: 'Ogerpon Teal Mask', types: ['grass'], statMults: { atk: 1.2, spe: 1.2 }, auraColor: '#2dd4bf', spriteFilter: 'saturate(1.6) brightness(1.12)' },
  1024: { formName: 'Terapagos Stellar', types: ['normal'], statMults: { hp: 1.3, def: 1.2, spa: 1.3, spd: 1.2 }, auraColor: '#67e8f9', spriteFilter: 'saturate(1.9) brightness(1.2)' },
};

export const TRANSFORM_LABELS: Record<TransformationType, { name: string; icon: string; color: string }> = {
  mega: { name: 'Mega Evolve', icon: '💍', color: 'border-fuchsia-400 bg-fuchsia-950/80 text-fuchsia-200' },
  gigantamax: { name: 'Gigantamax', icon: '🌋', color: 'border-rose-400 bg-rose-950/80 text-rose-200' },
  dynamax: { name: 'Dynamax', icon: '🔴', color: 'border-red-400 bg-red-950/80 text-red-200' },
  tera: { name: 'Terastallise', icon: '💎', color: 'border-cyan-300 bg-cyan-950/80 text-cyan-200' },
  z_move: { name: 'Z-Power Surge', icon: '⚡', color: 'border-amber-300 bg-amber-950/80 text-amber-200' },
  primal: { name: 'Primal Reversion', icon: '🔥', color: 'border-orange-400 bg-orange-950/80 text-orange-200' },
  ultra_burst: { name: 'Ultra Burst', icon: '☀️', color: 'border-yellow-300 bg-yellow-950/80 text-yellow-100' },
  species_form: { name: 'Battle Form', icon: '✨', color: 'border-emerald-400 bg-emerald-950/80 text-emerald-200' },
  bond_surge: { name: 'Bond Surge', icon: '💠', color: 'border-sky-300 bg-sky-950/80 text-sky-100' },
};
