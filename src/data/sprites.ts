// 2D Pixel-Art Sprite URL resolver supporting ALL 1,025 Pokémon (Gen 1-9)
// Gen 1-5 (1..649): animated Gen 5 BW pixel-art GIFs -> Showdown 2D gen5 PNG -> PokéAPI PNG
// Gen 6-9 (650..1025): Showdown Smogon 2D gen5 / gen5-back pixel-art PNGs FIRST -> PokéAPI 2D sprites
// Also computes deterministic 3-Tier Custom Shiny CSS palettes for EVERY single species!

import { ActiveTransformation, ShinyTier } from '../types/pokemon';

export interface SpriteChain {
  primary: string;
  fallbacks: string[];
}

export const MEGA_FORM_SLUGS: Record<number, string> = {
  3: 'venusaur-mega',
  6: 'charizard-megax',
  9: 'blastoise-mega',
  18: 'pidgeot-mega',
  65: 'alakazam-mega',
  94: 'gengar-mega',
  130: 'gyarados-mega',
  142: 'aerodactyl-mega',
  150: 'mewtwo-megay',
  181: 'ampharos-mega',
  212: 'scizor-mega',
  214: 'heracross-mega',
  229: 'houndoom-mega',
  248: 'tyranitar-mega',
  254: 'sceptile-mega',
  257: 'blaziken-mega',
  260: 'swampert-mega',
  282: 'gardevoir-mega',
  306: 'aggron-mega',
  359: 'absol-mega',
  373: 'salamence-mega',
  376: 'metagross-mega',
  384: 'rayquaza-mega',
  445: 'garchomp-mega',
  448: 'lucario-mega',
};

export const GMAX_FORM_SLUGS: Record<number, string> = {
  3: 'venusaur-gmax',
  6: 'charizard-gmax',
  9: 'blastoise-gmax',
  25: 'pikachu-gmax',
  68: 'machamp-gmax',
  94: 'gengar-gmax',
  131: 'lapras-gmax',
  133: 'eevee-gmax',
  143: 'snorlax-gmax',
  812: 'rillaboom-gmax',
  815: 'cinderace-gmax',
  818: 'inteleon-gmax',
  823: 'corviknight-gmax',
  849: 'toxtricity-gmax',
  861: 'grimmsnarl-gmax',
  884: 'duraludon-gmax',
  892: 'urshifu-gmax',
};

export const PRIMAL_FORM_SLUGS: Record<number, string> = {
  382: 'kyogre-primal',
  383: 'groudon-primal',
};

export const ULTRA_BURST_FORM_SLUGS: Record<number, string> = {
  800: 'necrozma-ultra',
};

export const SPECIES_BATTLE_FORM_SLUGS: Record<number, string> = {
  658: 'greninja-ash',
  681: 'aegislash-blade',
  718: 'zygarde-complete',
  888: 'zacian-crowned',
  889: 'zamazenta-crowned',
  964: 'palafin-hero',
  1017: 'ogerpon',
  1024: 'terapagos-stellar',
};

/** Resolve the Showdown sprite slug for an active transformation form, or null if base species sprite is used */
export function getTransformFormSlug(
  speciesId: number,
  activeTransform?: ActiveTransformation
): string | null {
  if (!activeTransform) return null;
  switch (activeTransform.type) {
    case 'mega':
      return MEGA_FORM_SLUGS[speciesId] ?? null;
    case 'gigantamax':
      return GMAX_FORM_SLUGS[speciesId] ?? null;
    case 'primal':
      return PRIMAL_FORM_SLUGS[speciesId] ?? null;
    case 'ultra_burst':
      return ULTRA_BURST_FORM_SLUGS[speciesId] ?? null;
    case 'species_form':
      return SPECIES_BATTLE_FORM_SLUGS[speciesId] ?? null;
    default:
      return null;
  }
}

export function getBattleSpriteChain(
  speciesId: number,
  slug: string,
  side: 'front' | 'back',
  shiny: boolean,
  activeTransform?: ActiveTransformation
): SpriteChain {
  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9]/g, '');

  // Pokémon Showdown Smogon 2D Gen 5 pixel-art sprites (covers Gen 1 through Gen 9 in crisp 2D pixel art!)
  const sdGen5Folder =
    side === 'front'
      ? shiny ? 'gen5-shiny' : 'gen5'
      : shiny ? 'gen5-back-shiny' : 'gen5-back';

  const sdAniFolder =
    side === 'front'
      ? shiny ? 'ani-shiny' : 'ani'
      : shiny ? 'ani-back-shiny' : 'ani-back';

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

  // If the Pokémon has an active form-changing transformation (Mega, G-Max, Primal, Ultra Burst, Battle Form),
  // prioritize animated transformation-specific Showdown sprites (with shiny + back support) before static fallbacks.
  const formSlug = getTransformFormSlug(speciesId, activeTransform);
  if (formSlug) {
    const formAni = `https://play.pokemonshowdown.com/sprites/${sdAniFolder}/${formSlug}.gif`;
    const formGen5 = `https://play.pokemonshowdown.com/sprites/${sdGen5Folder}/${formSlug}.png`;
    const formGen5Front = `https://play.pokemonshowdown.com/sprites/${shiny ? 'gen5-shiny' : 'gen5'}/${formSlug}.png`;
    const formDex = `https://play.pokemonshowdown.com/sprites/${shiny ? 'dex-shiny' : 'dex'}/${formSlug}.png`;
    return {
      primary: formGen5,
      fallbacks: [formAni, formGen5Front, formDex, sdGen5Url, sdGen5FrontFallback, pokeApiBase],
    };
  }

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

  // Gen 6-9 (650..1025): Prioritize cohesive 2D Gen 5 pixel-art sprites FIRST (HYP-159),
  // rendered with subtle pixel-art idle animation in SpriteImage, with Showdown ani GIFs as fallbacks.
  const sdAniUrl = `https://play.pokemonshowdown.com/sprites/${sdAniFolder}/${cleanSlug}.gif`;
  const sdAniFrontFallback = `https://play.pokemonshowdown.com/sprites/${shiny ? 'ani-shiny' : 'ani'}/${cleanSlug}.gif`;
  const pokeApiShowdownAni =
    side === 'front'
      ? shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/shiny/${speciesId}.gif`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${speciesId}.gif`
      : shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/shiny/${speciesId}.gif`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/${speciesId}.gif`;

  return {
    primary: sdGen5Url,
    fallbacks: [
      sdGen5FrontFallback,
      sdAniUrl,
      pokeApiShowdownAni,
      sdAniFrontFallback,
      pokeApiBase,
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${shiny ? 'shiny/' : ''}${speciesId}.png`,
    ],
  };
}

/**
 * Compute a normalized visual scale factor for battle sprites (HYP-159) so tiny sprites
 * aren't microscopic and oversized canvases don't overflow, while preserving species-size hierarchy.
 */
export function getSpeciesVisualScale(
  bst: number,
  isStarterEligible?: boolean,
  hasEvolution?: boolean
): number {
  if (bst >= 600) return 1.12;
  if (bst >= 500 || !hasEvolution) return 1.04;
  if (isStarterEligible && hasEvolution && bst <= 340) return 0.88;
  return 0.96;
}

export function getPartyIconChain(
  speciesId: number,
  slug: string,
  shiny = false,
  activeTransform?: ActiveTransformation
): SpriteChain {
  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9]/g, '');
  const sdGen5Front = `https://play.pokemonshowdown.com/sprites/${shiny ? 'gen5-shiny' : 'gen5'}/${cleanSlug}.png`;
  const pokeApiIcon = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-viii/icons/${speciesId}.png`;
  const pokeApiStatic = shiny
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${speciesId}.png`
    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${speciesId}.png`;

  const formSlug = getTransformFormSlug(speciesId, activeTransform);
  if (formSlug) {
    const formGen5Front = `https://play.pokemonshowdown.com/sprites/${shiny ? 'gen5-shiny' : 'gen5'}/${formSlug}.png`;
    const formDex = `https://play.pokemonshowdown.com/sprites/${shiny ? 'dex-shiny' : 'dex'}/${formSlug}.png`;
    return {
      primary: formGen5Front,
      fallbacks: [formDex, sdGen5Front, pokeApiStatic],
    };
  }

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
