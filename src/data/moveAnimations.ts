import { MOVE_LIST } from './moves';

export type MoveAnimStyle =
  | 'flame_stream'
  | 'fire_burst'
  | 'lightning_bolt'
  | 'tidal_wave'
  | 'quake_fissure'
  | 'ice_beam'
  | 'dark_orb'
  | 'claw_slash'
  | 'sword_dance'
  | 'heal_pulse'
  | 'protect_shield'
  | 'energy_beam'
  | 'rock_barrage'
  | 'toxic_splash'
  | 'wind_gust'
  | 'impact_rush'
  | 'debuff_wave'
  | 'meteor_storm'
  | 'psychic_rings'
  | 'dragon_surge'
  | 'frost_nova'
  | 'blade_cross'
  | 'venom_fang';

export interface MoveAnimationDef {
  moveId: string;
  style: MoveAnimStyle;
  primaryColor: string;
  secondaryColor: string;
  shake: boolean;
  flash: boolean;
  durationMs: number;
  description: string;
}

const a = (
  moveId: string,
  style: MoveAnimStyle,
  primaryColor: string,
  secondaryColor: string,
  shake = false,
  flash = false,
  durationMs = 520,
  description = ''
): [string, MoveAnimationDef] => [
  moveId,
  { moveId, style, primaryColor, secondaryColor, shake, flash, durationMs, description },
];

/**
 * Explicit 100% animation assignment for EVERY move in src/data/moves.ts.
 * Automated Vitest test verifies zero moves are missing from MOVE_ANIMATIONS.
 */
export const MOVE_ANIMATIONS: Record<string, MoveAnimationDef> = Object.fromEntries([
  // === NORMAL ===
  a('tackle', 'impact_rush', '#e2e8f0', '#94a3b8', false, false, 400, 'Direct kinetic charge impact'),
  a('scratch', 'claw_slash', '#f8fafc', '#cbd5e1', false, false, 400, 'Sharp white triple-claw rakes'),
  a('pound', 'impact_rush', '#f1f5f9', '#cbd5e1', false, false, 400, 'Heavy downward kinetic slam'),
  a('quick_attack', 'impact_rush', '#fef08a', '#ffffff', false, true, 340, 'High-speed afterimage dash'),
  a('extreme_speed', 'impact_rush', '#fde047', '#38bdf8', true, true, 360, 'Blinding Mach-2 golden flash rush'),
  a('slash', 'claw_slash', '#ffffff', '#facc15', false, true, 420, 'Crisp glowing critical slash'),
  a('body_slam', 'impact_rush', '#cbd5e1', '#fbbf24', true, false, 480, 'Full-weight shockwave drop'),
  a('double_edge', 'impact_rush', '#f8fafc', '#ef4444', true, true, 520, 'Reckless crimson-white ram'),
  a('hyper_voice', 'debuff_wave', '#f8fafc', '#38bdf8', true, true, 520, 'Expanding sonic shock rings'),
  a('tri_attack', 'energy_beam', '#ef4444', '#38bdf8', true, true, 540, 'Tri-elemental Fire/Ice/Electric prism beam'),
  a('facade', 'impact_rush', '#fb923c', '#fde047', true, true, 460, 'Burning determination strike'),
  a('headbutt', 'impact_rush', '#e2e8f0', '#fbbf24', true, false, 440, 'Concussive skull impact'),
  a('double_slap', 'impact_rush', '#fbcfe8', '#ffffff', false, false, 420, 'Rapid multi-slap bursts'),
  a('growl', 'debuff_wave', '#cbd5e1', '#94a3b8', false, false, 440, 'Acoustic warning soundwaves'),
  a('tail_whip', 'debuff_wave', '#fde047', '#ffffff', false, false, 420, 'Distracting charm ripples'),
  a('swords_dance', 'sword_dance', '#38bdf8', '#fde047', false, true, 560, 'Orbiting luminous pixel broadswords'),
  a('protect', 'protect_shield', '#34d399', '#a7f3d0', false, true, 500, 'Hexagonal emerald energy shield'),
  a('recover', 'heal_pulse', '#4ade80', '#fef08a', false, true, 540, 'Ascending cellular restoration orbs'),
  a('shell_smash', 'sword_dance', '#f97316', '#facc15', true, true, 560, 'Shattering shell surge aura'),
  a('glare', 'debuff_wave', '#facc15', '#ef4444', false, true, 480, 'Intimidating paralyzing gaze'),
  a('sing', 'debuff_wave', '#f472b6', '#fbcfe8', false, false, 520, 'Floating lullaby sound waves'),
  a('supersonic', 'debuff_wave', '#a78bfa', '#38bdf8', false, false, 460, 'Disorienting ultrasonic rings'),
  a('belly_drum', 'sword_dance', '#ef4444', '#fde047', true, true, 560, 'Thundering drum power surge'),

  // === FIRE ===
  a('ember', 'flame_stream', '#fb923c', '#fde047', false, false, 440, 'Volley of glowing fire sparks'),
  a('flame_wheel', 'fire_burst', '#f97316', '#fde047', false, true, 460, 'Spinning blazing wheel tackle'),
  a('fire_fang', 'venom_fang', '#ef4444', '#fb923c', false, false, 450, 'Fiery jaw crunch burst'),
  a('fire_punch', 'fire_burst', '#f97316', '#fef08a', true, true, 460, 'Blazing fist detonation'),
  a('flamethrower', 'flame_stream', '#ef4444', '#fde047', true, true, 580, 'Sustained roaring jet of flames'),
  a('fire_blast', 'meteor_storm', '#dc2626', '#fef08a', true, true, 640, 'Massive kanji-star inferno detonation'),
  a('flare_blitz', 'fire_burst', '#ef4444', '#facc15', true, true, 560, 'Cloaked supersonic wildfire crash'),
  a('blaze_kick', 'fire_burst', '#fb923c', '#ef4444', true, true, 480, 'Sweeping flaming arc kick'),
  a('heat_wave', 'flame_stream', '#f97316', '#dc2626', true, true, 560, 'Scorching thermal wind torrent'),
  a('overheat', 'fire_burst', '#b91c1c', '#fef08a', true, true, 640, 'Blinding white-hot supernova flare'),
  a('will_o_wisp', 'dark_orb', '#818cf8', '#38bdf8', false, true, 520, 'Sinister orbiting ghostly blue flames'),
  a('sacred_fire', 'fire_burst', '#f43f5e', '#fde047', true, true, 600, 'Mystical crimson-gold phoenix flames'),

  // === WATER ===
  a('water_gun', 'tidal_wave', '#38bdf8', '#e0f2fe', false, false, 420, 'Pressurized jet of water'),
  a('aqua_jet', 'impact_rush', '#38bdf8', '#ffffff', false, true, 360, 'High-velocity aquatic torpedo dash'),
  a('water_pulse', 'tidal_wave', '#0ea5e9', '#bae6fd', false, false, 480, 'Pulsing concentric water rings'),
  a('bubble_beam', 'tidal_wave', '#60a5fa', '#e0f2fe', false, false, 480, 'Stream of shimmering pressurized bubbles'),
  a('waterfall', 'tidal_wave', '#0284c7', '#7dd3fc', true, true, 500, 'Crashing vertical cascade rush'),
  a('scald', 'tidal_wave', '#38bdf8', '#fb923c', true, false, 520, 'Steaming boiling water torrent'),
  a('surf', 'tidal_wave', '#0284c7', '#e0f2fe', true, true, 600, 'Giant cresting tidal wave across arena'),
  a('aqua_tail', 'tidal_wave', '#2563eb', '#93c5fd', true, false, 480, 'Raging ocean tail sweep'),
  a('muddy_water', 'tidal_wave', '#a16207', '#38bdf8', true, false, 540, 'Surging murky brown floodwave'),
  a('hydro_pump', 'energy_beam', '#0284c7', '#e0f2fe', true, true, 600, 'High-pressure hydro cannon blast'),
  a('crabhammer', 'impact_rush', '#0ea5e9', '#f8fafc', true, true, 480, 'Crushing aquatic pincer smash'),

  // === GRASS ===
  a('vine_whip', 'claw_slash', '#22c55e', '#86efac', false, false, 420, 'Snapping twin vine lashes'),
  a('absorb', 'heal_pulse', '#4ade80', '#bbf7d0', false, false, 460, 'Draining green vitality orbs'),
  a('mega_drain', 'heal_pulse', '#22c55e', '#fde047', false, true, 500, 'Dense stream of siphoned energy'),
  a('razor_leaf', 'claw_slash', '#4ade80', '#16a34a', false, false, 460, 'Spinning volley of razor leaves'),
  a('bullet_seed', 'impact_rush', '#84cc16', '#fef08a', false, false, 480, 'Rapid-fire seed barrage'),
  a('giga_drain', 'heal_pulse', '#16a34a', '#a3e635', true, true, 540, 'Massive emerald life-drain beam'),
  a('seed_bomb', 'rock_barrage', '#65a30d', '#fde047', true, false, 500, 'Exploding falling seed pods'),
  a('energy_ball', 'energy_beam', '#22c55e', '#fef08a', true, true, 520, 'Concentrated emerald nature sphere'),
  a('leaf_blade', 'blade_cross', '#10b981', '#bbf7d0', true, true, 480, 'Glowing emerald sword-leaf cross-slash'),
  a('solar_beam', 'energy_beam', '#fde047', '#4ade80', true, true, 640, 'Charging solar core into blinding laser'),
  a('leaf_storm', 'wind_gust', '#16a34a', '#86efac', true, true, 600, 'Whirling hurricane of sharp foliage'),
  a('leech_seed', 'toxic_splash', '#4ade80', '#166534', false, false, 480, 'Arcing seed pods sprouting vines'),
  a('sleep_powder', 'toxic_splash', '#38bdf8', '#a7f3d0', false, false, 500, 'Drifting shimmering sleep pollen'),
  a('spore', 'toxic_splash', '#fde047', '#f472b6', false, true, 520, 'Dense hypnotic mushroom spore cloud'),
  a('synthesis', 'heal_pulse', '#fde047', '#4ade80', false, true, 540, 'Sunbeam restorative glow'),

  // === ELECTRIC ===
  a('thunder_shock', 'lightning_bolt', '#fde047', '#ffffff', false, true, 420, 'Quick jolt of yellow lightning'),
  a('spark', 'lightning_bolt', '#facc15', '#38bdf8', false, true, 440, 'Electrified dash with sparks'),
  a('thunder_punch', 'lightning_bolt', '#facc15', '#fef08a', true, true, 460, 'Crackling electrified uppercut'),
  a('discharge', 'lightning_bolt', '#fde047', '#38bdf8', true, true, 540, 'Radiating ring of electric arcs'),
  a('thunderbolt', 'lightning_bolt', '#facc15', '#ffffff', true, true, 560, 'Concentrated vertical thunderbolt strike'),
  a('wild_charge', 'lightning_bolt', '#eab308', '#fef08a', true, true, 520, 'High-voltage reckless tackle'),
  a('thunder', 'lightning_bolt', '#fde047', '#38bdf8', true, true, 640, 'Sky-splitting storm lightning pillar'),
  a('volt_tackle', 'lightning_bolt', '#facc15', '#f97316', true, true, 600, 'Blazing golden-electric blitz'),
  a('thunder_wave', 'lightning_bolt', '#fde047', '#a78bfa', false, true, 460, 'Paralyzing static pulse web'),

  // === ICE ===
  a('powder_snow', 'ice_beam', '#bae6fd', '#ffffff', false, false, 460, 'Flurry of icy snow crystals'),
  a('ice_shard', 'ice_beam', '#38bdf8', '#e0f2fe', false, true, 380, 'Rapid hurled glacial dagger'),
  a('icy_wind', 'wind_gust', '#7dd3fc', '#e0f2fe', false, false, 480, 'Chilling frost gust'),
  a('ice_punch', 'ice_beam', '#38bdf8', '#ffffff', true, true, 460, 'Frozen knuckle shatter impact'),
  a('icicle_spear', 'ice_beam', '#0ea5e9', '#bae6fd', false, false, 500, 'Volley of sharp ice lances'),
  a('ice_beam', 'ice_beam', '#38bdf8', '#e0f2fe', true, true, 580, 'Zig-zagging cryogenic beam & frost crystals'),
  a('blizzard', 'frost_nova', '#bae6fd', '#ffffff', true, true, 640, 'Howling whiteout crystalline frost nova'),
  a('icicle_crash', 'meteor_storm', '#38bdf8', '#e0f2fe', true, true, 560, 'Crashing giant icicles from above'),

  // === FIGHTING ===
  a('karate_chop', 'claw_slash', '#ef4444', '#fbbf24', false, false, 420, 'Sharp martial downward chop'),
  a('mach_punch', 'impact_rush', '#f97316', '#fde047', false, true, 340, 'Blinding priority fist strike'),
  a('double_kick', 'impact_rush', '#ef4444', '#fca5a5', false, false, 440, 'Rapid twin martial kicks'),
  a('brick_break', 'claw_slash', '#f97316', '#ffffff', true, true, 460, 'Barrier-shattering palm strike'),
  a('drain_punch', 'heal_pulse', '#fb923c', '#4ade80', true, true, 500, 'Energy-siphoning martial punch'),
  a('aura_sphere', 'energy_beam', '#38bdf8', '#818cf8', true, true, 540, 'Homing blue aura energy sphere'),
  a('cross_chop', 'blade_cross', '#dc2626', '#fde047', true, true, 500, 'X-shaped high-crit double chop'),
  a('close_combat', 'impact_rush', '#dc2626', '#fbbf24', true, true, 580, 'Relentless barrage of fierce blows'),
  a('focus_blast', 'energy_beam', '#f97316', '#fde047', true, true, 620, 'Concentrated fiery-gold energy blast'),
  a('bulk_up', 'sword_dance', '#ef4444', '#fb923c', false, true, 500, 'Muscular power-up crimson aura'),

  // === POISON ===
  a('poison_sting', 'toxic_splash', '#a855f7', '#d8b4fe', false, false, 400, 'Venomous needle dart'),
  a('acid', 'toxic_splash', '#a3e635', '#c084fc', false, false, 440, 'Corrosive bubbling spray'),
  a('poison_jab', 'toxic_splash', '#9333ea', '#a3e635', true, false, 460, 'Steeped venomous thrust'),
  a('sludge_bomb', 'toxic_splash', '#9333ea', '#d946ef', true, false, 520, 'Hurled exploding sludge glob'),
  a('sludge_wave', 'tidal_wave', '#7e22ce', '#c084fc', true, true, 580, 'Giant surging violet sludge wave'),
  a('gunk_shot', 'rock_barrage', '#6b21a8', '#a3e635', true, true, 560, 'Heavy toxic barrage impact'),
  a('toxic', 'toxic_splash', '#581c87', '#e879f9', false, true, 520, 'Bubbling lethal poison puddle'),

  // === GROUND ===
  a('mud_slap', 'quake_fissure', '#b45309', '#d97706', false, false, 420, 'Splattering mud toss'),
  a('bulldoze', 'quake_fissure', '#d97706', '#fde047', true, false, 500, 'Ground-stomping tremor'),
  a('dig', 'quake_fissure', '#92400e', '#fbbf24', true, false, 520, 'Subterranean ambush eruption'),
  a('earth_power', 'quake_fissure', '#f59e0b', '#ef4444', true, true, 560, 'Erupting golden tectonic pillar'),
  a('earthquake', 'quake_fissure', '#d97706', '#fef08a', true, true, 640, 'Arena-shattering seismic fissures'),
  a('precipice_blades', 'quake_fissure', '#dc2626', '#fb923c', true, true, 660, 'Jagged crimson stone blades erupting'),

  // === FLYING ===
  a('peck', 'impact_rush', '#f8fafc', '#93c5fd', false, false, 380, 'Sharp beak jab'),
  a('wing_attack', 'wind_gust', '#e2e8f0', '#93c5fd', false, false, 440, 'Wide sweeping wing strike'),
  a('aerial_ace', 'claw_slash', '#e0f2fe', '#ffffff', false, true, 420, 'Unavoidable lightning-fast air slash'),
  a('air_slash', 'wind_gust', '#bae6fd', '#38bdf8', true, true, 500, 'Crescent blade of slicing air'),
  a('drill_peck', 'impact_rush', '#cbd5e1', '#38bdf8', true, false, 480, 'Corkscrew spinning beak strike'),
  a('hurricane', 'wind_gust', '#94a3b8', '#38bdf8', true, true, 640, 'Roaring vortex tempest'),
  a('brave_bird', 'wind_gust', '#38bdf8', '#fde047', true, true, 580, 'Blazing sky-dive impact'),
  a('roost', 'heal_pulse', '#bae6fd', '#4ade80', false, true, 500, 'Feathered restorative perch glow'),

  // === PSYCHIC ===
  a('confusion', 'energy_beam', '#f472b6', '#c084fc', false, true, 460, 'Shimmering telekinetic pulse'),
  a('psybeam', 'energy_beam', '#ec4899', '#38bdf8', false, true, 500, 'Prismatic rainbow psychic ray'),
  a('zen_headbutt', 'impact_rush', '#f472b6', '#38bdf8', true, true, 480, 'Psychic-coated headbutt slam'),
  a('psychic', 'psychic_rings', '#ec4899', '#e879f9', true, true, 580, 'Overwhelming telekinetic crush wave'),
  a('psyshock', 'psychic_rings', '#d946ef', '#fde047', true, true, 540, 'Materialized psychic shockwave'),
  a('psystrike', 'meteor_storm', '#c026d3', '#38bdf8', true, true, 640, 'Shattering astral psychic orb blast'),
  a('calm_mind', 'sword_dance', '#f472b6', '#818cf8', false, true, 520, 'Serene glowing meditation rings'),
  a('agility', 'sword_dance', '#38bdf8', '#ffffff', false, true, 460, 'Speed-blur afterimage rings'),
  a('hypnosis', 'debuff_wave', '#a855f7', '#f472b6', false, true, 520, 'Hypnotic oscillating rings'),

  // === BUG ===
  a('bug_bite', 'venom_fang', '#84cc16', '#bef264', false, false, 420, 'Snapping mandible crunch'),
  a('silver_wind', 'wind_gust', '#e2e8f0', '#a3e635', false, true, 520, 'Glittering powdery wind gust'),
  a('x_scissor', 'blade_cross', '#84cc16', '#fef08a', true, true, 480, 'Crisp glowing green X-slash'),
  a('bug_buzz', 'debuff_wave', '#a3e635', '#fde047', true, true, 540, 'Resonant sonic insect wave'),
  a('leech_life', 'heal_pulse', '#84cc16', '#ef4444', true, false, 500, 'Draining crimson-green fangs'),
  a('megahorn', 'impact_rush', '#65a30d', '#fde047', true, true, 580, 'Colossal green-gold horn ram'),
  a('quiver_dance', 'sword_dance', '#a3e635', '#f472b6', false, true, 560, 'Mystical sparkling petal dance'),

  // === ROCK ===
  a('rock_throw', 'rock_barrage', '#a8a29e', '#d6d3d1', false, false, 440, 'Hurled jagged boulder'),
  a('rock_tomb', 'rock_barrage', '#78716c', '#d97706', true, false, 500, 'Falling enclosing stone slabs'),
  a('rock_slide', 'rock_barrage', '#a8a29e', '#fbbf24', true, false, 560, 'Avalanche of tumbling boulders'),
  a('power_gem', 'energy_beam', '#fbbf24', '#f472b6', true, true, 540, 'Sparkling gemstone prism laser'),
  a('stone_edge', 'rock_barrage', '#d6d3d1', '#fde047', true, true, 560, 'Erupting razor-sharp stone spires'),
  a('head_smash', 'rock_barrage', '#78716c', '#ef4444', true, true, 640, 'Cataclysmic rocky skull crash'),

  // === GHOST ===
  a('lick', 'dark_orb', '#a855f7', '#f472b6', false, false, 400, 'Spectral ghostly swipe'),
  a('shadow_sneak', 'dark_orb', '#4c1d95', '#a855f7', false, true, 380, 'Extending shadow ambush strike'),
  a('shadow_claw', 'claw_slash', '#7c3aed', '#e879f9', true, true, 480, 'Wicked violet phantom claw slash'),
  a('shadow_ball', 'dark_orb', '#6d28d9', '#c084fc', true, true, 560, 'Swirling dark spectral sphere'),
  a('confuse_ray', 'dark_orb', '#fde047', '#a855f7', false, true, 500, 'Eerie erratic spectral ray'),

  // === DRAGON ===
  a('dragon_breath', 'dragon_surge', '#6366f1', '#38bdf8', false, true, 520, 'Mystic draconic energy breath'),
  a('dragon_claw', 'blade_cross', '#4f46e5', '#38bdf8', true, true, 500, 'Fierce glowing indigo dragon cross-claws'),
  a('dragon_pulse', 'dragon_surge', '#6366f1', '#e879f9', true, true, 580, 'Roaring draconic twin-helix shockwave'),
  a('outrage', 'fire_burst', '#4f46e5', '#ef4444', true, true, 620, 'Unbridled crimson-violet draconic fury'),
  a('draco_meteor', 'rock_barrage', '#f97316', '#6366f1', true, true, 680, 'Raining flaming cosmic dragon meteors'),
  a('dragon_dance', 'sword_dance', '#6366f1', '#f43f5e', false, true, 560, 'Swirling draconic mystic rings'),

  // === DARK ===
  a('bite', 'venom_fang', '#52525b', '#e4e4e7', false, false, 440, 'Vicious clamping fangs'),
  a('sucker_punch', 'blade_cross', '#27272a', '#f43f5e', true, true, 400, 'Sneaky shadow-step ambush'),
  a('night_slash', 'blade_cross', '#3f3f46', '#c084fc', true, true, 480, 'Flash of dark-violet moonlight cross-slash'),
  a('crunch', 'venom_fang', '#3f3f46', '#f43f5e', true, false, 480, 'Armor-breaking fang crunch'),
  a('dark_pulse', 'psychic_rings', '#18181b', '#a855f7', true, true, 560, 'Expanding rings of dark malice'),
  a('nasty_plot', 'sword_dance', '#581c87', '#f43f5e', false, true, 520, 'Scheming dark-crimson aura'),

  // === STEEL ===
  a('metal_claw', 'claw_slash', '#cbd5e1', '#94a3b8', false, true, 440, 'Gleaming metallic claw rake'),
  a('bullet_punch', 'impact_rush', '#e2e8f0', '#38bdf8', false, true, 360, 'Rapid silver priority fist'),
  a('iron_head', 'impact_rush', '#94a3b8', '#f8fafc', true, true, 480, 'Metallic chrome headbutt smash'),
  a('flash_cannon', 'energy_beam', '#e2e8f0', '#38bdf8', true, true, 560, 'Silver-white concentrated light beam'),
  a('meteor_mash', 'meteor_storm', '#94a3b8', '#fde047', true, true, 600, 'Star-trailed comet fist impact'),
  a('iron_tail', 'blade_cross', '#cbd5e1', '#fde047', true, true, 520, 'Gleaming steel tail cleave'),
  a('iron_defense', 'protect_shield', '#94a3b8', '#e2e8f0', false, true, 500, 'Hardening metallic sheen barrier'),

  // === FAIRY ===
  a('fairy_wind', 'wind_gust', '#f472b6', '#fbcfe8', false, false, 460, 'Sparkling pastel fairy breeze'),
  a('draining_kiss', 'heal_pulse', '#f472b6', '#4ade80', false, true, 480, 'Pink heart-sparkle vitality drain'),
  a('dazzling_gleam', 'psychic_rings', '#f9a8d4', '#fef08a', true, true, 560, 'Blinding iridescent fairy flash'),
  a('play_rough', 'impact_rush', '#f472b6', '#fde047', true, false, 520, 'Wild sparkling cloud scuffle'),
  a('moonblast', 'meteor_storm', '#f472b6', '#e0f2fe', true, true, 640, 'Lunar orb crashing down in pink light'),
  a('charm', 'debuff_wave', '#fbcfe8', '#f472b6', false, false, 460, 'Floating pastel charm ripples'),
]);

export function getMoveAnimation(moveId: string): MoveAnimationDef {
  return MOVE_ANIMATIONS[moveId] ?? MOVE_ANIMATIONS['tackle'];
}

/**
 * Shared effective animation duration (in ms) used by BOTH MoveAnimationLayer and BattleScreen playback.
 * Ensures every attack animation completes recognisably before the battle queue advances (HYP-142).
 */
export function getEffectiveMoveAnimMs(
  moveId: string,
  battleSpeed: 1 | 2 | 3 | 4 = 1,
  reducedMotion = false,
  skipAnimations = false
): number {
  if (skipAnimations) return 90;
  const def = getMoveAnimation(moveId);
  if (reducedMotion) return Math.max(140, Math.round(def.durationMs * 0.35));
  const speedDiv = battleSpeed === 4 ? 2.4 : battleSpeed === 3 ? 1.9 : battleSpeed === 2 ? 1.5 : 1;
  return Math.max(180, Math.round(def.durationMs / speedDiv));
}

export function getMissingMoveAnimations(): string[] {
  return MOVE_LIST.map((m) => m.id).filter((id) => !MOVE_ANIMATIONS[id]);
}
