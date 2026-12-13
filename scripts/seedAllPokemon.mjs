// One-time data seeder: fetches Pokémon Showdown's official pokedex.json
// and generates a compact, 100% static Gen 1-9 dataset (all 1,025 species) in src/data/allSpecies.json.

import fs from 'node:fs';
import path from 'node:path';

const VALID_ABILITIES = new Set([
  'overgrow', 'blaze', 'torrent', 'swarm', 'intimidate', 'levitate', 'sturdy',
  'static', 'flame_body', 'poison_point', 'guts', 'technician', 'huge_power',
  'adaptability', 'speed_boost', 'natural_cure', 'clear_body', 'pressure',
  'swift_swim', 'chlorophyll', 'thick_fat', 'volt_absorb', 'water_absorb',
  'flash_fire', 'magic_guard', 'regenerator', 'shed_skin', 'compound_eyes',
  'sniper', 'sheer_force', 'multiscale', 'serene_grace', 'moxie', 'keen_eye',
  'immunity', 'insomnia', 'rock_head', 'sand_veil', 'marvel_scale', 'mold_breaker',
  'beast_boost', 'drought', 'drizzle', 'synchronise', 'iron_fist',
]);

const TYPE_FALLBACK_ABILITY = {
  normal: ['adaptability', 'guts', 'thick_fat'],
  fire: ['blaze', 'flash_fire', 'flame_body', 'drought'],
  water: ['torrent', 'swift_swim', 'water_absorb', 'drizzle'],
  electric: ['static', 'volt_absorb', 'speed_boost'],
  grass: ['overgrow', 'chlorophyll', 'regenerator'],
  ice: ['thick_fat', 'multiscale', 'sniper'],
  fighting: ['guts', 'iron_fist', 'moxie'],
  poison: ['poison_point', 'regenerator', 'sheer_force'],
  ground: ['sand_veil', 'rock_head', 'sheer_force'],
  flying: ['keen_eye', 'moxie', 'multiscale'],
  psychic: ['magic_guard', 'synchronise', 'serene_grace'],
  bug: ['swarm', 'compound_eyes', 'technician'],
  rock: ['sturdy', 'rock_head', 'mold_breaker'],
  ghost: ['levitate', 'pressure', 'magic_guard'],
  dragon: ['multiscale', 'mold_breaker', 'moxie'],
  dark: ['moxie', 'intimidate', 'sniper'],
  steel: ['clear_body', 'sturdy', 'iron_fist'],
  fairy: ['magic_guard', 'serene_grace', 'natural_cure'],
};

// Authentic tiered moves per type (Physical & Special) from src/data/moves.ts
const TYPE_MOVES = {
  normal: {
    phys: ['tackle', 'quick_attack', 'headbutt', 'slash', 'body_slam', 'double_edge'],
    spec: ['tackle', 'quick_attack', 'tri_attack', 'hyper_voice', 'hyper_voice', 'double_edge'],
    util: ['growl', 'swords_dance', 'protect', 'recover'],
  },
  fire: {
    phys: ['ember', 'flame_wheel', 'fire_fang', 'fire_punch', 'blaze_kick', 'flare_blitz'],
    spec: ['ember', 'flame_wheel', 'flamethrower', 'heat_wave', 'fire_blast', 'overheat'],
    util: ['will_o_wisp', 'protect'],
  },
  water: {
    phys: ['water_gun', 'aqua_jet', 'waterfall', 'aqua_tail', 'crabhammer', 'waterfall'],
    spec: ['water_gun', 'water_pulse', 'bubble_beam', 'scald', 'surf', 'hydro_pump'],
    util: ['protect', 'recover'],
  },
  electric: {
    phys: ['thunder_shock', 'spark', 'thunder_punch', 'wild_charge', 'volt_tackle', 'wild_charge'],
    spec: ['thunder_shock', 'spark', 'discharge', 'thunderbolt', 'thunder', 'thunderbolt'],
    util: ['thunder_wave', 'agility'],
  },
  grass: {
    phys: ['vine_whip', 'razor_leaf', 'bullet_seed', 'seed_bomb', 'leaf_blade', 'leaf_blade'],
    spec: ['absorb', 'mega_drain', 'giga_drain', 'energy_ball', 'solar_beam', 'leaf_storm'],
    util: ['leech_seed', 'sleep_powder', 'synthesis'],
  },
  ice: {
    phys: ['powder_snow', 'ice_shard', 'icicle_spear', 'ice_punch', 'icicle_crash', 'icicle_crash'],
    spec: ['powder_snow', 'icy_wind', 'ice_beam', 'blizzard', 'ice_beam', 'blizzard'],
    util: ['protect'],
  },
  fighting: {
    phys: ['karate_chop', 'mach_punch', 'double_kick', 'brick_break', 'drain_punch', 'close_combat'],
    spec: ['karate_chop', 'mach_punch', 'aura_sphere', 'focus_blast', 'aura_sphere', 'focus_blast'],
    util: ['bulk_up'],
  },
  poison: {
    phys: ['poison_sting', 'poison_jab', 'poison_jab', 'gunk_shot', 'gunk_shot', 'poison_jab'],
    spec: ['acid', 'acid', 'sludge_bomb', 'sludge_wave', 'sludge_bomb', 'sludge_wave'],
    util: ['toxic'],
  },
  ground: {
    phys: ['mud_slap', 'bulldoze', 'dig', 'earthquake', 'earthquake', 'earthquake'],
    spec: ['mud_slap', 'bulldoze', 'earth_power', 'earth_power', 'earth_power', 'earthquake'],
    util: ['protect'],
  },
  flying: {
    phys: ['peck', 'wing_attack', 'aerial_ace', 'drill_peck', 'brave_bird', 'brave_bird'],
    spec: ['peck', 'wing_attack', 'air_slash', 'air_slash', 'hurricane', 'hurricane'],
    util: ['roost'],
  },
  psychic: {
    phys: ['confusion', 'psybeam', 'zen_headbutt', 'zen_headbutt', 'psyshock', 'zen_headbutt'],
    spec: ['confusion', 'psybeam', 'psyshock', 'psychic', 'psychic', 'psystrike'],
    util: ['calm_mind', 'agility', 'recover'],
  },
  bug: {
    phys: ['bug_bite', 'bug_bite', 'x_scissor', 'leech_life', 'megahorn', 'megahorn'],
    spec: ['bug_bite', 'silver_wind', 'bug_buzz', 'bug_buzz', 'bug_buzz', 'silver_wind'],
    util: ['quiver_dance'],
  },
  rock: {
    phys: ['rock_throw', 'rock_tomb', 'rock_slide', 'stone_edge', 'head_smash', 'stone_edge'],
    spec: ['rock_throw', 'rock_tomb', 'power_gem', 'power_gem', 'stone_edge', 'power_gem'],
    util: ['iron_defense'],
  },
  ghost: {
    phys: ['lick', 'shadow_sneak', 'shadow_claw', 'shadow_claw', 'shadow_ball', 'shadow_claw'],
    spec: ['lick', 'shadow_sneak', 'shadow_ball', 'shadow_ball', 'shadow_ball', 'shadow_ball'],
    util: ['confuse_ray', 'will_o_wisp'],
  },
  dragon: {
    phys: ['dragon_breath', 'dragon_claw', 'dragon_claw', 'outrage', 'outrage', 'dragon_claw'],
    spec: ['dragon_breath', 'dragon_pulse', 'dragon_pulse', 'draco_meteor', 'dragon_pulse', 'draco_meteor'],
    util: ['dragon_dance'],
  },
  dark: {
    phys: ['bite', 'sucker_punch', 'night_slash', 'crunch', 'crunch', 'sucker_punch'],
    spec: ['bite', 'dark_pulse', 'dark_pulse', 'dark_pulse', 'dark_pulse', 'dark_pulse'],
    util: ['nasty_plot'],
  },
  steel: {
    phys: ['metal_claw', 'bullet_punch', 'iron_head', 'meteor_mash', 'iron_tail', 'iron_head'],
    spec: ['metal_claw', 'flash_cannon', 'flash_cannon', 'flash_cannon', 'flash_cannon', 'flash_cannon'],
    util: ['iron_defense'],
  },
  fairy: {
    phys: ['fairy_wind', 'draining_kiss', 'play_rough', 'play_rough', 'play_rough', 'moonblast'],
    spec: ['fairy_wind', 'draining_kiss', 'dazzling_gleam', 'moonblast', 'moonblast', 'dazzling_gleam'],
    util: ['charm', 'calm_mind'],
  },
};

const TYPE_TO_BIOMES = {
  normal: ['town', 'plains'],
  fire: ['volcano'],
  water: ['lake'],
  electric: ['power_plant', 'plains'],
  grass: ['forest'],
  ice: ['lake', 'cave'],
  fighting: ['cave', 'plains'],
  poison: ['forest', 'abyss'],
  ground: ['cave', 'volcano'],
  flying: ['plains', 'town'],
  psychic: ['space', 'town'],
  bug: ['forest'],
  rock: ['cave', 'volcano'],
  ghost: ['abyss'],
  dragon: ['space', 'volcano'],
  dark: ['abyss'],
  steel: ['power_plant', 'cave'],
  fairy: ['town', 'space'],
};

function getGeneration(id) {
  if (id <= 151) return 1;
  if (id <= 251) return 2;
  if (id <= 386) return 3;
  if (id <= 493) return 4;
  if (id <= 649) return 5;
  if (id <= 721) return 6;
  if (id <= 809) return 7;
  if (id <= 905) return 8;
  return 9;
}

function normalizeAbility(name) {
  if (!name) return null;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  if (slug === 'synchronize') return 'synchronise';
  if (slug === 'pure_power') return 'huge_power';
  if (slug === 'shadow_shield') return 'multiscale';
  if (slug === 'teravolt' || slug === 'turboblaze') return 'mold_breaker';
  if (slug === 'desolate_land') return 'drought';
  if (slug === 'primordial_sea') return 'drizzle';
  if (slug === 'lightning_rod') return 'volt_absorb';
  if (slug === 'storm_drain' || slug === 'dry_skin') return 'water_absorb';
  if (slug === 'full_metal_body' || slug === 'white_smoke') return 'clear_body';
  if (slug === 'vital_spirit') return 'insomnia';
  if (slug === 'chilling_neigh' || slug === 'as_one_glastrier') return 'moxie';
  if (slug === 'grim_neigh' || slug === 'soul_heart' || slug === 'protosynthesis' || slug === 'quark_drive') return 'beast_boost';
  if (VALID_ABILITIES.has(slug)) return slug;
  return null;
}

function buildLearnset(types, stats) {
  const isPhys = stats.atk >= stats.spa;
  const primary = TYPE_MOVES[types[0]] || TYPE_MOVES.normal;
  const secondary = types[1] ? TYPE_MOVES[types[1]] : null;

  const pTrack = isPhys ? primary.phys : primary.spec;
  const sTrack = secondary ? (isPhys ? secondary.phys : secondary.spec) : null;

  const levels = [1, 7, 14, 22, 32, 42, 52];
  const entries = [];
  const used = new Set();

  const add = (lvl, moveId) => {
    if (!moveId || used.has(moveId)) return;
    used.add(moveId);
    entries.push([lvl, moveId]);
  };

  add(1, pTrack[0]);
  add(1, primary.util[0] || 'tackle');
  if (sTrack) add(6, sTrack[0]);
  add(12, pTrack[1]);
  if (sTrack) add(18, sTrack[2]);
  add(24, pTrack[2]);
  add(30, primary.util[1] || (isPhys ? 'swords_dance' : 'calm_mind'));
  add(36, pTrack[3]);
  if (sTrack) add(42, sTrack[3]);
  add(48, pTrack[4]);
  if (sTrack) add(54, sTrack[4]);
  add(60, pTrack[5]);

  if (entries.length < 2) {
    add(1, 'tackle');
    add(10, 'quick_attack');
  }
  return entries.sort((a, b) => a[0] - b[0]);
}

async function main() {
  console.log('Fetching Pokémon Showdown pokedex.json...');
  const res = await fetch('https://play.pokemonshowdown.com/data/pokedex.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const raw = await res.json();

  // Keep only canonical base species with num 1..1025 (exclude Mega/Gmax/Regional alternate keys for base dex)
  const byNum = new Map();
  const slugByName = new Map();

  for (const [key, entry] of Object.entries(raw)) {
    if (!entry || typeof entry.num !== 'number' || entry.num < 1 || entry.num > 1025) continue;
    if (entry.forme) continue; // base form only
    if (!byNum.has(entry.num)) {
      byNum.set(entry.num, { key, ...entry });
      slugByName.set(entry.name.toLowerCase(), entry.num);
    }
  }

  console.log(`Found ${byNum.size} base species (Gen 1-9).`);

  // Helper to compute final-evolution BST for fair starter costs
  const getFinalBst = (num, depth = 0) => {
    const e = byNum.get(num);
    if (!e) return 300;
    const bs = e.baseStats;
    let best = bs.hp + bs.atk + bs.def + bs.spa + bs.spd + bs.spe;
    if (depth < 3 && Array.isArray(e.evos)) {
      for (const evoName of e.evos) {
        const evoNum = slugByName.get(evoName.toLowerCase());
        if (evoNum) best = Math.max(best, getFinalBst(evoNum, depth + 1));
      }
    }
    return best;
  };

  const compactList = [];
  const nums = Array.from(byNum.keys()).sort((a, b) => a - b);

  for (const num of nums) {
    const e = byNum.get(num);
    const types = e.types.map((t) => t.toLowerCase());
    const bs = e.baseStats;
    const bst = bs.hp + bs.atk + bs.def + bs.spa + bs.spd + bs.spe;
    const finalBst = getFinalBst(num);
    const isLegendary = Array.isArray(e.tags) && e.tags.some((t) =>
      t.includes('Legendary') || t.includes('Mythical') || t.includes('Paradox') || t.includes('Ultra Beast')
    );

    // Starter cost 1..8
    let starterCost = 2;
    if (finalBst >= 660) starterCost = 8;
    else if (finalBst >= 600 && isLegendary) starterCost = 7;
    else if (finalBst >= 580) starterCost = isLegendary ? 6 : 5;
    else if (finalBst >= 515) starterCost = 4;
    else if (finalBst >= 460) starterCost = 3;
    else if (finalBst >= 390) starterCost = 2;
    else starterCost = 1;

    // Catch rate
    let catchRate = 120;
    if (isLegendary) catchRate = 15;
    else if (bst >= 580) catchRate = 45;
    else if (bst >= 480) catchRate = 60;
    else if (bst >= 380) catchRate = 120;
    else catchRate = 220;

    // Base EXP
    const baseExp = Math.max(36, Math.min(340, Math.round(bst * 0.42)));

    // Abilities
    const rawAbNames = Object.values(e.abilities || {});
    const mappedAbs = [];
    for (const abName of rawAbNames) {
      const m = normalizeAbility(abName);
      if (m && !mappedAbs.includes(m)) mappedAbs.push(m);
    }
    const fallbacks = TYPE_FALLBACK_ABILITY[types[0]] || ['adaptability'];
    if (mappedAbs.length === 0) mappedAbs.push(fallbacks[0]);
    const passive = fallbacks.find((f) => !mappedAbs.includes(f)) || fallbacks[0];

    // Evolution
    let evo = null;
    if (Array.isArray(e.evos) && e.evos.length > 0) {
      const targetNum = slugByName.get(e.evos[0].toLowerCase());
      if (targetNum && targetNum !== num) {
        const targetEntry = byNum.get(targetNum);
        const evoLevel = targetEntry?.evoLevel || (e.prevo ? 36 : 20);
        evo = [targetNum, evoLevel];
      }
    }

    const isStarter = !e.prevo;

    // Egg Tier
    let eggTier = 'common';
    if (isLegendary && finalBst >= 600) eggTier = 'legendary';
    else if (isLegendary) eggTier = 'manaphy';
    else if (finalBst >= 550) eggTier = 'epic';
    else if (finalBst >= 480) eggTier = 'rare';

    // Biomes
    const biomeSet = new Set();
    for (const t of types) {
      for (const b of TYPE_TO_BIOMES[t] || ['plains']) biomeSet.add(b);
    }
    if (isLegendary) biomeSet.add('space');
    const biomes = Array.from(biomeSet);

    const learnset = buildLearnset(types, bs);

    // Compact tuple format to keep JSON lean (~280 KB uncompressed, ~55 KB gzipped!)
    compactList.push([
      num,
      e.key,
      e.name,
      types,
      [bs.hp, bs.atk, bs.def, bs.spa, bs.spd, bs.spe],
      catchRate,
      baseExp,
      starterCost,
      isStarter ? 1 : 0,
      mappedAbs,
      passive,
      learnset,
      evo,
      biomes,
      eggTier,
      getGeneration(num),
    ]);
  }

  const outPath = path.resolve('src/data/allSpecies.json');
  fs.writeFileSync(outPath, JSON.stringify(compactList));
  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`Wrote ${compactList.length} Pokémon to ${outPath} (${sizeKb} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
