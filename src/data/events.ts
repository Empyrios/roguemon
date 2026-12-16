import { BiomeId, RunState, TransformationType } from '../types/pokemon';

export type EventRarity = 'common' | 'rare' | 'mythic';

export type EventOutcomeKind =
  | 'heal_party'
  | 'give_gold'
  | 'spend_gold_for_item'
  | 'sacrifice_hp_for_enchant'
  | 'give_random_enchant'
  | 'give_item'
  | 'give_balls'
  | 'give_splicer'
  | 'unlock_transform'
  | 'trigger_custom_form'
  | 'boost_party_stats'
  | 'level_up_lead'
  | 'give_voucher'
  | 'gamble_gold'
  | 'ambush_battle'
  | 'legendary_battle'
  | 'divine_shrine_battle'
  | 'ancient_guardian_battle'
  | 'upgrade_move'
  | 'evolve_or_buff'
  | 'shiny_upgrade'
  | 'nothing';

export interface EventChoiceDef {
  id: string;
  label: string;
  subtext: string;
  requiresGold?: number;
  requiresHpPercent?: number; // e.g. 0.35 means lead must have >35% HP
  outcome: EventOutcomeKind;
  value?: number;
  itemId?: string;
  transformType?: TransformationType;
  resultText: string;
}

export interface RandomEventDef {
  id: string;
  title: string;
  icon: string;
  rarity: EventRarity;
  minWave?: number; // optional minimum wave gate (e.g. late-game Divine Shrine)
  biomes?: BiomeId[]; // optional biome affinity (undefined = any biome)
  description: string;
  choices: EventChoiceDef[];
}

export const RANDOM_EVENTS: RandomEventDef[] = [
  // === 1-10: ABANDONED LABS & FUSION EXPERIMENTS ===
  {
    id: 'abandoned_lab_splicer',
    title: 'Abandoned Silph Outpost',
    icon: '🧪',
    rarity: 'rare',
    description: 'You discover a dusty research terminal humming with emergency power. A sealed containment tube holds a glowing DNA Splicer.',
    choices: [
      { id: 'extract', label: 'Extract DNA Splicer', subtext: 'Gain +1 DNA Splicer, lead takes 15% recoil', requiresHpPercent: 0.25, outcome: 'give_splicer', value: 15, resultText: 'Static jolts your lead, but you secured a DNA Splicer for Pokémon Fusion!' },
      { id: 'salvage', label: 'Salvage Research Data', subtext: 'Gain +320G safely', outcome: 'give_gold', value: 320, resultText: 'You downloaded intact Silph blueprints worth 320G.' },
      { id: 'leave', label: 'Leave Quietly', subtext: 'Heal 20% party HP', outcome: 'heal_party', value: 20, resultText: 'You rest briefly in the quiet corridor and recover.' },
    ],
  },
  {
    id: 'fusion_chamber',
    title: 'Cinnabar Fusion Chamber',
    icon: '🧬',
    rarity: 'mythic',
    description: 'An ancient twin-pod splicer hums with violet energy. Its display reads: "HYBRID CALIBRATION READY."',
    choices: [
      { id: 'claim_splicer', label: 'Claim Dual Splicer', subtext: 'Gain +1 DNA Splicer & +1 Chaos Orb', outcome: 'give_splicer', value: 0, itemId: 'chaos_orb', resultText: 'You recovered a pristine DNA Splicer from the chamber!' },
      { id: 'absorb_energy', label: 'Channel Energy into Lead', subtext: 'Transform lead into a Custom Variant Form!', outcome: 'trigger_custom_form', resultText: 'Violet light washes over your lead Pokémon, awakening a rare Custom Variant Form!' },
    ],
  },
  {
    id: 'rogue_scientist',
    title: 'Eccentric Geneticist',
    icon: '🥼',
    rarity: 'common',
    description: 'A wild-haired scientist offers to test an experimental elixir on your lead Pokémon — "90% safe, 100% exciting!"',
    choices: [
      { id: 'drink', label: 'Accept Elixir', subtext: 'Gain a random Stackable Enchantment', outcome: 'give_random_enchant', resultText: 'Your Pokémon glows with newfound enchantment power!' },
      { id: 'buy_mint', label: 'Buy Nature Mint (250G)', subtext: 'Spend 250G for Adamant/Modest Mint', requiresGold: 250, outcome: 'spend_gold_for_item', value: 250, itemId: 'adamant_mint', resultText: 'You purchased a fresh Nature Mint from the scientist.' },
      { id: 'decline', label: 'Decline Politely', subtext: 'Gain +120G tip', outcome: 'give_gold', value: 120, resultText: 'He pays you 120G for your time anyway.' },
    ],
  },
  {
    id: 'cryo_pod',
    title: 'Frozen Cryo-Vault',
    icon: '❄️',
    rarity: 'rare',
    biomes: ['snowfield', 'cave', 'lake', 'space'],
    description: 'Inside a frosted glass vault sits an ancient Frostbite Rune encased in eternal ice.',
    choices: [
      { id: 'shatter', label: 'Shatter the Vault', subtext: 'Equip Frostbite Rune on lead', outcome: 'give_item', itemId: 'enchant_frostbite', resultText: 'Frost crystallizes around your lead — Frostbite Rune acquired!' },
      { id: 'melt', label: 'Thaw Supply Crates', subtext: 'Gain 3x Ultra Balls', outcome: 'give_balls', value: 3, itemId: 'ultra_ball', resultText: 'You recovered 3 crisp Ultra Balls from the cryo crates.' },
    ],
  },
  {
    id: 'mega_research_cache',
    title: 'Kalos Mega-Ring Cache',
    icon: '💍',
    rarity: 'mythic',
    description: 'A velvet case bearing the symbol of the Mega Evolution helix rests atop a marble pedestal.',
    choices: [
      { id: 'claim_mega', label: 'Claim Mega Bracelet', subtext: 'Unlock Mega Evolution for this run!', outcome: 'unlock_transform', transformType: 'mega', resultText: 'Your Mega Bracelet resonates with rainbow light! Mega Evolution is now unlocked in battle!' },
      { id: 'sell_shards', label: 'Harvest Key Shards', subtext: 'Gain +550G', outcome: 'give_gold', value: 550, resultText: 'The radiant Key Shards fetch a hefty 550G.' },
    ],
  },
  {
    id: 'dynamax_power_spot',
    title: 'Galar Power Spot',
    icon: '🌌',
    rarity: 'rare',
    description: 'A crimson pillar of Galar particles erupts from the ground, vibrating with Dynamax energy!',
    choices: [
      { id: 'attune_band', label: 'Attune Dynamax Band', subtext: 'Unlock Dynamax & Gigantamax for this run!', outcome: 'unlock_transform', transformType: 'dynamax', resultText: 'Crimson energy charges your Dynamax Band! You can now Dynamax / Gigantamax in battle!' },
      { id: 'harvest_wishing', label: 'Collect Wishing Pieces', subtext: 'Gain +1 Egg Voucher & +200G', outcome: 'give_voucher', value: 1, resultText: 'You pocketed a gleaming Egg Voucher from the Wishing Star!' },
    ],
  },
  {
    id: 'tera_crystal_cavern',
    title: 'Paldean Tera Crystal Den',
    icon: '💎',
    rarity: 'rare',
    description: 'Crystalline stalagmites refract dazzling light across a hidden chamber — a Tera Orb lies in the center.',
    choices: [
      { id: 'take_orb', label: 'Claim Tera Orb', subtext: 'Unlock Terastallisation for this run!', outcome: 'unlock_transform', transformType: 'tera', resultText: 'The Tera Orb binds to your team! Terastallisation is now unlocked in battle!' },
      { id: 'mine_prism', label: 'Mine Crit Prism', subtext: 'Equip Crit Prism Enchantment on lead', outcome: 'give_item', itemId: 'enchant_crit_prism', resultText: 'Your lead absorbs the crystalline Crit Prism!' },
    ],
  },
  {
    id: 'alolan_z_pedestal',
    title: 'Alolan Z-Crystal Pedestal',
    icon: '⚡',
    rarity: 'rare',
    description: 'A sun-carved stone altar displays a radiant Z-Power Ring pulsing with island guardian energy.',
    choices: [
      { id: 'claim_z', label: 'Equip Z-Power Ring', subtext: 'Unlock Z-Moves for this run!', outcome: 'unlock_transform', transformType: 'z_move', resultText: 'You slipped on the Z-Power Ring! Unleash devastating Z-Moves once per battle!' },
      { id: 'pray_sun', label: 'Offer Respects', subtext: 'Full Party Heal + +150G', outcome: 'heal_party', value: 100, resultText: 'Warm island light restores your entire party to full strength!' },
    ],
  },
  {
    id: 'primal_orb_altar',
    title: 'Hoenn Ancient Orb Sanctum',
    icon: '🌋',
    rarity: 'mythic',
    description: 'Twin pedestals glow with the Red and Blue Orbs of Hoenn legend, resonating with Primal Reversion & Ultra Burst.',
    choices: [
      { id: 'claim_primal', label: 'Awaken Primal / Ultra Power', subtext: 'Unlock Primal Reversion & Ultra Burst!', outcome: 'unlock_transform', transformType: 'primal', resultText: 'Ancient energy surges! Primal Reversion and Ultra Burst are unlocked for this run!' },
      { id: 'take_solar', label: 'Absorb Solar Ember', subtext: 'Equip Solar Ember Enchantment', outcome: 'give_item', itemId: 'enchant_solar_ember', resultText: 'Flames orbit your lead — Solar Ember equipped!' },
    ],
  },
  {
    id: 'broken_automaton',
    title: 'Derelict Silph Drone',
    icon: '🤖',
    rarity: 'common',
    description: 'A sparking Poké-delivery drone lies tangled in vines, its cargo hatch half-open.',
    choices: [
      { id: 'loot_balls', label: 'Recover Pokéball Pack', subtext: 'Gain 4x Quick Balls', outcome: 'give_balls', value: 4, itemId: 'quick_ball', resultText: 'You salvaged 4 Quick Balls from the cargo bay!' },
      { id: 'salvage_coil', label: 'Rip Out Storm Coil', subtext: 'Equip Storm Coil Enchantment', outcome: 'give_item', itemId: 'enchant_storm_coil', resultText: 'Crackling static wraps your lead — Storm Coil equipped!' },
    ],
  },

  // === 11-20: MYSTERIOUS EGGS, SHRINES & WANDERING LEGENDARIES ===
  {
    id: 'abandoned_nest',
    title: 'Warm Mysterious Nest',
    icon: '🥚',
    rarity: 'rare',
    description: 'Tucked beneath soft ferns is a glowing Egg Voucher token left behind by a travelling breeder.',
    choices: [
      { id: 'take_voucher', label: 'Claim Egg Voucher', subtext: 'Gain +2 Egg Vouchers for the Gacha!', outcome: 'give_voucher', value: 2, resultText: 'You found 2 Egg Vouchers! Use them in the Egg Gacha Machine!' },
      { id: 'rest_nest', label: 'Rest Beside the Nest', subtext: 'Restore 60% party HP', outcome: 'heal_party', value: 60, resultText: 'The tranquil clearing restores your team.' },
    ],
  },
  {
    id: 'wandering_legendary',
    title: 'Wandering Legendary Sighting',
    icon: '🌟',
    rarity: 'mythic',
    description: 'The air trembles! A mythical silhouette descends from the clouds, testing your resolve.',
    choices: [
      { id: 'challenge', label: 'Challenge the Legend!', subtext: 'Battle a rare catchable Legendary Pokémon!', outcome: 'legendary_battle', resultText: 'The Legendary Pokémon locks eyes with you — prepare for battle!' },
      { id: 'observe', label: 'Observe in Silence', subtext: 'Gain +1 Egg Voucher & +1 Level for lead', outcome: 'level_up_lead', resultText: 'Inspired by the legendary aura, your lead Pokémon grew stronger!' },
    ],
  },
  {
    id: 'ancient_shrine_power',
    title: 'Shrine of the Endless Climb',
    icon: '⛩️',
    rarity: 'rare',
    description: 'An incense-filled shrine offers immense power in exchange for vitality.',
    choices: [
      { id: 'blood_pact', label: 'Offer Vitality (30% HP)', subtext: 'Sacrifice 30% lead HP for a Rogue Enchantment!', requiresHpPercent: 0.35, outcome: 'sacrifice_hp_for_enchant', value: 30, resultText: 'The shrine accepts your offering and bestows a powerful Enchantment!' },
      { id: 'donate_gold', label: 'Donate 200G', subtext: 'Boost all party stats (+1 stage) for this biome', requiresGold: 200, outcome: 'boost_party_stats', value: 200, resultText: 'A warm blessing surges through your entire party!' },
      { id: 'bow', label: 'Bow Respectfully', subtext: 'Restore 35% party HP', outcome: 'heal_party', value: 35, resultText: 'A gentle breeze mends your team.' },
    ],
  },
  {
    id: 'prism_fountain',
    title: 'Fountain of Iridescence',
    icon: '🌈',
    rarity: 'mythic',
    description: 'Water shimmering with three hues of starlight bubbles from a crystal spring.',
    choices: [
      { id: 'bathe_lead', label: 'Bathe Lead Pokémon', subtext: 'Upgrade lead Shiny Tier (★ → ★★ → ★★★)!', outcome: 'shiny_upgrade', resultText: 'Starlight coats your Pokémon — its Shiny Tier ascended!' },
      { id: 'fill_flask', label: 'Collect Starlight', subtext: 'Full Party Heal + +250G', outcome: 'heal_party', value: 100, resultText: 'Your party feels completely rejuvenated!' },
    ],
  },
  {
    id: 'injured_pokemon',
    title: 'Injured Wild Pokémon',
    icon: '🩹',
    rarity: 'common',
    description: 'A battered wild Pokémon limps out of the brush, clutching a shiny trinket.',
    choices: [
      { id: 'tend_wounds', label: 'Spend 120G on Medicine', subtext: 'Receive a grateful Relic / Enchantment!', requiresGold: 120, outcome: 'spend_gold_for_item', value: 120, itemId: 'enchant_titan_heart', resultText: 'Healed and grateful, the Pokémon gifts you a Titan Heart enchantment!' },
      { id: 'share_food', label: 'Share Berries', subtext: 'Gain 2x Sitrus Berries', outcome: 'give_item', itemId: 'sitrus_berry', resultText: 'It happily shares its stash of Sitrus Berries with you.' },
    ],
  },
  {
    id: 'cursed_chest',
    title: 'Cursed Gimmighoul Chest',
    icon: '🧰',
    rarity: 'rare',
    description: 'An ornate ironbound chest overflows with gold coins... and radiates a sinister aura.',
    choices: [
      { id: 'plunder', label: 'Plunder Everything', subtext: 'Gain +600G & Executioner\'s Edge, but trigger Ambush!', outcome: 'give_gold', value: 600, itemId: 'enchant_executioner', resultText: 'You scooped up 600G and an Executioner\'s Edge!' },
      { id: 'careful_grab', label: 'Take a Few Coins', subtext: 'Gain +240G safely', outcome: 'give_gold', value: 240, resultText: 'You deftly pocket 240G without waking the guardian.' },
    ],
  },
  {
    id: 'hidden_evo_stone',
    title: 'Buried Evolution Relic',
    icon: '🪨',
    rarity: 'common',
    description: 'A faint glow peeks from beneath the roots — an ancient evolutionary catalyst!',
    choices: [
      { id: 'use_stone', label: 'Infuse Lead Pokémon', subtext: '+1 Level & check Evolution immediately!', outcome: 'evolve_or_buff', resultText: 'Evolutionary energy surges through your lead Pokémon!' },
      { id: 'dig_around', label: 'Dig Nearby', subtext: 'Gain 3x Dusk Balls', outcome: 'give_balls', value: 3, itemId: 'dusk_ball', resultText: 'You unearthed 3 Dusk Balls buried beside the stone.' },
    ],
  },
  {
    id: 'travelling_merchant',
    title: 'Black-Market Peddler',
    icon: '🧳',
    rarity: 'common',
    description: 'A cloaked merchant opens a trenchcoat lined with rare enchantments and luxury Pokéballs.',
    choices: [
      { id: 'buy_echo', label: 'Buy Arcane Echo (450G)', subtext: 'Spend 450G for Arcane Echo Enchant', requiresGold: 450, outcome: 'spend_gold_for_item', value: 450, itemId: 'enchant_arcane_echo', resultText: 'Arcane Echo is now pulsing on your lead Pokémon!' },
      { id: 'buy_luxury', label: 'Buy Luxury Balls (250G)', subtext: 'Spend 250G for 3x Luxury Balls', requiresGold: 250, outcome: 'give_balls', value: 3, itemId: 'luxury_ball', resultText: 'You picked up 3 gleaming Luxury Balls!' },
      { id: 'haggle', label: 'Just Browse', subtext: 'Gain +100G from trading tips', outcome: 'give_gold', value: 100, resultText: 'He swaps route tips worth 100G.' },
    ],
  },
  {
    id: 'wild_ambush',
    title: 'Sudden Ambush!',
    icon: '⚠️',
    rarity: 'common',
    description: 'Rustling shadows surround your party — a fierce wild guardian leaps out!',
    choices: [
      { id: 'stand_ground', label: 'Stand and Fight!', subtext: 'Battle an empowered wild foe for bonus Gold', outcome: 'ambush_battle', resultText: 'You brace your team for the ambush!' },
      { id: 'smoke_bomb', label: 'Toss Smoke & Retreat', subtext: 'Escape safely (lose 80G if held)', outcome: 'give_gold', value: -80, resultText: 'You slip away cleanly through the smoke.' },
    ],
  },
  {
    id: 'gamblers_den',
    title: 'Celadon High-Stakes Dice',
    icon: '🎲',
    rarity: 'common',
    description: 'A grinning Ace Trainer rattles golden dice: "Double or nothing on 200G, rookie?"',
    choices: [
      { id: 'roll', label: 'Wager 200G', subtext: '60% chance to win +450G, 40% lose 200G', requiresGold: 200, outcome: 'gamble_gold', value: 200, resultText: 'The dice clatter across the stone...' },
      { id: 'walk_away', label: 'Keep Your Gold', subtext: 'Restore 25% party HP', outcome: 'heal_party', value: 25, resultText: 'Smart play — you take a quick breather instead.' },
    ],
  },

  // === 21-35: BIOME & STRATEGIC ENCOUNTERS ===
  {
    id: 'mysterious_tutor',
    title: 'Hermit Move Master',
    icon: '🥋',
    rarity: 'rare',
    description: 'An aged martial artist meditates beside a waterfall, offering secret techniques.',
    choices: [
      { id: 'learn_cc', label: 'Learn Close Combat (250G)', subtext: 'Teach Close Combat to lead', requiresGold: 250, outcome: 'spend_gold_for_item', value: 250, itemId: 'tm_close_combat', resultText: 'The Master imparts the secret of Close Combat!' },
      { id: 'learn_ib', label: 'Learn Ice Beam (250G)', subtext: 'Teach Ice Beam to lead', requiresGold: 250, outcome: 'spend_gold_for_item', value: 250, itemId: 'tm_ice_beam', resultText: 'The Master imparts the precision of Ice Beam!' },
      { id: 'meditate', label: 'Meditate Together', subtext: 'Full Party Heal', outcome: 'heal_party', value: 100, resultText: 'Inner calm restores your whole team to peak condition.' },
    ],
  },
  {
    id: 'ancient_forge',
    title: 'Volcanic Relic Forge',
    icon: '⚒️',
    rarity: 'rare',
    description: 'Molten runes dance on an obsidian anvil capable of tempering held gear.',
    choices: [
      { id: 'forge_aegis', label: 'Forge Aegis Barrier', subtext: 'Equip Aegis Barrier Enchant (-10% dmg taken)', outcome: 'give_item', itemId: 'enchant_aegis', resultText: 'A shimmering cyan barrier locks onto your lead!' },
      { id: 'forge_thorns', label: 'Forge Thorns Mantle', subtext: 'Equip Thorns Mantle Enchant (reflect dmg)', outcome: 'give_item', itemId: 'enchant_thorns', resultText: 'Barbed emerald thorns sprout around your lead!' },
    ],
  },
  {
    id: 'vampire_crypt',
    title: 'Crimson Siphon Crypt',
    icon: '🦇',
    rarity: 'rare',
    description: 'A velvet chalice brims with life-draining energy inside a moonlit alcove.',
    choices: [
      { id: 'drink_chalice', label: 'Drink (Lose 25% HP)', subtext: 'Gain Blood Siphon Enchantment!', requiresHpPercent: 0.3, outcome: 'sacrifice_hp_for_enchant', value: 25, itemId: 'enchant_siphon_fang', resultText: 'Crimson mist binds to your lead — Blood Siphon acquired!' },
      { id: 'smash_chalice', label: 'Smash the Chalice', subtext: 'Gain +260G', outcome: 'give_gold', value: 260, resultText: 'Jewels scatter from the broken goblet (+260G).' },
    ],
  },
  {
    id: 'golden_idol',
    title: 'Idol of Midas',
    icon: '👑',
    rarity: 'rare',
    description: 'A solid-gold Meowth statue gleams in a hidden vault.',
    choices: [
      { id: 'bless_midas', label: 'Claim Midas Touch', subtext: 'Equip Midas Touch Enchant (+35% Gold)', outcome: 'give_item', itemId: 'enchant_midas_touch', resultText: 'Golden sparkles swirl around your lead Pokémon!' },
      { id: 'pry_gems', label: 'Pry Out Coins', subtext: 'Gain +420G instantly', outcome: 'give_gold', value: 420, resultText: 'You pocketed 420G in gleaming Pay Day coins!' },
    ],
  },
  {
    id: 'spirit_lantern',
    title: 'Soul Harvest Lantern',
    icon: '👻',
    rarity: 'rare',
    description: 'A teal spectral flame flickers gently without heat, humming with ancient spirit energy.',
    choices: [
      { id: 'bind_lantern', label: 'Bind Soul Harvest', subtext: 'Equip Soul Harvest Enchant (heal & buff on KO)', outcome: 'give_item', itemId: 'enchant_soul_harvest', resultText: 'Spectral wisps orbit your lead — Soul Harvest equipped!' },
      { id: 'release_spirits', label: 'Release the Spirits', subtext: 'Gain +1 Egg Voucher', outcome: 'give_voucher', value: 1, resultText: 'Grateful spirits leave behind an Egg Voucher!' },
    ],
  },
  {
    id: 'berserker_totem',
    title: 'Totem of Fury',
    icon: '🩸',
    rarity: 'rare',
    description: 'A jagged stone totem throbs with primal battle rage.',
    choices: [
      { id: 'embrace_rage', label: 'Embrace the Fury', subtext: 'Equip Berserker Crest Enchantment', outcome: 'give_item', itemId: 'enchant_berserker', resultText: 'Your lead roars as Berserker Crest ignites!' },
      { id: 'channel_calm', label: 'Channel Discipline', subtext: 'Full Party Heal', outcome: 'heal_party', value: 100, resultText: 'Your team finds calm focus and heals completely.' },
    ],
  },
  {
    id: 'wind_shrine',
    title: 'Chrono Wind Spire',
    icon: '💨',
    rarity: 'common',
    description: 'A crystalline weathervane spins effortlessly in a swirl of azure wind.',
    choices: [
      { id: 'take_feather', label: 'Pluck Chrono Feather', subtext: 'Equip Chrono Feather (+15% Spe & Evasion)', outcome: 'give_item', itemId: 'enchant_chrono', resultText: 'Your lead feels lighter than air — Chrono Feather equipped!' },
      { id: 'catch_draft', label: 'Ride the Tailwind', subtext: 'Boost party Speed +2 for biome', outcome: 'boost_party_stats', value: 0, resultText: 'A roaring tailwind surges behind your team!' },
    ],
  },
  {
    id: 'toxic_cauldron',
    title: 'Alchemist\'s Venom Cauldron',
    icon: '☠️',
    rarity: 'common',
    description: 'Bubbling emerald brew steams inside an iron kettle abandoned by Team Rocket.',
    choices: [
      { id: 'dip_claws', label: 'Coat Lead in Venom', subtext: 'Equip Venom Sigil Enchantment', outcome: 'give_item', itemId: 'enchant_venom_core', resultText: 'Venom Sigil empowers your lead\'s strikes!' },
      { id: 'loot_antidotes', label: 'Take Healing Kit', subtext: 'Restore 50% Party HP & Cure Status', outcome: 'heal_party', value: 50, resultText: 'You cleaned up the kit and healed your party.' },
    ],
  },
  {
    id: 'chaos_rift',
    title: 'Distortion World Rift',
    icon: '🌀',
    rarity: 'mythic',
    description: 'Reality fractures into floating geometric shards, revealing a swirling Chaos Sigil.',
    choices: [
      { id: 'grasp_sigil', label: 'Grasp Chaos Sigil', subtext: 'Equip Master-tier Chaos Sigil Enchant!', outcome: 'give_item', itemId: 'enchant_chaos_sigil', resultText: 'Prismatic chaos energy surges through your lead!' },
      { id: 'step_closer', label: 'Absorb Rift Mutation', subtext: 'Transform lead into a Custom Variant Form!', outcome: 'trigger_custom_form', resultText: 'The rift reshapes your lead into a rare Custom Variant Form!' },
    ],
  },
  {
    id: 'berry_orchard',
    title: 'Hidden Berry Orchard',
    icon: '🍊',
    rarity: 'common',
    description: 'Sun-ripened Sitrus and Lum Berries hang heavy on wild branches.',
    choices: [
      { id: 'pick_sitrus', label: 'Harvest Sitrus Berries', subtext: 'Equip Sitrus Berry on lead & heal 30%', outcome: 'give_item', itemId: 'sitrus_berry', resultText: 'You gathered crisp Sitrus Berries!' },
      { id: 'pick_lum', label: 'Harvest Lum Berries', subtext: 'Equip Lum Berry on lead', outcome: 'give_item', itemId: 'lum_berry', resultText: 'You gathered status-curing Lum Berries!' },
    ],
  },
  {
    id: 'pokeball_artisan',
    title: 'Kurt\'s Apricorn Workshop',
    icon: '🔨',
    rarity: 'common',
    description: 'Master Pokéball craftsman Kurt offers you a fresh batch of specialty balls.',
    choices: [
      { id: 'net_pack', label: 'Take Net Balls', subtext: 'Gain 4x Net Balls', outcome: 'give_balls', value: 4, itemId: 'net_ball', resultText: 'Kurt hands you 4 hand-crafted Net Balls!' },
      { id: 'timer_pack', label: 'Take Timer Balls', subtext: 'Gain 4x Timer Balls', outcome: 'give_balls', value: 4, itemId: 'timer_ball', resultText: 'Kurt hands you 4 precision Timer Balls!' },
      { id: 'premier_pack', label: 'Take Premier Balls', subtext: 'Gain 5x Premier Balls', outcome: 'give_balls', value: 5, itemId: 'premier_ball', resultText: 'Kurt hands you 5 sleek Premier Balls!' },
    ],
  },
  {
    id: 'hot_springs',
    title: 'Lavaridge Hot Springs',
    icon: '♨️',
    rarity: 'common',
    description: 'Soothing mineral steam rises from a hidden volcanic pool.',
    choices: [
      { id: 'soak', label: 'Soak & Recover', subtext: 'Full Party HP/PP/Status Heal!', outcome: 'heal_party', value: 100, resultText: 'Your entire party emerges refreshed at 100% HP and PP!' },
      { id: 'search_shore', label: 'Search Warm Rocks', subtext: 'Gain +180G & +1 Level for lead', outcome: 'level_up_lead', resultText: 'Mineral energy invigorates your lead Pokémon!' },
    ],
  },
  {
    id: 'fallen_meteor',
    title: 'Smoking Starfall Crater',
    icon: '☄️',
    rarity: 'rare',
    description: 'A freshly fallen meteorite glows with cosmic Draco & Astral energy.',
    choices: [
      { id: 'extract_draco', label: 'Extract Draco Core', subtext: 'Add Dragon typing to lead Pokémon!', outcome: 'give_item', itemId: 'draco_core', resultText: 'Your lead absorbed the Draco Core!' },
      { id: 'sell_ore', label: 'Collect Star Pieces', subtext: 'Gain +480G', outcome: 'give_gold', value: 480, resultText: 'The shimmering Star Pieces are worth 480G!' },
    ],
  },
  {
    id: 'ancient_library',
    title: 'Canalave Lore Archive',
    icon: '📚',
    rarity: 'common',
    description: 'Leather-bound scrolls detail ancient battle tactics and forgotten TMs.',
    choices: [
      { id: 'study_exp', label: 'Study Battle Tactics', subtext: 'Equip Lucky Egg on lead', outcome: 'give_item', itemId: 'lucky_egg', resultText: 'Your lead gains a Lucky Egg for accelerated growth!' },
      { id: 'copy_tm', label: 'Transcribe Shadow Ball TM', subtext: 'Teach Shadow Ball to lead', outcome: 'give_item', itemId: 'tm_shadow_ball', resultText: 'You transcribed the arcane Shadow Ball technique!' },
    ],
  },
  {
    id: 'sunken_shipwreck',
    title: 'S.S. Anne Wreckage',
    icon: '⚓',
    rarity: 'rare',
    description: 'Salt-crusted cargo chests rest half-buried in the tide.',
    choices: [
      { id: 'open_captain', label: 'Open Captain\'s Safe', subtext: 'Gain +450G', outcome: 'give_gold', value: 450, resultText: 'You cracked the safe and found 450G!' },
      { id: 'grab_leftovers', label: 'Take Galley Leftovers', subtext: 'Equip Leftovers on lead', outcome: 'give_item', itemId: 'leftovers', resultText: 'Leftovers equipped — steady HP regen every turn!' },
    ],
  },

  // === 36-54: EXTRA RICH VARIETY EVENTS (54 TOTAL!) ===
  {
    id: 'dojo_sparring',
    title: 'Blackbelt Sparring Ring',
    icon: '🥊',
    rarity: 'common',
    description: 'A seasoned Blackbelt challenges your lead to a friendly stamina drill.',
    choices: [
      { id: 'spar', label: 'Complete the Drill', subtext: '+1 Level for lead Pokémon', outcome: 'level_up_lead', resultText: 'Intense sparring sharpened your lead Pokémon (+1 Level)!' },
      { id: 'claim_belt', label: 'Accept Black Belt', subtext: 'Equip Black Belt on lead', outcome: 'give_item', itemId: 'black_belt', resultText: 'Your lead tied on a Fighting-boosting Black Belt!' },
    ],
  },
  {
    id: 'neon_arcade',
    title: 'Mauville Game Corner',
    icon: '🕹️',
    rarity: 'common',
    description: 'A retro slot machine flashes "JACKPOT READY — 150G PER SPIN!"',
    choices: [
      { id: 'spin', label: 'Spin the Reels (150G)', subtext: 'Chance for big Gold payout!', requiresGold: 150, outcome: 'gamble_gold', value: 150, resultText: 'The neon reels spin rapidly...' },
      { id: 'cash_tokens', label: 'Find Stray Coins', subtext: 'Gain +130G safely', outcome: 'give_gold', value: 130, resultText: 'You scooped 130G from the coin return tray.' },
    ],
  },
  {
    id: 'mysterious_mask',
    title: 'Kitakami Festival Mask',
    icon: '🎭',
    rarity: 'rare',
    description: 'A carved teal mask hums with mischievous Ogerpon-like energy.',
    choices: [
      { id: 'wear_mask', label: 'Awaken Custom Form', subtext: 'Transform lead into a Custom Variant Form!', outcome: 'trigger_custom_form', resultText: 'The mask dissolves into aura, awakening a Custom Variant Form!' },
      { id: 'keep_charm', label: 'Take Festival Charm', subtext: 'Equip Shiny Charm on lead!', outcome: 'give_item', itemId: 'shiny_charm', resultText: 'Your Shiny & Custom Form encounter odds just skyrocketed!' },
    ],
  },
  {
    id: 'ghostly_piano',
    title: 'Old Chateau Piano',
    icon: '🎹',
    rarity: 'rare',
    description: 'A dusty grand piano plays a haunting melody by itself.',
    choices: [
      { id: 'listen', label: 'Listen to the Melody', subtext: 'Equip Umbra Core (Dark typing) on lead', outcome: 'give_item', itemId: 'umbra_core', resultText: 'Shadowy resonance infuses your lead with Dark typing!' },
      { id: 'search_bench', label: 'Check Piano Bench', subtext: 'Gain 3x Dusk Balls', outcome: 'give_balls', value: 3, itemId: 'dusk_ball', resultText: 'You found 3 Dusk Balls tucked inside the bench.' },
    ],
  },
  {
    id: 'magnet_monolith',
    title: 'Mt. Coronet Magnetic Pillar',
    icon: '🧲',
    rarity: 'common',
    description: 'Iron filings float in mid-air around a humming magnetic spire.',
    choices: [
      { id: 'take_volt', label: 'Absorb Volt Core', subtext: 'Infuse lead with Electric typing', outcome: 'give_item', itemId: 'volt_core', resultText: 'Electric currents dance across your lead Pokémon!' },
      { id: 'take_ferrum', label: 'Absorb Ferrum Core', subtext: 'Infuse lead with Steel typing', outcome: 'give_item', itemId: 'ferrum_core', resultText: 'Metallic armor sheen coats your lead Pokémon!' },
    ],
  },
  {
    id: 'fairy_ring',
    title: 'Moonlit Mushroom Ring',
    icon: '🍄',
    rarity: 'common',
    description: 'A circle of glowing toadstools shimmers with playful fairy magic.',
    choices: [
      { id: 'step_inside', label: 'Step into the Ring', subtext: 'Infuse lead with Aether (Fairy) Core', outcome: 'give_item', itemId: 'aether_core', resultText: 'Sparkling Fairy dust transforms your lead\'s typing!' },
      { id: 'nap_ring', label: 'Nap by the Ring', subtext: 'Restore 70% Party HP', outcome: 'heal_party', value: 70, resultText: 'Sweet dreams heal your party.' },
    ],
  },
  {
    id: 'fossil_excavation',
    title: 'Underground Fossil Vein',
    icon: '🦴',
    rarity: 'common',
    description: 'Glinting amber and ancient shells protrude from the cavern wall.',
    choices: [
      { id: 'excavate_gold', label: 'Mine Rare Fossils', subtext: 'Gain +340G', outcome: 'give_gold', value: 340, resultText: 'You carefully extracted fossils worth 340G!' },
      { id: 'extract_eviolite', label: 'Extract Eviolite Shard', subtext: 'Equip Eviolite Shard on lead', outcome: 'give_item', itemId: 'eviolite_shard', resultText: 'Eviolite Shard equipped — massive defense for unevolved Pokémon!' },
    ],
  },
  {
    id: 'ranger_supply',
    title: 'Pokémon Ranger Drop Pod',
    icon: '🎒',
    rarity: 'common',
    description: 'A parachute supply crate stamped with the Ranger Union crest rests on a rock.',
    choices: [
      { id: 'take_meds', label: 'Use Field Medkit', subtext: 'Full Party Heal + PP Restore', outcome: 'heal_party', value: 100, resultText: 'The Ranger Medkit restored your entire party!' },
      { id: 'take_balls', label: 'Claim Capture Kit', subtext: 'Gain 4x Great Balls', outcome: 'give_balls', value: 4, itemId: 'great_ball', resultText: 'You stocked up on 4 Great Balls!' },
    ],
  },
  {
    id: 'mirage_oasis',
    title: 'Desert Mirage Oasis',
    icon: '🏝️',
    rarity: 'rare',
    description: 'Palm trees shimmer over cool azure water in the middle of scorching dunes.',
    choices: [
      { id: 'drink_oasis', label: 'Drink Oasis Water', subtext: 'Full Party Heal & +150G', outcome: 'heal_party', value: 100, resultText: 'Cool oasis water restores every Pokémon to 100%!' },
      { id: 'take_hydro', label: 'Absorb Hydro Core', subtext: 'Infuse lead with Water typing', outcome: 'give_item', itemId: 'hydro_core', resultText: 'Hydro Core surges through your lead Pokémon!' },
    ],
  },
  {
    id: 'master_ball_vault',
    title: 'Silph Executive Vault',
    icon: '🟣',
    rarity: 'mythic',
    description: 'A biometric safe cracked open by a seismic tremor reveals a single prototype purple capsule!',
    choices: [
      { id: 'claim_master', label: 'Claim Prototype Master Ball!', subtext: 'Gain +1 Master Ball (100% Catch!)', outcome: 'give_balls', value: 1, itemId: 'master_ball', resultText: 'UNBELIEVABLE! You secured a Master Ball!' },
      { id: 'take_gold_bars', label: 'Take Executive Bonds', subtext: 'Gain +900G', outcome: 'give_gold', value: 900, resultText: 'You cashed in 900G of Silph treasury bonds!' },
    ],
  },
  {
    id: 'multi_lens_atelier',
    title: 'Optician\'s Prism Atelier',
    icon: '🔭',
    rarity: 'mythic',
    description: 'Precision lenses refract a single sunbeam into twin beams of light.',
    choices: [
      { id: 'take_lens', label: 'Equip Multi-Lens', subtext: 'Attacks hit an extra time (Boss shield breaker!)', outcome: 'give_item', itemId: 'multi_lens', resultText: 'Multi-Lens equipped on your lead Pokémon!' },
      { id: 'take_scope', label: 'Equip Scope Lens', subtext: 'Boost Critical Hit stage (+1)', outcome: 'give_item', itemId: 'scope_lens', resultText: 'Scope Lens equipped on your lead Pokémon!' },
    ],
  },
  {
    id: 'ability_awakener',
    title: 'Hidden Potential Altar',
    icon: '🌟',
    rarity: 'rare',
    description: 'A resonant tuning fork vibrates in harmony with dormant Pokémon Passives.',
    choices: [
      { id: 'awaken_passive', label: 'Awaken Hidden Passive', subtext: 'Unlock lead\'s Passive Ability for this run!', outcome: 'give_item', itemId: 'hidden_patch', resultText: 'Your lead Pokémon\'s Passive Ability awakened!' },
      { id: 'reroll_chaos', label: 'Roll Mythic Ability', subtext: 'Use Chaos Orb on lead Pokémon', outcome: 'give_item', itemId: 'chaos_orb', resultText: 'Chaos energy rewrote your lead\'s Ability!' },
    ],
  },
  {
    id: 'exp_share_tower',
    title: 'Trainer School Broadcast',
    icon: '📘',
    rarity: 'common',
    description: 'A Professor\'s assistant hands out upgraded Exp. Share modules to passing challengers.',
    choices: [
      { id: 'take_exp', label: 'Install Exp. Share', subtext: 'Party-wide +20% inactive EXP share', outcome: 'give_item', itemId: 'exp_share', resultText: 'Exp. Share installed — your whole team grows faster!' },
      { id: 'take_candy', label: 'Take Rare Candy', subtext: '+1 Level for lead Pokémon', outcome: 'level_up_lead', resultText: 'Your lead eagerly ate the Rare Candy!' },
    ],
  },
  {
    id: 'gacha_arcade',
    title: 'Golden Capsule Dispenser',
    icon: '🎟️',
    rarity: 'rare',
    description: 'A gleaming Egg Gacha kiosk offers bonus vouchers for bold trainers.',
    choices: [
      { id: 'buy_vouchers', label: 'Exchange 300G for 2 Vouchers', subtext: 'Spend 300G → +2 Egg Vouchers', requiresGold: 300, outcome: 'give_voucher', value: 2, resultText: 'You pocketed 2 Egg Vouchers!' },
      { id: 'free_sample', label: 'Claim Free Ticket', subtext: 'Gain +1 Egg Voucher', outcome: 'give_voucher', value: 1, resultText: 'You claimed 1 free Egg Voucher!' },
    ],
  },
  {
    id: 'pyro_vent',
    title: 'Magma Chamber Vent',
    icon: '🔥',
    rarity: 'common',
    description: 'Superheated air shimmers around a glowing Pyro Core.',
    choices: [
      { id: 'absorb_pyro', label: 'Absorb Pyro Core', subtext: 'Infuse lead with Fire typing', outcome: 'give_item', itemId: 'pyro_core', resultText: 'Fiery energy infused your lead with Fire typing!' },
      { id: 'take_charcoal', label: 'Collect Charcoal', subtext: 'Equip Charcoal (+20% Fire power)', outcome: 'give_item', itemId: 'charcoal', resultText: 'Your lead equipped glowing Charcoal!' },
    ],
  },
  {
    id: 'veteran_camp',
    title: 'Ace Trainer Campfire',
    icon: '⛺',
    rarity: 'common',
    description: 'Friendly Ace Trainers invite you to share stew and trade battle stories.',
    choices: [
      { id: 'eat_stew', label: 'Share Campfire Stew', subtext: 'Heal 65% HP & Cure Status', outcome: 'heal_party', value: 65, resultText: 'Hearty stew restores your team\'s vigor!' },
      { id: 'spar_camp', label: 'Quick Warmup', subtext: 'Boost party Atk/SpA +1 for biome', outcome: 'boost_party_stats', value: 0, resultText: 'Your team feels pumped for the upcoming waves!' },
    ],
  },
  {
    id: 'crystal_prism_mirror',
    title: 'Hall of Reflections',
    icon: '🪞',
    rarity: 'rare',
    description: 'An antique silver mirror reflects an alternate, sparkling version of your lead Pokémon.',
    choices: [
      { id: 'touch_mirror', label: 'Touch the Glass', subtext: 'Ascend lead Shiny Tier (★/★★/★★★)!', outcome: 'shiny_upgrade', resultText: 'Dazzling light refracts — your lead\'s Shiny Tier upgraded!' },
      { id: 'take_gold_frame', label: 'Salvage Silver Frame', subtext: 'Gain +280G', outcome: 'give_gold', value: 280, resultText: 'You traded the antique silver for 280G.' },
    ],
  },
  {
    id: 'earthquake_fissure',
    title: 'Tectonic TM Cache',
    icon: '🌍',
    rarity: 'rare',
    description: 'A newly opened fissure exposes a waterproof capsule containing top-tier TMs.',
    choices: [
      { id: 'tm_eq', label: 'Claim TM: Earthquake', subtext: 'Teach Earthquake (100 PWR Ground) to lead', outcome: 'give_item', itemId: 'tm_earthquake', resultText: 'Your lead studied the seismic power of Earthquake!' },
      { id: 'tm_tb', label: 'Claim TM: Thunderbolt', subtext: 'Teach Thunderbolt (90 PWR Electric) to lead', outcome: 'give_item', itemId: 'tm_thunderbolt', resultText: 'Your lead studied the crackling power of Thunderbolt!' },
    ],
  },
  {
    id: 'lunar_altar',
    title: 'Crescent Moonblast Altar',
    icon: '🌙',
    rarity: 'rare',
    description: 'Silvery moonlight pools inside a carved marble basin.',
    choices: [
      { id: 'tm_moon', label: 'Claim TM: Moonblast', subtext: 'Teach Moonblast (95 PWR Fairy) to lead', outcome: 'give_item', itemId: 'tm_moonblast', resultText: 'Moonlight teaches your lead Moonblast!' },
      { id: 'drink_moon', label: 'Drink Moonwater', subtext: 'Equip Arcane Elixir (+18% SpA, +10% SpD)', outcome: 'give_item', itemId: 'arcane_elixir', resultText: 'Your lead\'s Special stats permanently surged!' },
    ],
  },
  // === EXCEPTIONAL ENCOUNTERS, DIVINE SHRINE (HYP-164, HYP-212) & MOVE FORGE (HYP-208) ===
  {
    id: 'divine_shrine_arceus',
    title: 'Divine Shrine of the Original One',
    icon: '✨',
    rarity: 'mythic',
    minWave: 30,
    description: 'Golden pillars rise out of starlit mist around an ancient celestial flute. The Creator Pokémon Arceus (#493) descends to judge your party. HIGH RISK: Boss Shields & Ancient Forgotten Ability — but capture is possible!',
    choices: [
      {
        id: 'challenge_arceus',
        label: 'Sound the Azure Flute (Challenge Arceus)',
        subtext: 'Boss battle vs Ancient Arceus (#493) — Catchable + Inherited Trait unlock',
        outcome: 'divine_shrine_battle',
        resultText: 'A blinding chord rings through eternity — Arceus appears!',
      },
      {
        id: 'bow_leave',
        label: 'Bow Respectfully & Leave',
        subtext: 'Safe decline: Gain +150G blessing & restore 35% party HP',
        outcome: 'give_gold',
        value: 150,
        resultText: 'Warm golden light blesses your party as you depart safely (+150G).',
      },
    ],
  },
  {
    id: 'ancient_guardian_shrine',
    title: 'Primordial Guardian Monolith',
    icon: '🗿',
    rarity: 'rare',
    minWave: 15,
    description: 'Weathered monoliths hum with forgotten power. An Ancient-form guardian bearing a Forgotten Ability awakens nearby.',
    choices: [
      {
        id: 'challenge_ancient',
        label: 'Challenge Ancient Guardian',
        subtext: 'Battle a catchable Ancient Form foe with Forgotten Ability',
        outcome: 'ancient_guardian_battle',
        resultText: 'The monolith cracks open — an Ancient Guardian steps forth!',
      },
      {
        id: 'study_runes',
        label: 'Study the Runes & Retreat',
        subtext: 'Safe decline: Restore 30% party HP',
        outcome: 'heal_party',
        value: 30,
        resultText: 'You copy the ancient glyphs and rest briefly without waking the guardian.',
      },
    ],
  },
  {
    id: 'arcane_move_forge',
    title: 'Arcane Move Forge',
    icon: '🔮',
    rarity: 'rare',
    description: 'A crystalline conduit channels raw technique energy, allowing you to permanently customise one of your lead Pokémon\'s moves.',
    choices: [
      {
        id: 'upg_multi',
        label: 'Echo Strike (+1 Bonus Hit)',
        subtext: 'Upgrade lead\'s primary damaging move to strike a 2nd time at 35% power',
        outcome: 'upgrade_move',
        itemId: 'multi_strike',
        resultText: 'Your lead\'s move now resonates with an Echo Strike!',
      },
      {
        id: 'upg_siphon',
        label: 'Vital Siphon (20% Drain)',
        subtext: 'Upgrade lead\'s primary damaging move to heal 20% of damage dealt',
        outcome: 'upgrade_move',
        itemId: 'siphon_heal',
        resultText: 'Your lead\'s move now drains vitality on hit!',
      },
      {
        id: 'upg_arc',
        label: 'Arc Cleave (Shield & Splash)',
        subtext: 'Upgrade lead\'s primary damaging move to pierce shields & splash 35% to next foe',
        outcome: 'upgrade_move',
        itemId: 'spread_arc',
        resultText: 'Your lead\'s move now cleaves with Arc energy!',
      },
      {
        id: 'upg_pp',
        label: 'PP Mastery (+4 Max PP)',
        subtext: 'Boost lead\'s first move Max PP by +4 and refill PP',
        outcome: 'upgrade_move',
        itemId: 'pp_boost',
        resultText: 'Your lead\'s move capacity expanded!',
      },
    ],
  },
];

export const EVENT_MAP: Record<string, RandomEventDef> = Object.fromEntries(
  RANDOM_EVENTS.map((e) => [e.id, e])
);

export function getEvent(id: string): RandomEventDef {
  return EVENT_MAP[id] ?? RANDOM_EVENTS[0];
}
