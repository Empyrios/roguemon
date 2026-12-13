// Sprite URL resolver supporting ALL 1,025 Pokémon (Gen 1-9)
// Gen 1-5: animated Gen 5 BW sprites -> Showdown animated -> static Gen 5 -> PokéAPI PNG
// Gen 6-9: PokéAPI Showdown animated -> Showdown animated -> PokéAPI PNG -> Official Artwork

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

  const sdAnimFolder =
    side === 'front'
      ? shiny ? 'ani-shiny' : 'ani'
      : shiny ? 'ani-back-shiny' : 'ani-back';

  const sdGen5Folder =
    side === 'front'
      ? shiny ? 'gen5-shiny' : 'gen5'
      : shiny ? 'gen5-back-shiny' : 'gen5-back';

  const pokeApiShowdownAnim =
    side === 'front'
      ? shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/shiny/${speciesId}.gif`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${speciesId}.gif`
      : shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/shiny/${speciesId}.gif`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/${speciesId}.gif`;

  const pokeApiBase =
    side === 'front'
      ? shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${speciesId}.png`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${speciesId}.png`
      : shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/shiny/${speciesId}.png`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${speciesId}.png`;

  const pokeApiHome = shiny
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/shiny/${speciesId}.png`
    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${speciesId}.png`;

  const pokeApiOfficial = shiny
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${speciesId}.png`
    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${speciesId}.png`;

  // Gen 1-5 (1..649): prioritize crisp Gen 5 BW pixel-art animated GIFs!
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
      fallbacks: [
        `https://play.pokemonshowdown.com/sprites/${sdAnimFolder}/${cleanSlug}.gif`,
        pokeApiGen5Static,
        `https://play.pokemonshowdown.com/sprites/${sdGen5Folder}/${cleanSlug}.png`,
        pokeApiBase,
      ],
    };
  }

  // Gen 6-9 (650..1025): Showdown animated GIFs -> PokéAPI standard -> Home/Official Artwork
  return {
    primary: pokeApiShowdownAnim,
    fallbacks: [
      `https://play.pokemonshowdown.com/sprites/${sdAnimFolder}/${cleanSlug}.gif`,
      `https://play.pokemonshowdown.com/sprites/dex${shiny ? '-shiny' : ''}/${cleanSlug}.png`,
      pokeApiBase,
      pokeApiHome,
      pokeApiOfficial,
    ],
  };
}

export function getPartyIconChain(speciesId: number, slug: string, shiny = false): SpriteChain {
  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9]/g, '');
  const pokeApiIcon = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-viii/icons/${speciesId}.png`;
  const pokeApiStatic = shiny
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${speciesId}.png`
    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${speciesId}.png`;
  const pokeApiOfficial = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${speciesId}.png`;

  return {
    primary: shiny || speciesId > 898 ? pokeApiStatic : pokeApiIcon,
    fallbacks: [
      pokeApiStatic,
      `https://play.pokemonshowdown.com/sprites/dex/${cleanSlug}.png`,
      pokeApiOfficial,
    ],
  };
}
