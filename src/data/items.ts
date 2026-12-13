import { ItemDef, LootRarity } from '../types/pokemon';

export const RARITY_META: Record<
  LootRarity,
  { label: string; border: string; bg: string; badge: string; glow: string; weight: number }
> = {
  poke: {
    label: 'POKÉ',
    border: 'border-slate-400',
    bg: 'from-slate-800 to-slate-900',
    badge: 'bg-slate-600 text-white',
    glow: 'shadow-slate-500/20',
    weight: 50,
  },
  great: {
    label: 'GREAT',
    border: 'border-sky-400',
    bg: 'from-sky-950 to-slate-900',
    badge: 'bg-sky-500 text-slate-950',
    glow: 'shadow-sky-500/30',
    weight: 28,
  },
  ultra: {
    label: 'ULTRA',
    border: 'border-amber-400',
    bg: 'from-amber-950/90 to-slate-900',
    badge: 'bg-amber-400 text-slate-950',
    glow: 'shadow-amber-400/35',
    weight: 14,
  },
  rogue: {
    label: 'ROGUE',
    border: 'border-rose-500',
    bg: 'from-rose-950/90 to-slate-900',
    badge: 'bg-rose-500 text-white',
    glow: 'shadow-rose-500/40',
    weight: 6,
  },
  master: {
    label: 'MASTER',
    border: 'border-fuchsia-400',
    bg: 'from-fuchsia-950/90 to-slate-900',
    badge: 'bg-fuchsia-400 text-slate-950',
    glow: 'shadow-fuchsia-400/50',
    weight: 2,
  },
};

const ITEM_ARRAY: ItemDef[] = [
  // === SHOP HEALING & UTILITY ===
  { id: 'potion', name: 'Potion', category: 'healing', rarity: 'poke', shopPrice: 120, healAmount: 25, icon: '🧪', color: '#a855f7', description: 'Restores 25 HP to one Pokémon.' },
  { id: 'super_potion', name: 'Super Potion', category: 'healing', rarity: 'poke', shopPrice: 280, healAmount: 65, icon: '🧴', color: '#ec4899', description: 'Restores 65 HP to one Pokémon.' },
  { id: 'hyper_potion', name: 'Hyper Potion', category: 'healing', rarity: 'great', shopPrice: 550, healAmount: 160, icon: '💊', color: '#f43f5e', description: 'Restores 160 HP to one Pokémon.' },
  { id: 'max_potion', name: 'Max Potion', category: 'healing', rarity: 'ultra', shopPrice: 950, healPercent: 1, icon: '✨', color: '#38bdf8', description: 'Fully restores HP of one Pokémon.' },
  { id: 'full_heal', name: 'Full Heal', category: 'status', rarity: 'poke', shopPrice: 220, icon: '🩺', color: '#eab308', description: 'Cures any primary status condition on one Pokémon.' },
  { id: 'ether', name: 'Ether', category: 'pp', rarity: 'great', shopPrice: 350, ppAmount: 10, icon: '🔋', color: '#22c55e', description: 'Restores 10 PP to all moves of one Pokémon.' },
  { id: 'max_ether', name: 'Max Ether', category: 'pp', rarity: 'ultra', shopPrice: 700, ppAmount: 99, icon: '⚡', color: '#10b981', description: 'Fully restores PP of all moves of one Pokémon.' },
  { id: 'revive', name: 'Revive', category: 'revive', rarity: 'great', shopPrice: 650, revivePercent: 0.5, icon: '💎', color: '#facc15', description: 'Revives a fainted Pokémon with 50% max HP.' },
  { id: 'max_revive', name: 'Max Revive', category: 'revive', rarity: 'ultra', shopPrice: 1400, revivePercent: 1, icon: '🌟', color: '#f59e0b', description: 'Revives a fainted Pokémon with 100% max HP.' },
  { id: 'lure', name: 'Lure', category: 'lure', rarity: 'poke', shopPrice: 300, icon: '🧲', color: '#06b6d4', description: 'Attracts rarer wild Pokémon & boosts shiny/loot odds for 5 waves.' },

  // === POKEBALLS ===
  { id: 'poke_ball', name: 'Poké Ball', category: 'ball', rarity: 'poke', shopPrice: 150, ballMultiplier: 1.0, icon: '🔴', color: '#ef4444', description: 'Standard capsule for catching wild Pokémon (1x rate).' },
  { id: 'great_ball', name: 'Great Ball', category: 'ball', rarity: 'great', shopPrice: 400, ballMultiplier: 1.5, icon: '🔵', color: '#3b82f6', description: 'High-performance ball with 1.5x catch rate.' },
  { id: 'ultra_ball', name: 'Ultra Ball', category: 'ball', rarity: 'ultra', shopPrice: 800, ballMultiplier: 2.2, icon: '🟡', color: '#eab308', description: 'Ultra-performance ball with 2.2x catch rate.' },
  { id: 'master_ball', name: 'Master Ball', category: 'ball', rarity: 'master', ballMultiplier: 255, icon: '🟣', color: '#a855f7', description: 'Catches any catchable Pokémon without fail (100% rate).' },

  // === BERRIES (STACKABLE HELD ITEMS) ===
  { id: 'sitrus_berry', name: 'Sitrus Berry', category: 'held_berry', rarity: 'poke', maxStack: 3, icon: '🍊', color: '#f59e0b', description: 'Held: Automatically restores 25% HP when HP drops below 50%.' },
  { id: 'lum_berry', name: 'Lum Berry', category: 'held_berry', rarity: 'great', maxStack: 3, icon: '🫐', color: '#22c55e', description: 'Held: Automatically cures any status condition or confusion.' },
  { id: 'leppa_berry', name: 'Leppa Berry', category: 'held_berry', rarity: 'poke', maxStack: 3, icon: '🍎', color: '#ef4444', description: 'Held: Restores 10 PP when a move runs out of PP.' },

  // === UTILITY HELD ITEMS (STACKABLE) ===
  { id: 'exp_share', name: 'Exp. Share', category: 'held_utility', rarity: 'great', maxStack: 5, icon: '📘', color: '#38bdf8', description: 'Party-wide: Increases inactive party EXP share by +20% per stack.' },
  { id: 'lucky_egg', name: 'Lucky Egg', category: 'held_utility', rarity: 'ultra', maxStack: 5, icon: '🥚', color: '#fef08a', description: 'Held: Boosts EXP gained by the holder by +40% per stack.' },
  { id: 'leftovers', name: 'Leftovers', category: 'held_utility', rarity: 'rogue', maxStack: 4, icon: '🍏', color: '#4ade80', description: 'Held: Restores 1/16 max HP at the end of every turn per stack.' },
  { id: 'shell_bell', name: 'Shell Bell', category: 'held_utility', rarity: 'ultra', maxStack: 3, icon: '🐚', color: '#fb923c', description: 'Held: Restores HP equal to 12.5% of damage dealt per stack.' },
  { id: 'multi_lens', name: 'Multi-Lens', category: 'held_utility', rarity: 'master', maxStack: 2, icon: '🔭', color: '#c084fc', description: 'Held: Attacks hit an extra time per stack (great for breaking Boss shields!).' },
  { id: 'grip_claw', name: 'Grip Claw', category: 'held_utility', rarity: 'rogue', maxStack: 3, icon: '🦀', color: '#f43f5e', description: 'Held: 10% chance per stack on hit to steal gold & extra loot.' },
  { id: 'scope_lens', name: 'Scope Lens', category: 'held_utility', rarity: 'ultra', maxStack: 3, icon: '🎯', color: '#f97316', description: 'Held: Increases critical hit stage by +1 per stack.' },
  { id: 'focus_band', name: 'Focus Band', category: 'held_utility', rarity: 'rogue', maxStack: 3, icon: '🎀', color: '#ec4899', description: 'Held: 15% chance per stack to endure a fatal hit with 1 HP.' },
  { id: 'quick_claw', name: 'Quick Claw', category: 'held_utility', rarity: 'ultra', maxStack: 3, icon: '⚡', color: '#facc15', description: 'Held: 15% chance per stack to move first in the priority bracket.' },

  // === TYPE BOOSTERS (STACKABLE, +20% PER STACK) ===
  { id: 'silk_scarf', name: 'Silk Scarf', category: 'held_type', rarity: 'great', boostType: 'normal', maxStack: 5, icon: '🧣', color: '#a8a77a', description: 'Held: Boosts Normal-type move power by +20% per stack.' },
  { id: 'charcoal', name: 'Charcoal', category: 'held_type', rarity: 'great', boostType: 'fire', maxStack: 5, icon: '🔥', color: '#ee8130', description: 'Held: Boosts Fire-type move power by +20% per stack.' },
  { id: 'mystic_water', name: 'Mystic Water', category: 'held_type', rarity: 'great', boostType: 'water', maxStack: 5, icon: '💧', color: '#6390f0', description: 'Held: Boosts Water-type move power by +20% per stack.' },
  { id: 'miracle_seed', name: 'Miracle Seed', category: 'held_type', rarity: 'great', boostType: 'grass', maxStack: 5, icon: '🌱', color: '#7ac74c', description: 'Held: Boosts Grass-type move power by +20% per stack.' },
  { id: 'magnet', name: 'Magnet', category: 'held_type', rarity: 'great', boostType: 'electric', maxStack: 5, icon: '🧲', color: '#f7d02c', description: 'Held: Boosts Electric-type move power by +20% per stack.' },
  { id: 'never_melt_ice', name: 'Never-Melt Ice', category: 'held_type', rarity: 'great', boostType: 'ice', maxStack: 5, icon: '❄️', color: '#96d9d6', description: 'Held: Boosts Ice-type move power by +20% per stack.' },
  { id: 'black_belt', name: 'Black Belt', category: 'held_type', rarity: 'great', boostType: 'fighting', maxStack: 5, icon: '🥋', color: '#c22e28', description: 'Held: Boosts Fighting-type move power by +20% per stack.' },
  { id: 'poison_barb', name: 'Poison Barb', category: 'held_type', rarity: 'great', boostType: 'poison', maxStack: 5, icon: '☠️', color: '#a33ea1', description: 'Held: Boosts Poison-type move power by +20% per stack.' },
  { id: 'soft_sand', name: 'Soft Sand', category: 'held_type', rarity: 'great', boostType: 'ground', maxStack: 5, icon: '🏜️', color: '#e2bf65', description: 'Held: Boosts Ground-type move power by +20% per stack.' },
  { id: 'sharp_beak', name: 'Sharp Beak', category: 'held_type', rarity: 'great', boostType: 'flying', maxStack: 5, icon: '🪶', color: '#a98ff3', description: 'Held: Boosts Flying-type move power by +20% per stack.' },
  { id: 'twisted_spoon', name: 'Twisted Spoon', category: 'held_type', rarity: 'great', boostType: 'psychic', maxStack: 5, icon: '🥄', color: '#f95587', description: 'Held: Boosts Psychic-type move power by +20% per stack.' },
  { id: 'silver_powder', name: 'Silver Powder', category: 'held_type', rarity: 'great', boostType: 'bug', maxStack: 5, icon: '🦋', color: '#a6b91a', description: 'Held: Boosts Bug-type move power by +20% per stack.' },
  { id: 'hard_stone', name: 'Hard Stone', category: 'held_type', rarity: 'great', boostType: 'rock', maxStack: 5, icon: '🪨', color: '#b6a136', description: 'Held: Boosts Rock-type move power by +20% per stack.' },
  { id: 'spell_tag', name: 'Spell Tag', category: 'held_type', rarity: 'great', boostType: 'ghost', maxStack: 5, icon: '👻', color: '#735797', description: 'Held: Boosts Ghost-type move power by +20% per stack.' },
  { id: 'dragon_fang', name: 'Dragon Fang', category: 'held_type', rarity: 'ultra', boostType: 'dragon', maxStack: 5, icon: '🐉', color: '#6f35fc', description: 'Held: Boosts Dragon-type move power by +20% per stack.' },
  { id: 'black_glasses', name: 'Black Glasses', category: 'held_type', rarity: 'great', boostType: 'dark', maxStack: 5, icon: '🕶️', color: '#705746', description: 'Held: Boosts Dark-type move power by +20% per stack.' },
  { id: 'metal_coat', name: 'Metal Coat', category: 'held_type', rarity: 'great', boostType: 'steel', maxStack: 5, icon: '🛡️', color: '#b7b7ce', description: 'Held: Boosts Steel-type move power by +20% per stack.' },
  { id: 'fairy_feather', name: 'Fairy Feather', category: 'held_type', rarity: 'great', boostType: 'fairy', maxStack: 5, icon: '✨', color: '#d685ad', description: 'Held: Boosts Fairy-type move power by +20% per stack.' },

  // === X-ITEMS (PERSIST FOR REST OF BIOME) ===
  { id: 'x_attack', name: 'X Attack', category: 'x_item', rarity: 'poke', xStat: 'atk', icon: '⚔️', color: '#ef4444', description: 'Raises party Attack (+1 stage) for the rest of this biome.' },
  { id: 'x_defense', name: 'X Defense', category: 'x_item', rarity: 'poke', xStat: 'def', icon: '🛡️', color: '#3b82f6', description: 'Raises party Defense (+1 stage) for the rest of this biome.' },
  { id: 'x_sp_atk', name: 'X Sp. Atk', category: 'x_item', rarity: 'poke', xStat: 'spa', icon: '🔮', color: '#a855f7', description: 'Raises party Sp. Atk (+1 stage) for the rest of this biome.' },
  { id: 'x_sp_def', name: 'X Sp. Def', category: 'x_item', rarity: 'poke', xStat: 'spd', icon: '💠', color: '#14b8a6', description: 'Raises party Sp. Def (+1 stage) for the rest of this biome.' },
  { id: 'x_speed', name: 'X Speed', category: 'x_item', rarity: 'poke', xStat: 'spe', icon: '💨', color: '#eab308', description: 'Raises party Speed (+1 stage) for the rest of this biome.' },
  { id: 'x_accuracy', name: 'X Accuracy', category: 'x_item', rarity: 'poke', xStat: 'acc', icon: '👁️', color: '#f97316', description: 'Raises party Accuracy (+1 stage) for the rest of this biome.' },

  // === CANDY & EGG VOUCHERS ===
  { id: 'rare_candy', name: 'Rare Candy', category: 'candy', rarity: 'ultra', icon: '🍬', color: '#38bdf8', description: 'Instantly raises one Pokémon\'s level by +1 (up to current Level Cap).' },
  { id: 'egg_voucher', name: 'Egg Voucher', category: 'meta', rarity: 'ultra', voucherCount: 1, icon: '🎟️', color: '#facc15', description: 'Awards +1 Egg Gacha Voucher for the Egg Machine!' },
  { id: 'egg_voucher_plus', name: 'Egg Voucher Plus', category: 'meta', rarity: 'rogue', voucherCount: 3, icon: '🎫', color: '#f43f5e', description: 'Awards +3 Egg Gacha Vouchers for the Egg Machine!' },
  { id: 'egg_voucher_premium', name: 'Egg Voucher Premium', category: 'meta', rarity: 'master', voucherCount: 5, icon: '👑', color: '#d946ef', description: 'Awards +5 Egg Gacha Vouchers for the Egg Machine!' },

  // === CUSTOM RELIC HELD ITEMS (STACKABLE) ===
  { id: 'vampiric_fang', name: 'Vampiric Fang', category: 'held_utility', rarity: 'rogue', maxStack: 3, icon: '🧛', color: '#e11d48', description: 'Held: All damaging moves drain +18% of damage dealt as HP per stack.' },
  { id: 'eviolite_shard', name: 'Eviolite Shard', category: 'held_utility', rarity: 'ultra', maxStack: 3, icon: '🔷', color: '#818cf8', description: 'Held: Boosts Def & Sp. Def by +30% per stack if the holder can still evolve.' },
  { id: 'crown_of_greed', name: 'Crown of Greed', category: 'held_utility', rarity: 'ultra', maxStack: 4, icon: '👑', color: '#facc15', description: 'Held: Increases Gold earned after every battle by +40% per stack.' },
  { id: 'shiny_charm', name: 'Shiny Charm', category: 'held_utility', rarity: 'rogue', maxStack: 3, icon: '🌈', color: '#f472b6', description: 'Party-wide: Massively boosts Shiny & Custom Variant Form spawn rates!' },

  // === CUSTOM TRANSFORMATION ITEMS: FORM, ABILITY & SHINY MUTATORS ===
  { id: 'form_catalyst', name: 'Form Catalyst', category: 'transform', rarity: 'rogue', shopPrice: 1200, transformKind: 'form_catalyst', icon: '🌀', color: '#c084fc', description: 'Mutates target Pokémon into a random Custom Variant Form (+typing, +stats, +signature move)!' },
  { id: 'chaos_orb', name: 'Chaos Orb', category: 'transform', rarity: 'master', transformKind: 'chaos_orb', icon: '🔮', color: '#d946ef', description: 'Replaces target\'s Ability with a random Mythic Ability (Huge Power, Speed Boost, Multiscale, Moxie, etc.)!' },
  { id: 'ability_capsule', name: 'Ability Capsule', category: 'transform', rarity: 'great', shopPrice: 500, transformKind: 'ability_capsule', icon: '💊', color: '#38bdf8', description: 'Switches target Pokémon to another of its available Abilities.' },
  { id: 'hidden_patch', name: 'Hidden Patch', category: 'transform', rarity: 'rogue', transformKind: 'ability_patch', icon: '🧬', color: '#a855f7', description: 'Unlocks target Pokémon\'s Passive Ability for the rest of this run!' },
  { id: 'prism_mirror', name: 'Prism Mirror', category: 'transform', rarity: 'ultra', transformKind: 'shiny_mirror', icon: '🪞', color: '#fde047', description: 'Turns target Pokémon Shiny for this run, boosting party loot luck!' },

  // === CUSTOM TYPE-SHIFTER CORES ===
  { id: 'pyro_core', name: 'Pyro Core', category: 'transform', rarity: 'ultra', transformKind: 'type_core', coreType: 'fire', icon: '🔥', color: '#f97316', description: 'Infuses target with Fire, adding/overriding its secondary type to Fire.' },
  { id: 'hydro_core', name: 'Hydro Core', category: 'transform', rarity: 'ultra', transformKind: 'type_core', coreType: 'water', icon: '🌊', color: '#3b82f6', description: 'Infuses target with Water, adding/overriding its secondary type to Water.' },
  { id: 'volt_core', name: 'Volt Core', category: 'transform', rarity: 'ultra', transformKind: 'type_core', coreType: 'electric', icon: '⚡', color: '#eab308', description: 'Infuses target with Electric, adding/overriding its secondary type to Electric.' },
  { id: 'umbra_core', name: 'Umbra Core', category: 'transform', rarity: 'ultra', transformKind: 'type_core', coreType: 'dark', icon: '🌑', color: '#7c3aed', description: 'Infuses target with Shadow, adding/overriding its secondary type to Dark.' },
  { id: 'aether_core', name: 'Aether Core', category: 'transform', rarity: 'ultra', transformKind: 'type_core', coreType: 'fairy', icon: '✨', color: '#f472b6', description: 'Infuses target with Aether, adding/overriding its secondary type to Fairy.' },
  { id: 'draco_core', name: 'Draco Core', category: 'transform', rarity: 'rogue', transformKind: 'type_core', coreType: 'dragon', icon: '🐉', color: '#6366f1', description: 'Infuses target with Dragonblood, adding/overriding its secondary type to Dragon.' },
  { id: 'ferrum_core', name: 'Ferrum Core', category: 'transform', rarity: 'ultra', transformKind: 'type_core', coreType: 'steel', icon: '⚙️', color: '#94a3b8', description: 'Plates target in Alloy, adding/overriding its secondary type to Steel.' },

  // === NATURE MINTS ===
  { id: 'adamant_mint', name: 'Adamant Mint', category: 'transform', rarity: 'great', shopPrice: 450, transformKind: 'mint', mintNatureId: 'adamant', icon: '🌿', color: '#ef4444', description: 'Changes target\'s Nature to Adamant (+Atk / -SpA).' },
  { id: 'modest_mint', name: 'Modest Mint', category: 'transform', rarity: 'great', shopPrice: 450, transformKind: 'mint', mintNatureId: 'modest', icon: '🍃', color: '#3b82f6', description: 'Changes target\'s Nature to Modest (+SpA / -Atk).' },
  { id: 'jolly_mint', name: 'Jolly Mint', category: 'transform', rarity: 'great', shopPrice: 450, transformKind: 'mint', mintNatureId: 'jolly', icon: '🍀', color: '#22c55e', description: 'Changes target\'s Nature to Jolly (+Spe / -SpA).' },
  { id: 'timid_mint', name: 'Timid Mint', category: 'transform', rarity: 'great', shopPrice: 450, transformKind: 'mint', mintNatureId: 'timid', icon: '🌱', color: '#06b6d4', description: 'Changes target\'s Nature to Timid (+Spe / -Atk).' },
  { id: 'bold_mint', name: 'Bold Mint', category: 'transform', rarity: 'great', transformKind: 'mint', mintNatureId: 'bold', icon: '🛡️', color: '#eab308', description: 'Changes target\'s Nature to Bold (+Def / -Atk).' },
  { id: 'calm_mint', name: 'Calm Mint', category: 'transform', rarity: 'great', transformKind: 'mint', mintNatureId: 'calm', icon: '💠', color: '#a855f7', description: 'Changes target\'s Nature to Calm (+SpD / -Atk).' },

  // === STAT-MUTATING ELIXIRS ===
  { id: 'titan_elixir', name: 'Titan Elixir', category: 'transform', rarity: 'ultra', transformKind: 'stat_elixir', elixirMults: { hp: 1.15, atk: 1.15, spe: 0.95 }, icon: '🧪', color: '#f97316', description: 'Permanently mutates target: +15% Max HP & Attack, -5% Speed!' },
  { id: 'quicksilver_vial', name: 'Quicksilver Vial', category: 'transform', rarity: 'ultra', transformKind: 'stat_elixir', elixirMults: { spe: 1.2 }, icon: '💧', color: '#38bdf8', description: 'Permanently boosts target\'s Speed by +20% for this run!' },
  { id: 'arcane_elixir', name: 'Arcane Elixir', category: 'transform', rarity: 'ultra', transformKind: 'stat_elixir', elixirMults: { spa: 1.18, spd: 1.1 }, icon: '⚗️', color: '#c084fc', description: 'Permanently boosts target\'s Sp. Atk (+18%) and Sp. Def (+10%)!' },
  { id: 'aegis_serum', name: 'Aegis Serum', category: 'transform', rarity: 'ultra', transformKind: 'stat_elixir', elixirMults: { def: 1.18, spd: 1.18 }, icon: '🛡️', color: '#22c55e', description: 'Permanently fortifies target\'s Def (+18%) and Sp. Def (+18%)!' },
  { id: 'berserker_serum', name: 'Berserker Serum', category: 'transform', rarity: 'rogue', transformKind: 'stat_elixir', elixirMults: { atk: 1.3, spa: 1.3, hp: 0.8 }, icon: '🩸', color: '#e11d48', description: 'Glass Cannon mutation: +30% Atk & Sp. Atk, -20% Max HP!' },

  // === COVERAGE TMs ===
  { id: 'tm_ice_beam', name: 'TM: Ice Beam', category: 'transform', rarity: 'ultra', transformKind: 'tm_move', tmMoveId: 'ice_beam', icon: '💿', color: '#38bdf8', description: 'Teaches Ice Beam (90 PWR Ice Special) to any Pokémon!' },
  { id: 'tm_earthquake', name: 'TM: Earthquake', category: 'transform', rarity: 'ultra', transformKind: 'tm_move', tmMoveId: 'earthquake', icon: '💿', color: '#d97706', description: 'Teaches Earthquake (100 PWR Ground Physical) to any Pokémon!' },
  { id: 'tm_thunderbolt', name: 'TM: Thunderbolt', category: 'transform', rarity: 'ultra', transformKind: 'tm_move', tmMoveId: 'thunderbolt', icon: '💿', color: '#facc15', description: 'Teaches Thunderbolt (90 PWR Electric Special) to any Pokémon!' },
  { id: 'tm_shadow_ball', name: 'TM: Shadow Ball', category: 'transform', rarity: 'ultra', transformKind: 'tm_move', tmMoveId: 'shadow_ball', icon: '💿', color: '#a855f7', description: 'Teaches Shadow Ball (80 PWR Ghost Special) to any Pokémon!' },
  { id: 'tm_close_combat', name: 'TM: Close Combat', category: 'transform', rarity: 'rogue', transformKind: 'tm_move', tmMoveId: 'close_combat', icon: '💿', color: '#ef4444', description: 'Teaches Close Combat (120 PWR Fighting Physical) to any Pokémon!' },
  { id: 'tm_moonblast', name: 'TM: Moonblast', category: 'transform', rarity: 'rogue', transformKind: 'tm_move', tmMoveId: 'moonblast', icon: '💿', color: '#f472b6', description: 'Teaches Moonblast (95 PWR Fairy Special) to any Pokémon!' },
];

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(ITEM_ARRAY.map((i) => [i.id, i]));
export const ITEM_LIST = ITEM_ARRAY;
export const SHOP_ITEMS = ITEM_ARRAY.filter((i) => i.shopPrice !== undefined);

export function getItem(id: string): ItemDef {
  return ITEMS[id] ?? ITEMS['potion'];
}
