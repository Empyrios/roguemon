import { MoveDef } from '../types/pokemon';

const MOVE_ARRAY: MoveDef[] = [
  // === NORMAL ===
  { id: 'tackle', name: 'Tackle', type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, description: 'A physical attack in which the user charges and slams into the target.' },
  { id: 'scratch', name: 'Scratch', type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, description: 'Hard, pointed, sharp claws rake the target to inflict damage.' },
  { id: 'pound', name: 'Pound', type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, description: 'The target is physically pounded with a long tail or a foreleg.' },
  { id: 'quick_attack', name: 'Quick Attack', type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, description: 'Lunges at the target at blinding speed. Always goes first.' },
  { id: 'extreme_speed', name: 'Extreme Speed', type: 'normal', category: 'physical', power: 80, accuracy: 100, pp: 5, priority: 2, description: 'Charges the target at blinding speed with +2 priority.' },
  { id: 'slash', name: 'Slash', type: 'normal', category: 'physical', power: 70, accuracy: 100, pp: 20, critRatio: 2, description: 'Slashes the target with sharp claws. High critical-hit ratio.' },
  { id: 'body_slam', name: 'Body Slam', type: 'normal', category: 'physical', power: 85, accuracy: 100, pp: 15, secondary: { chance: 30, status: 'PAR' }, description: 'Drops onto the target with full body weight. 30% chance to paralyze.' },
  { id: 'double_edge', name: 'Double-Edge', type: 'normal', category: 'physical', power: 120, accuracy: 100, pp: 15, recoilRatio: 0.33, description: 'A reckless, life-risking tackle that also deals 1/3 recoil damage.' },
  { id: 'hyper_voice', name: 'Hyper Voice', type: 'normal', category: 'special', power: 90, accuracy: 100, pp: 10, description: 'Lets loose a horribly echoing shout with the power to inflict damage.' },
  { id: 'tri_attack', name: 'Tri Attack', type: 'normal', category: 'special', power: 80, accuracy: 100, pp: 10, secondary: { chance: 20, status: 'PAR' }, description: 'Strikes with a simultaneous three-beam attack. May inflict status.' },
  { id: 'facade', name: 'Facade', type: 'normal', category: 'physical', power: 70, accuracy: 100, pp: 20, description: 'An attack move that doubles its power if the user is poisoned, burned, or paralyzed.' },
  { id: 'headbutt', name: 'Headbutt', type: 'normal', category: 'physical', power: 70, accuracy: 100, pp: 15, secondary: { chance: 30, volatile: 'flinch' }, description: 'Sticks out its head and attacks by charging straight into the target. May flinch.' },
  { id: 'double_slap', name: 'Double Slap', type: 'normal', category: 'physical', power: 20, accuracy: 90, pp: 15, multiHit: [2, 5], description: 'Slaps the target repeatedly, hitting 2 to 5 times in a row.' },
  { id: 'growl', name: 'Growl', type: 'normal', category: 'status', power: 0, accuracy: 100, pp: 40, statChanges: { target: 'opponent', stages: { atk: -1 } }, description: 'Growls in an endearing way, lowering the target\'s Attack by 1 stage.' },
  { id: 'tail_whip', name: 'Tail Whip', type: 'normal', category: 'status', power: 0, accuracy: 100, pp: 30, statChanges: { target: 'opponent', stages: { def: -1 } }, description: 'Wags its tail cutely, lowering the target\'s Defense by 1 stage.' },
  { id: 'swords_dance', name: 'Swords Dance', type: 'normal', category: 'status', power: 0, accuracy: 0, pp: 20, statChanges: { target: 'self', stages: { atk: 2 } }, description: 'A frenetic dance to uplift the fighting spirit. Sharply raises Attack (+2).' },
  { id: 'protect', name: 'Protect', type: 'normal', category: 'status', power: 0, accuracy: 0, pp: 10, priority: 4, protect: true, description: 'Completely protects the user from attacks this turn. Less likely to succeed consecutively.' },
  { id: 'recover', name: 'Recover', type: 'normal', category: 'status', power: 0, accuracy: 0, pp: 10, healRatio: 0.5, description: 'Restores the user\'s HP by half of its max HP.' },
  { id: 'shell_smash', name: 'Shell Smash', type: 'normal', category: 'status', power: 0, accuracy: 0, pp: 15, statChanges: { target: 'self', stages: { atk: 2, spa: 2, spe: 2, def: -1, spd: -1 } }, description: 'Lowers Def/SpD by 1 stage, but sharply raises Atk, SpA, and Spe (+2).' },
  { id: 'glare', name: 'Glare', type: 'normal', category: 'status', power: 0, accuracy: 100, pp: 30, statusEffect: 'PAR', description: 'Intimidates the target with a frightening glare to leave it paralyzed.' },
  { id: 'sing', name: 'Sing', type: 'normal', category: 'status', power: 0, accuracy: 65, pp: 15, statusEffect: 'SLP', description: 'A soothing lullaby is sung in a calming voice that puts the target to sleep.' },
  { id: 'supersonic', name: 'Supersonic', type: 'normal', category: 'status', power: 0, accuracy: 70, pp: 20, volatileEffect: 'confusion', description: 'Generates an odd sound wave from its body that confuses the target.' },
  { id: 'belly_drum', name: 'Belly Drum', type: 'normal', category: 'status', power: 0, accuracy: 0, pp: 10, statChanges: { target: 'self', stages: { atk: 4 } }, description: 'Massively boosts Attack (+4 stages).' },

  // === FIRE ===
  { id: 'ember', name: 'Ember', type: 'fire', category: 'special', power: 40, accuracy: 100, pp: 25, secondary: { chance: 10, status: 'BRN' }, description: 'Attacked with small flames. 10% chance to inflict a burn.' },
  { id: 'flame_wheel', name: 'Flame Wheel', type: 'fire', category: 'physical', power: 60, accuracy: 100, pp: 25, secondary: { chance: 10, status: 'BRN' }, description: 'Cloaks itself in fire and charges at the target. May burn.' },
  { id: 'fire_fang', name: 'Fire Fang', type: 'fire', category: 'physical', power: 65, accuracy: 95, pp: 15, secondary: { chance: 10, status: 'BRN' }, description: 'Bites with flame-cloaked fangs. May burn or flinch.' },
  { id: 'fire_punch', name: 'Fire Punch', type: 'fire', category: 'physical', power: 75, accuracy: 100, pp: 15, secondary: { chance: 10, status: 'BRN' }, description: 'A fiery punch that may leave the target with a burn.' },
  { id: 'flamethrower', name: 'Flamethrower', type: 'fire', category: 'special', power: 90, accuracy: 100, pp: 15, secondary: { chance: 10, status: 'BRN' }, description: 'Scorches the target with an intense blast of fire. 10% burn chance.' },
  { id: 'fire_blast', name: 'Fire Blast', type: 'fire', category: 'special', power: 110, accuracy: 85, pp: 5, secondary: { chance: 10, status: 'BRN' }, description: 'Attacks with an intense blast of all-consuming fire. May burn.' },
  { id: 'flare_blitz', name: 'Flare Blitz', type: 'fire', category: 'physical', power: 120, accuracy: 100, pp: 15, recoilRatio: 0.33, secondary: { chance: 10, status: 'BRN' }, description: 'Cloaks itself in fire and charges recklessly. Takes 1/3 recoil.' },
  { id: 'blaze_kick', name: 'Blaze Kick', type: 'fire', category: 'physical', power: 85, accuracy: 90, pp: 10, critRatio: 2, secondary: { chance: 10, status: 'BRN' }, description: 'A fiery kick with a high critical-hit ratio. May burn.' },
  { id: 'heat_wave', name: 'Heat Wave', type: 'fire', category: 'special', power: 95, accuracy: 90, pp: 10, secondary: { chance: 10, status: 'BRN' }, description: 'Exhales hot breath on the target. May leave a burn.' },
  { id: 'overheat', name: 'Overheat', type: 'fire', category: 'special', power: 130, accuracy: 90, pp: 5, secondary: { chance: 100, target: 'self', statChanges: { spa: -2 } }, description: 'Attacks at full power, then harshly lowers the user\'s Sp. Atk (-2).' },
  { id: 'will_o_wisp', name: 'Will-O-Wisp', type: 'fire', category: 'status', power: 0, accuracy: 85, pp: 15, statusEffect: 'BRN', description: 'Shoots a sinister bluish-white flame that inflicts a burn.' },
  { id: 'sacred_fire', name: 'Sacred Fire', type: 'fire', category: 'physical', power: 100, accuracy: 95, pp: 5, secondary: { chance: 50, status: 'BRN' }, description: 'Razes the target with a mystical fire. 50% chance to burn.' },

  // === WATER ===
  { id: 'water_gun', name: 'Water Gun', type: 'water', category: 'special', power: 40, accuracy: 100, pp: 25, description: 'Blasts the target with a forceful shot of water.' },
  { id: 'aqua_jet', name: 'Aqua Jet', type: 'water', category: 'physical', power: 40, accuracy: 100, pp: 20, priority: 1, description: 'Lunges at the target at blinding speed. Always strikes first.' },
  { id: 'water_pulse', name: 'Water Pulse', type: 'water', category: 'special', power: 60, accuracy: 100, pp: 20, secondary: { chance: 20, volatile: 'confusion' }, description: 'Attacks with a pulsing blast of water. 20% chance to confuse.' },
  { id: 'bubble_beam', name: 'Bubble Beam', type: 'water', category: 'special', power: 65, accuracy: 100, pp: 20, secondary: { chance: 10, target: 'opponent', statChanges: { spe: -1 } }, description: 'Forcefully sprays bubbles that may lower Speed.' },
  { id: 'waterfall', name: 'Waterfall', type: 'water', category: 'physical', power: 80, accuracy: 100, pp: 15, secondary: { chance: 20, volatile: 'flinch' }, description: 'Charges at the target with the power of a waterfall. 20% flinch chance.' },
  { id: 'scald', name: 'Scald', type: 'water', category: 'special', power: 80, accuracy: 100, pp: 15, secondary: { chance: 30, status: 'BRN' }, description: 'Shoots boiling hot water at the target. 30% chance to burn.' },
  { id: 'surf', name: 'Surf', type: 'water', category: 'special', power: 90, accuracy: 100, pp: 15, description: 'Swamps the battlefield with a giant wave.' },
  { id: 'aqua_tail', name: 'Aqua Tail', type: 'water', category: 'physical', power: 90, accuracy: 90, pp: 10, description: 'Swings its tail as if it were a vicious wave in a raging storm.' },
  { id: 'muddy_water', name: 'Muddy Water', type: 'water', category: 'special', power: 90, accuracy: 85, pp: 10, secondary: { chance: 30, target: 'opponent', statChanges: { acc: -1 } }, description: 'Shoots muddy water that may lower the target\'s accuracy.' },
  { id: 'hydro_pump', name: 'Hydro Pump', type: 'water', category: 'special', power: 110, accuracy: 80, pp: 5, description: 'Blasts the target with a huge volume of water launched under great pressure.' },
  { id: 'crabhammer', name: 'Crabhammer', type: 'water', category: 'physical', power: 100, accuracy: 90, pp: 10, critRatio: 2, description: 'Hammers the target with a large pincer. High critical-hit ratio.' },

  // === GRASS ===
  { id: 'vine_whip', name: 'Vine Whip', type: 'grass', category: 'physical', power: 45, accuracy: 100, pp: 25, description: 'Strikes the target with slender, whiplike vines.' },
  { id: 'absorb', name: 'Absorb', type: 'grass', category: 'special', power: 40, accuracy: 100, pp: 25, drainRatio: 0.5, description: 'A nutrient-draining attack. Restores HP equal to half the damage dealt.' },
  { id: 'mega_drain', name: 'Mega Drain', type: 'grass', category: 'special', power: 55, accuracy: 100, pp: 15, drainRatio: 0.5, description: 'Drains nutrients to restore HP equal to half the damage dealt.' },
  { id: 'razor_leaf', name: 'Razor Leaf', type: 'grass', category: 'physical', power: 55, accuracy: 95, pp: 25, critRatio: 2, description: 'Launches sharp-edged leaves. High critical-hit ratio.' },
  { id: 'bullet_seed', name: 'Bullet Seed', type: 'grass', category: 'physical', power: 25, accuracy: 100, pp: 30, multiHit: [2, 5], description: 'Forcefully shoots seeds at the target 2 to 5 times in a row.' },
  { id: 'giga_drain', name: 'Giga Drain', type: 'grass', category: 'special', power: 75, accuracy: 100, pp: 10, drainRatio: 0.5, description: 'A nutrient-draining attack that restores 50% of damage dealt.' },
  { id: 'seed_bomb', name: 'Seed Bomb', type: 'grass', category: 'physical', power: 80, accuracy: 100, pp: 15, description: 'Slams a barrage of hard-shelled seeds down on the target from above.' },
  { id: 'energy_ball', name: 'Energy Ball', type: 'grass', category: 'special', power: 90, accuracy: 100, pp: 10, secondary: { chance: 10, target: 'opponent', statChanges: { spd: -1 } }, description: 'Draws power from nature and fires it. May lower Sp. Def.' },
  { id: 'leaf_blade', name: 'Leaf Blade', type: 'grass', category: 'physical', power: 90, accuracy: 100, pp: 15, critRatio: 2, description: 'Handles a sharp leaf like a sword. High critical-hit ratio.' },
  { id: 'solar_beam', name: 'Solar Beam', type: 'grass', category: 'special', power: 120, accuracy: 100, pp: 10, description: 'Blasts the target with a bundled beam of solar energy.' },
  { id: 'leaf_storm', name: 'Leaf Storm', type: 'grass', category: 'special', power: 130, accuracy: 90, pp: 5, secondary: { chance: 100, target: 'self', statChanges: { spa: -2 } }, description: 'Whips up a storm of leaves, then harshly lowers the user\'s Sp. Atk (-2).' },
  { id: 'leech_seed', name: 'Leech Seed', type: 'grass', category: 'status', power: 0, accuracy: 90, pp: 10, volatileEffect: 'leech_seed', description: 'Plants a seed on the target that drains 1/8 HP every turn to heal the user.' },
  { id: 'sleep_powder', name: 'Sleep Powder', type: 'grass', category: 'status', power: 0, accuracy: 75, pp: 15, statusEffect: 'SLP', description: 'Scatters a big cloud of sleep-inducing dust around the target.' },
  { id: 'spore', name: 'Spore', type: 'grass', category: 'status', power: 0, accuracy: 100, pp: 15, statusEffect: 'SLP', description: 'Scatters bursts of spores that reliably induce sleep.' },
  { id: 'synthesis', name: 'Synthesis', type: 'grass', category: 'status', power: 0, accuracy: 0, pp: 5, healRatio: 0.5, description: 'Restores 50% of the user\'s max HP using sunlight.' },

  // === ELECTRIC ===
  { id: 'thunder_shock', name: 'Thunder Shock', type: 'electric', category: 'special', power: 40, accuracy: 100, pp: 30, secondary: { chance: 10, status: 'PAR' }, description: 'A jolt of electricity crashes down on the target. May paralyze.' },
  { id: 'spark', name: 'Spark', type: 'electric', category: 'physical', power: 65, accuracy: 100, pp: 20, secondary: { chance: 30, status: 'PAR' }, description: 'Throws an electrically charged tackle. 30% chance to paralyze.' },
  { id: 'thunder_punch', name: 'Thunder Punch', type: 'electric', category: 'physical', power: 75, accuracy: 100, pp: 15, secondary: { chance: 10, status: 'PAR' }, description: 'Punches the target with an electrified fist. May paralyze.' },
  { id: 'discharge', name: 'Discharge', type: 'electric', category: 'special', power: 80, accuracy: 100, pp: 15, secondary: { chance: 30, status: 'PAR' }, description: 'A flare of electricity strikes the target. 30% chance to paralyze.' },
  { id: 'thunderbolt', name: 'Thunderbolt', type: 'electric', category: 'special', power: 90, accuracy: 100, pp: 15, secondary: { chance: 10, status: 'PAR' }, description: 'A strong electric blast crashes down on the target. 10% paralysis chance.' },
  { id: 'wild_charge', name: 'Wild Charge', type: 'electric', category: 'physical', power: 90, accuracy: 100, pp: 15, recoilRatio: 0.25, description: 'Shrouds itself in electricity and smashes into the target. 1/4 recoil.' },
  { id: 'thunder', name: 'Thunder', type: 'electric', category: 'special', power: 110, accuracy: 70, pp: 10, secondary: { chance: 30, status: 'PAR' }, description: 'A wicked thunderbolt drops on the target. 30% chance to paralyze.' },
  { id: 'volt_tackle', name: 'Volt Tackle', type: 'electric', category: 'physical', power: 120, accuracy: 100, pp: 15, recoilRatio: 0.33, secondary: { chance: 10, status: 'PAR' }, description: 'Electrifies itself and charges recklessly. Takes 1/3 recoil.' },
  { id: 'thunder_wave', name: 'Thunder Wave', type: 'electric', category: 'status', power: 0, accuracy: 90, pp: 20, statusEffect: 'PAR', description: 'A weak electric charge is launched at the target, causing paralysis.' },

  // === ICE ===
  { id: 'powder_snow', name: 'Powder Snow', type: 'ice', category: 'special', power: 40, accuracy: 100, pp: 25, secondary: { chance: 10, status: 'FRZ' }, description: 'Chills the target with a gust of powdery snow. May freeze.' },
  { id: 'ice_shard', name: 'Ice Shard', type: 'ice', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, description: 'Flash-freezes chunks of ice and hurls them at +1 priority.' },
  { id: 'icy_wind', name: 'Icy Wind', type: 'ice', category: 'special', power: 55, accuracy: 95, pp: 15, secondary: { chance: 100, target: 'opponent', statChanges: { spe: -1 } }, description: 'Attacks with a gust of chilled air, lowering the target\'s Speed.' },
  { id: 'ice_punch', name: 'Ice Punch', type: 'ice', category: 'physical', power: 75, accuracy: 100, pp: 15, secondary: { chance: 10, status: 'FRZ' }, description: 'Punches with an icy fist. 10% chance to freeze.' },
  { id: 'icicle_spear', name: 'Icicle Spear', type: 'ice', category: 'physical', power: 25, accuracy: 100, pp: 30, multiHit: [2, 5], description: 'Launches sharp icicles at the target 2 to 5 times in a row.' },
  { id: 'ice_beam', name: 'Ice Beam', type: 'ice', category: 'special', power: 90, accuracy: 100, pp: 10, secondary: { chance: 10, status: 'FRZ' }, description: 'Strikes with an icy cold beam of energy. 10% chance to freeze.' },
  { id: 'blizzard', name: 'Blizzard', type: 'ice', category: 'special', power: 110, accuracy: 70, pp: 5, secondary: { chance: 10, status: 'FRZ' }, description: 'A howling blizzard is summoned to strike the target. May freeze.' },
  { id: 'icicle_crash', name: 'Icicle Crash', type: 'ice', category: 'physical', power: 85, accuracy: 90, pp: 10, secondary: { chance: 30, volatile: 'flinch' }, description: 'Drops large icicles on the target. 30% chance to flinch.' },

  // === FIGHTING ===
  { id: 'karate_chop', name: 'Karate Chop', type: 'fighting', category: 'physical', power: 50, accuracy: 100, pp: 25, critRatio: 2, description: 'Attacks with a sharp chop. High critical-hit ratio.' },
  { id: 'mach_punch', name: 'Mach Punch', type: 'fighting', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, description: 'Throws a punch at blinding speed. Always strikes first.' },
  { id: 'double_kick', name: 'Double Kick', type: 'fighting', category: 'physical', power: 30, accuracy: 100, pp: 30, multiHit: [2, 2], description: 'Quickly kicks the target twice in a row.' },
  { id: 'brick_break', name: 'Brick Break', type: 'fighting', category: 'physical', power: 75, accuracy: 100, pp: 15, description: 'Attacks with a swift chop capable of shattering barriers.' },
  { id: 'drain_punch', name: 'Drain Punch', type: 'fighting', category: 'physical', power: 75, accuracy: 100, pp: 10, drainRatio: 0.5, description: 'An energy-draining punch that restores 50% of damage dealt.' },
  { id: 'aura_sphere', name: 'Aura Sphere', type: 'fighting', category: 'special', power: 80, accuracy: 0, pp: 20, description: 'Looses a blast of aura power from deep within. Never misses.' },
  { id: 'cross_chop', name: 'Cross Chop', type: 'fighting', category: 'physical', power: 100, accuracy: 80, pp: 5, critRatio: 2, description: 'Delivers a double chop with crossed forearms. High crit ratio.' },
  { id: 'close_combat', name: 'Close Combat', type: 'fighting', category: 'physical', power: 120, accuracy: 100, pp: 5, secondary: { chance: 100, target: 'self', statChanges: { def: -1, spd: -1 } }, description: 'Fights up close without guarding, lowering own Def and Sp. Def by 1.' },
  { id: 'focus_blast', name: 'Focus Blast', type: 'fighting', category: 'special', power: 120, accuracy: 70, pp: 5, secondary: { chance: 10, target: 'opponent', statChanges: { spd: -1 } }, description: 'Heightens mental focus and unleashes its power. May lower Sp. Def.' },
  { id: 'bulk_up', name: 'Bulk Up', type: 'fighting', category: 'status', power: 0, accuracy: 0, pp: 20, statChanges: { target: 'self', stages: { atk: 1, def: 1 } }, description: 'Tenses muscles to bulk up, raising Attack and Defense by 1 stage.' },

  // === POISON ===
  { id: 'poison_sting', name: 'Poison Sting', type: 'poison', category: 'physical', power: 30, accuracy: 100, pp: 35, secondary: { chance: 30, status: 'PSN' }, description: 'Stabs the target with a poisonous stinger. 30% chance to poison.' },
  { id: 'acid', name: 'Acid', type: 'poison', category: 'special', power: 40, accuracy: 100, pp: 30, secondary: { chance: 10, target: 'opponent', statChanges: { spd: -1 } }, description: 'Sprays harsh acid that may lower Sp. Def.' },
  { id: 'poison_jab', name: 'Poison Jab', type: 'poison', category: 'physical', power: 80, accuracy: 100, pp: 20, secondary: { chance: 30, status: 'PSN' }, description: 'Stabs the target with a tentacle or arm steeped in poison. 30% poison.' },
  { id: 'sludge_bomb', name: 'Sludge Bomb', type: 'poison', category: 'special', power: 90, accuracy: 100, pp: 10, secondary: { chance: 30, status: 'PSN' }, description: 'Hurls unsanitary sludge at the target. 30% chance to poison.' },
  { id: 'sludge_wave', name: 'Sludge Wave', type: 'poison', category: 'special', power: 95, accuracy: 100, pp: 10, secondary: { chance: 10, status: 'PSN' }, description: 'Swamps the area with a giant wave of sludge. May poison.' },
  { id: 'gunk_shot', name: 'Gunk Shot', type: 'poison', category: 'physical', power: 120, accuracy: 80, pp: 5, secondary: { chance: 30, status: 'PSN' }, description: 'Shoots filthy garbage at the target. 30% chance to poison.' },
  { id: 'toxic', name: 'Toxic', type: 'poison', category: 'status', power: 0, accuracy: 90, pp: 10, statusEffect: 'TOX', description: 'Badly poisons the target, dealing escalating damage every turn.' },

  // === GROUND ===
  { id: 'mud_slap', name: 'Mud-Slap', type: 'ground', category: 'special', power: 35, accuracy: 100, pp: 15, secondary: { chance: 100, target: 'opponent', statChanges: { acc: -1 } }, description: 'Hurls mud in the target\'s face to lower its accuracy.' },
  { id: 'bulldoze', name: 'Bulldoze', type: 'ground', category: 'physical', power: 60, accuracy: 100, pp: 20, secondary: { chance: 100, target: 'opponent', statChanges: { spe: -1 } }, description: 'Stomps down on the ground, lowering the target\'s Speed.' },
  { id: 'dig', name: 'Dig', type: 'ground', category: 'physical', power: 80, accuracy: 100, pp: 10, description: 'Burrows underground and strikes the target from below.' },
  { id: 'earth_power', name: 'Earth Power', type: 'ground', category: 'special', power: 90, accuracy: 100, pp: 10, secondary: { chance: 10, target: 'opponent', statChanges: { spd: -1 } }, description: 'Makes the ground erupt under the target. May lower Sp. Def.' },
  { id: 'earthquake', name: 'Earthquake', type: 'ground', category: 'physical', power: 100, accuracy: 100, pp: 10, description: 'Sets off an earthquake that strikes with massive Ground power.' },
  { id: 'precipice_blades', name: 'Precipice Blades', type: 'ground', category: 'physical', power: 120, accuracy: 85, pp: 10, description: 'Turns the power of the land into blades of stone to strike the target.' },

  // === FLYING ===
  { id: 'peck', name: 'Peck', type: 'flying', category: 'physical', power: 40, accuracy: 100, pp: 35, description: 'Jabs the target with a sharply pointed beak or horn.' },
  { id: 'wing_attack', name: 'Wing Attack', type: 'flying', category: 'physical', power: 60, accuracy: 100, pp: 35, description: 'Strikes the target with large, imposing wings spread wide.' },
  { id: 'aerial_ace', name: 'Aerial Ace', type: 'flying', category: 'physical', power: 60, accuracy: 0, pp: 20, description: 'Confounds the target with speed, then slashes. Never misses.' },
  { id: 'air_slash', name: 'Air Slash', type: 'flying', category: 'special', power: 75, accuracy: 95, pp: 15, secondary: { chance: 30, volatile: 'flinch' }, description: 'Attacks with a blade of air that slices even the sky. 30% flinch.' },
  { id: 'drill_peck', name: 'Drill Peck', type: 'flying', category: 'physical', power: 80, accuracy: 100, pp: 20, description: 'A corkscrewing attack with the sharp beak acting as a drill.' },
  { id: 'hurricane', name: 'Hurricane', type: 'flying', category: 'special', power: 110, accuracy: 70, pp: 10, secondary: { chance: 30, volatile: 'confusion' }, description: 'Wraps the target in a fierce wind. 30% chance to confuse.' },
  { id: 'brave_bird', name: 'Brave Bird', type: 'flying', category: 'physical', power: 120, accuracy: 100, pp: 15, recoilRatio: 0.33, description: 'Tucks in its wings and charges from a low altitude. 1/3 recoil.' },
  { id: 'roost', name: 'Roost', type: 'flying', category: 'status', power: 0, accuracy: 0, pp: 10, healRatio: 0.5, description: 'Lands and rests its body, restoring 50% of its max HP.' },

  // === PSYCHIC ===
  { id: 'confusion', name: 'Confusion', type: 'psychic', category: 'special', power: 50, accuracy: 100, pp: 25, secondary: { chance: 10, volatile: 'confusion' }, description: 'Hits with a weak telekinetic force. 10% chance to confuse.' },
  { id: 'psybeam', name: 'Psybeam', type: 'psychic', category: 'special', power: 65, accuracy: 100, pp: 20, secondary: { chance: 10, volatile: 'confusion' }, description: 'Attacks with a peculiar ray. 10% chance to confuse.' },
  { id: 'zen_headbutt', name: 'Zen Headbutt', type: 'psychic', category: 'physical', power: 80, accuracy: 90, pp: 15, secondary: { chance: 20, volatile: 'flinch' }, description: 'Focuses willpower to its head and attacks. 20% flinch chance.' },
  { id: 'psychic', name: 'Psychic', type: 'psychic', category: 'special', power: 90, accuracy: 100, pp: 10, secondary: { chance: 10, target: 'opponent', statChanges: { spd: -1 } }, description: 'Hits with a strong telekinetic force. May lower Sp. Def.' },
  { id: 'psyshock', name: 'Psyshock', type: 'psychic', category: 'special', power: 80, accuracy: 100, pp: 10, description: 'Materializes an odd psychic wave to attack the target.' },
  { id: 'psystrike', name: 'Psystrike', type: 'psychic', category: 'special', power: 100, accuracy: 100, pp: 10, description: 'Unleashes a devastating materialized psychic wave.' },
  { id: 'calm_mind', name: 'Calm Mind', type: 'psychic', category: 'status', power: 0, accuracy: 0, pp: 20, statChanges: { target: 'self', stages: { spa: 1, spd: 1 } }, description: 'Quietly focuses its mind, raising Sp. Atk and Sp. Def by 1 stage.' },
  { id: 'agility', name: 'Agility', type: 'psychic', category: 'status', power: 0, accuracy: 0, pp: 30, statChanges: { target: 'self', stages: { spe: 2 } }, description: 'Relaxes and lightens its body to sharply raise Speed (+2).' },
  { id: 'hypnosis', name: 'Hypnosis', type: 'psychic', category: 'status', power: 0, accuracy: 60, pp: 20, statusEffect: 'SLP', description: 'Employs hypnotic suggestion to make the target fall into a deep sleep.' },

  // === BUG ===
  { id: 'bug_bite', name: 'Bug Bite', type: 'bug', category: 'physical', power: 60, accuracy: 100, pp: 20, description: 'Bites the target with sharp mandibles.' },
  { id: 'silver_wind', name: 'Silver Wind', type: 'bug', category: 'special', power: 60, accuracy: 100, pp: 5, secondary: { chance: 10, target: 'self', statChanges: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 } }, description: 'Powdery scales blown by wind. 10% chance to boost all stats.' },
  { id: 'x_scissor', name: 'X-Scissor', type: 'bug', category: 'physical', power: 80, accuracy: 100, pp: 15, description: 'Slashes at the target by crossing its scythes or claws like scissors.' },
  { id: 'bug_buzz', name: 'Bug Buzz', type: 'bug', category: 'special', power: 90, accuracy: 100, pp: 10, secondary: { chance: 10, target: 'opponent', statChanges: { spd: -1 } }, description: 'Generates a damaging sound wave by vibration. May lower Sp. Def.' },
  { id: 'leech_life', name: 'Leech Life', type: 'bug', category: 'physical', power: 80, accuracy: 100, pp: 10, drainRatio: 0.5, description: 'Drains the target\'s blood, restoring 50% of damage dealt.' },
  { id: 'megahorn', name: 'Megahorn', type: 'bug', category: 'physical', power: 120, accuracy: 85, pp: 10, description: 'Using its tough and impressive horn, rams into the target with no letup.' },
  { id: 'quiver_dance', name: 'Quiver Dance', type: 'bug', category: 'status', power: 0, accuracy: 0, pp: 20, statChanges: { target: 'self', stages: { spa: 1, spd: 1, spe: 1 } }, description: 'Performs a mystical dance that raises Sp. Atk, Sp. Def, and Speed by 1.' },

  // === ROCK ===
  { id: 'rock_throw', name: 'Rock Throw', type: 'rock', category: 'physical', power: 50, accuracy: 90, pp: 15, description: 'Picks up and throws a small rock at the target.' },
  { id: 'rock_tomb', name: 'Rock Tomb', type: 'rock', category: 'physical', power: 60, accuracy: 95, pp: 15, secondary: { chance: 100, target: 'opponent', statChanges: { spe: -1 } }, description: 'Hurls boulders to prevent movement, lowering Speed.' },
  { id: 'rock_slide', name: 'Rock Slide', type: 'rock', category: 'physical', power: 75, accuracy: 90, pp: 10, secondary: { chance: 30, volatile: 'flinch' }, description: 'Hurls large boulders at the target. 30% chance to flinch.' },
  { id: 'power_gem', name: 'Power Gem', type: 'rock', category: 'special', power: 80, accuracy: 100, pp: 20, description: 'Attacks with a ray of light that sparkles as if made of gemstones.' },
  { id: 'stone_edge', name: 'Stone Edge', type: 'rock', category: 'physical', power: 100, accuracy: 80, pp: 5, critRatio: 2, description: 'Stabs the target from below with sharpened stones. High crit ratio.' },
  { id: 'head_smash', name: 'Head Smash', type: 'rock', category: 'physical', power: 150, accuracy: 80, pp: 5, recoilRatio: 0.5, description: 'A life-threatening headbutt at full power. Takes 50% recoil.' },

  // === GHOST ===
  { id: 'lick', name: 'Lick', type: 'ghost', category: 'physical', power: 30, accuracy: 100, pp: 30, secondary: { chance: 30, status: 'PAR' }, description: 'Licks with a long tongue. 30% chance to paralyze.' },
  { id: 'shadow_sneak', name: 'Shadow Sneak', type: 'ghost', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, description: 'Extends its shadow to attack from behind. Always strikes first.' },
  { id: 'shadow_claw', name: 'Shadow Claw', type: 'ghost', category: 'physical', power: 70, accuracy: 100, pp: 15, critRatio: 2, description: 'Slashes with a sharp claw made from shadows. High crit ratio.' },
  { id: 'shadow_ball', name: 'Shadow Ball', type: 'ghost', category: 'special', power: 80, accuracy: 100, pp: 15, secondary: { chance: 20, target: 'opponent', statChanges: { spd: -1 } }, description: 'Hurls a shadowy blob at the target. 20% chance to lower Sp. Def.' },
  { id: 'confuse_ray', name: 'Confuse Ray', type: 'ghost', category: 'status', power: 0, accuracy: 100, pp: 10, volatileEffect: 'confusion', description: 'Exposes the target to a sinister ray that triggers confusion.' },

  // === DRAGON ===
  { id: 'dragon_breath', name: 'Dragon Breath', type: 'dragon', category: 'special', power: 60, accuracy: 100, pp: 20, secondary: { chance: 30, status: 'PAR' }, description: 'Exhales a mighty gust that inflicts damage. 30% paralysis chance.' },
  { id: 'dragon_claw', name: 'Dragon Claw', type: 'dragon', category: 'physical', power: 80, accuracy: 100, pp: 15, description: 'Slashes the target with huge, sharp claws.' },
  { id: 'dragon_pulse', name: 'Dragon Pulse', type: 'dragon', category: 'special', power: 85, accuracy: 100, pp: 10, description: 'Attacks with a shock wave generated by its gaping mouth.' },
  { id: 'outrage', name: 'Outrage', type: 'dragon', category: 'physical', power: 120, accuracy: 100, pp: 10, description: 'Rampages and attacks with overwhelming draconic fury.' },
  { id: 'draco_meteor', name: 'Draco Meteor', type: 'dragon', category: 'special', power: 130, accuracy: 90, pp: 5, secondary: { chance: 100, target: 'self', statChanges: { spa: -2 } }, description: 'Summons comets from the sky, then harshly lowers own Sp. Atk (-2).' },
  { id: 'dragon_dance', name: 'Dragon Dance', type: 'dragon', category: 'status', power: 0, accuracy: 0, pp: 20, statChanges: { target: 'self', stages: { atk: 1, spe: 1 } }, description: 'A vigorous, mystic dance that raises Attack and Speed by 1 stage.' },

  // === DARK ===
  { id: 'bite', name: 'Bite', type: 'dark', category: 'physical', power: 60, accuracy: 100, pp: 25, secondary: { chance: 30, volatile: 'flinch' }, description: 'Bites with viciously sharp fangs. 30% chance to flinch.' },
  { id: 'sucker_punch', name: 'Sucker Punch', type: 'dark', category: 'physical', power: 70, accuracy: 100, pp: 5, priority: 1, description: 'Strikes first with a sneaky ambush (+1 priority).' },
  { id: 'night_slash', name: 'Night Slash', type: 'dark', category: 'physical', power: 70, accuracy: 100, pp: 15, critRatio: 2, description: 'Slashes the target the instant an opportunity arises. High crit ratio.' },
  { id: 'crunch', name: 'Crunch', type: 'dark', category: 'physical', power: 80, accuracy: 100, pp: 15, secondary: { chance: 20, target: 'opponent', statChanges: { def: -1 } }, description: 'Crunches up the target with sharp fangs. May lower Defense.' },
  { id: 'dark_pulse', name: 'Dark Pulse', type: 'dark', category: 'special', power: 80, accuracy: 100, pp: 15, secondary: { chance: 20, volatile: 'flinch' }, description: 'Releases a horrible aura imbued with dark thoughts. 20% flinch.' },
  { id: 'nasty_plot', name: 'Nasty Plot', type: 'dark', category: 'status', power: 0, accuracy: 0, pp: 20, statChanges: { target: 'self', stages: { spa: 2 } }, description: 'Stimulates its brain by thinking bad thoughts. Sharply raises Sp. Atk (+2).' },

  // === STEEL ===
  { id: 'metal_claw', name: 'Metal Claw', type: 'steel', category: 'physical', power: 50, accuracy: 95, pp: 35, secondary: { chance: 10, target: 'self', statChanges: { atk: 1 } }, description: 'Rakes the target with steel claws. 10% chance to raise Attack.' },
  { id: 'bullet_punch', name: 'Bullet Punch', type: 'steel', category: 'physical', power: 40, accuracy: 100, pp: 30, priority: 1, description: 'Strikes with tough punches as fast as bullets (+1 priority).' },
  { id: 'iron_head', name: 'Iron Head', type: 'steel', category: 'physical', power: 80, accuracy: 100, pp: 15, secondary: { chance: 30, volatile: 'flinch' }, description: 'Slams the target with its steel-hard head. 30% chance to flinch.' },
  { id: 'flash_cannon', name: 'Flash Cannon', type: 'steel', category: 'special', power: 80, accuracy: 100, pp: 10, secondary: { chance: 10, target: 'opponent', statChanges: { spd: -1 } }, description: 'Gathers light energy and fires it all at once. May lower Sp. Def.' },
  { id: 'meteor_mash', name: 'Meteor Mash', type: 'steel', category: 'physical', power: 90, accuracy: 90, pp: 10, secondary: { chance: 20, target: 'self', statChanges: { atk: 1 } }, description: 'Hits with a hard punch fired like a meteor. 20% chance to raise Attack.' },
  { id: 'iron_tail', name: 'Iron Tail', type: 'steel', category: 'physical', power: 100, accuracy: 75, pp: 15, secondary: { chance: 30, target: 'opponent', statChanges: { def: -1 } }, description: 'Slams the target with its steel-hard tail. May lower Defense.' },
  { id: 'iron_defense', name: 'Iron Defense', type: 'steel', category: 'status', power: 0, accuracy: 0, pp: 15, statChanges: { target: 'self', stages: { def: 2 } }, description: 'Hardens the body\'s surface like iron, sharply raising Defense (+2).' },

  // === FAIRY ===
  { id: 'fairy_wind', name: 'Fairy Wind', type: 'fairy', category: 'special', power: 40, accuracy: 100, pp: 30, description: 'Stirs up a fairy wind and strikes the target with it.' },
  { id: 'draining_kiss', name: 'Draining Kiss', type: 'fairy', category: 'special', power: 50, accuracy: 100, pp: 10, drainRatio: 0.75, description: 'Steals the target\'s HP with a kiss, restoring 75% of damage dealt.' },
  { id: 'dazzling_gleam', name: 'Dazzling Gleam', type: 'fairy', category: 'special', power: 80, accuracy: 100, pp: 10, description: 'Damages the target by emitting a powerful flash of fairy light.' },
  { id: 'play_rough', name: 'Play Rough', type: 'fairy', category: 'physical', power: 90, accuracy: 90, pp: 10, secondary: { chance: 10, target: 'opponent', statChanges: { atk: -1 } }, description: 'Plays rough with the target and attacks. May lower Attack.' },
  { id: 'moonblast', name: 'Moonblast', type: 'fairy', category: 'special', power: 95, accuracy: 100, pp: 15, secondary: { chance: 30, target: 'opponent', statChanges: { spa: -1 } }, description: 'Borrows the power of the moon to attack. 30% chance to lower Sp. Atk.' },
  { id: 'charm', name: 'Charm', type: 'fairy', category: 'status', power: 0, accuracy: 100, pp: 20, statChanges: { target: 'opponent', stages: { atk: -2 } }, description: 'Gazes charmingly, harshly lowering the target\'s Attack (-2).' },
];

export const MOVES: Record<string, MoveDef> = Object.fromEntries(MOVE_ARRAY.map((m) => [m.id, m]));
export const MOVE_LIST = MOVE_ARRAY;

export function getMove(id: string): MoveDef {
  return MOVES[id] ?? MOVES['tackle'];
}
