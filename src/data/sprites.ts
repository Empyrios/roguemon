// 2D Pixel-Art Sprite URL resolver supporting ALL 1,025 Pokémon (Gen 1-9)
// Gen 1-5 (1..649): animated Gen 5 BW pixel-art GIFs -> Showdown 2D gen5 PNG -> PokéAPI PNG
// Gen 6-9 (650..1025): Showdown Smogon 2D gen5 / gen5-back pixel-art PNGs FIRST -> PokéAPI 2D sprites
// Also computes deterministic 3-Tier Custom Shiny CSS palettes for EVERY single species!

import { ShinyTier } from '../types/pokemon';

export interface SpriteChain {
  primary: string;
  fallbacks: string[];
}

export function getBattleSpriteChain(
  speciesId: number,
  slug: string,
  side: 'front' | 'back',
  shiny: boolean
): SpriteChain {
  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9]/g, '');

  // Pokémon Showdown Smogon 2D Gen 5 pixel-art sprites (covers Gen 1 through Gen 9 in crisp 2D pixel art!)
  const sdGen5Folder =
    side === 'front'
      ? shiny ? 'gen5-shiny' : 'gen5'
      : shiny ? 'gen5-back-shiny' : 'gen5-back';

  const sdGen5Url = `https://play.pokemonshowdown.com/sprites/${sdGen5Folder}/${cleanSlug}.png`;
  const sdGen5FrontFallback = `https://play.pokemonshowdown.com/sprites/${shiny ? 'gen5-shiny' : 'gen5'}/${cleanSlug}.png`;

  const pokeApiBase =
    side === 'front'
      ? shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${speciesId}.png`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${speciesId}.png`
      : shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/shiny/${speciesId}.png`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${speciesId}.png`;

  // Gen 1-5 (1..649): animated Gen 5 BW 2D pixel-art GIFs first, then 2D Gen 5 static PNGs
  if (speciesId <= 649) {
    const pokeApiGen5Anim =
      side === 'front'
        ? shiny
          ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/shiny/${speciesId}.gif`
          : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/${speciesId}.gif`
        : shiny
          ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/back/shiny/${speciesId}.gif`
          : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/back/${speciesId}.gif`;

    const pokeApiGen5Static =
      side === 'front'
        ? shiny
          ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/shiny/${speciesId}.png`
          : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/${speciesId}.png`
        : shiny
          ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/back/shiny/${speciesId}.png`
          : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/back/${speciesId}.png`;

    return {
      primary: pokeApiGen5Anim,
      fallbacks: [sdGen5Url, pokeApiGen5Static, pokeApiBase],
    };
  }

  // Gen 6-9 (650..1025): Use Smogon/Showdown 2D Gen 5 pixel-art sprites FIRST (no 3D models!)
  return {
    primary: sdGen5Url,
    fallbacks: [
      sdGen5FrontFallback,
      pokeApiBase,
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny ? 'shiny/' : ''}${speciesId}.png`,
    ],
  };
}

export function getPartyIconChain(speciesId: number, slug: string, shiny = false): SpriteChain {
  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9]/g, '');
  const sdGen5Front = `https://play.pokemonshowdown.com/sprites/${shiny ? 'gen5-shiny' : 'gen5'}/${cleanSlug}.png`;
  const pokeApiIcon = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-viii/icons/${speciesId}.png`;
  const pokeApiStatic = shiny
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${speciesId}.png`
    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${speciesId}.png`;

  return {
    primary: shiny || speciesId > 898 ? sdGen5Front : pokeApiIcon,
    fallbacks: [sdGen5Front, pokeApiStatic],
  };
}

/**
 * 3-Tier Custom Shiny Palette Generator for ALL 1,025 Pokémon:
 * - Tier 1 (Classic ★): Official Shiny sprite + golden shimmer
 * - Tier 2 (Rare Custom ★★): Unique per-species Sapphire/Emerald/Cyan custom shiny recolor
 * - Tier 3 (Epic Custom ★★★): Unique per-species Obsidian/Solar/Crimson/Mythic custom shiny recolor
 */
export function getCustomShinyStyle(
  speciesId: number,
  shinyTier: ShinyTier
): { filter: string; glow: string; label: string; stars: string; colorClass: string } | null {
  if (shinyTier <= 0) return null;

  if (shinyTier === 1) {
    return {
      filter: 'drop-shadow(0 0 6px rgba(250, 204, 21, 0.7))',
      glow: 'rgba(250, 204, 21, 0.7)',
      label: 'Classic Shiny',
      stars: '★',
      colorClass: 'text-amber-300',
    };
  }

  // Deterministic per-species hue shift so EVERY Pokémon gets its own distinct custom Tier 2 & Tier 3 palette!
  if (shinyTier === 2) {
    const hue = 95 + ((speciesId * 37) % 110); // 95..205 deg (vibrant sapphire/emerald/teal/cyan)
    return {
      filter: `hue-rotate(${hue}deg) saturate(1.55) brightness(1.06) drop-shadow(0 0 8px rgba(56, 189, 248, 0.85))`,
      glow: 'rgba(56, 189, 248, 0.85)',
      label: 'Rare Custom Shiny',
      stars: '★★',
      colorClass: 'text-sky-300',
    };
  }

  // Tier 3 Epic Custom Shiny
  const hue = 225 + ((speciesId * 53) % 120); // 225..345 deg (obsidian/crimson/amethyst/solar)
  return {
    filter: `hue-rotate(${hue}deg) saturate(1.9) contrast(1.22) brightness(1.05) drop-shadow(0 0 10px rgba(244, 63, 94, 0.95))`,
    glow: 'rgba(244, 63, 94, 0.95)',
    label: 'Epic Custom Shiny',
    stars: '★★★',
    colorClass: 'text-rose-400',
  };
}
