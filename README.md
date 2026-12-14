<div align="center">

<img src="public/icons/logo.jpg" alt="Roguemon Emblem" width="144" height="144" />

# ⚔️ ROGUEMON ⚔️

### *The Free, Installable Browser & Mobile Pokémon Wave-Battler Roguelite*
**All 1,025 Pokémon (Gen 1–9) · 16 Painted Pixel-Art Arenas · Branching Adventure Maps · 1,025×1,025 Fusion · All 8 Transformations · 14 Custom Forms · 2P Co-op & Versus**

<br />

[![Play Now](https://img.shields.io/badge/▶_PLAY_NOW-https%3A%2F%2Fempyrios.github.io%2Froguemon%2F-22c55e?style=for-the-badge)](https://empyrios.github.io/roguemon/)

[![Deploy Status](https://github.com/Empyrios/roguemon/actions/workflows/deploy.yml/badge.svg)](https://github.com/Empyrios/roguemon/actions/workflows/deploy.yml)
![Pokémon Roster](https://img.shields.io/badge/Pok%C3%A9mon-1%2C025_(Gen_1--9)-ef4444?style=flat-square)
![Pixel Arenas](https://img.shields.io/badge/Pixel_Arenas-16_Biomes-f59e0b?style=flat-square)
![Move Animations](https://img.shields.io/badge/Move_Animations-100%25_Coverage-8b5cf6?style=flat-square)
![Installable PWA](https://img.shields.io/badge/PWA-Windows_%26_Android-06b6d4?style=flat-square)
![Zero Cost](https://img.shields.io/badge/Hosting-100%25_Free_Static-10b981?style=flat-square)

<br />

<img src="public/backgrounds/town.jpg" alt="Pallet Town Pixel-Art Arena" width="48%" />
<img src="public/backgrounds/volcano.jpg" alt="Cinnabar Volcano Pixel-Art Arena" width="48%" />

<br />

[Play Free Online](#-play-instantly-or-install-as-an-app) • [Game Modes](#-game-modes) • [Key Features](#-headline-features) • [16-Biome Gallery](#-16-painted-pixel-art-battle-arenas) • [Deep Dive](#-mechanics-deep-dive) • [Controls](#-controls--accessibility) • [Local Dev](#-local-development) • [Changelog](CHANGELOG.md) • [Handover Docs](HANDOVER.md)

</div>

---

## 🎮 Play Instantly or Install as an App

No downloads, no accounts, no paywalls — **Roguemon** runs 100% client-side in your browser and installs natively as a full-screen app on both **Windows** and **Android**.

- 🌐 **Play in Browser:** **[https://empyrios.github.io/roguemon/](https://empyrios.github.io/roguemon/)**
- 💻 **Install on Windows (Chrome / Edge):** Open the live site and click **Install Roguemon App** on the Title Screen (or the install icon in the address bar) to launch in a standalone desktop window with full keyboard controls.
- 📱 **Install on Android (Chrome):** Open the live site and tap **Install Roguemon App** (or **⋮ → Add to Home screen**) for full-screen portrait/landscape play with `48px` thumb-friendly controls, `100dvh` safe-area support, and optional haptic vibration.
- 🔄 **Windows ⇄ Android Save Sync:** Auto-saves every turn and wave locally. Use **Save Sync** on the Title or Pause menu to export/import a single `.json` file carrying your unlocked starters, 3-tier shinies, candies, vouchers, eggs, and active run between devices.

---

## 🗺️ Game Modes

| Mode | Description |
| :--- | :--- |
| 🧭 **Adventure Map** | Explore a **procedurally generated, seeded 10-row branching map** across 16 biomes! Choose your path through Wild zones, Trainers, Elite Aces, Persistent Rivals, Act Bosses, Poké Centres, Travelling Merchants, Treasure Rooms, 54 Mystery Events, Secret Shrines, and Biome Forks. |
| 🏆 **Classic Mode (200 Waves)** | The classic wave-battler climb across 10-wave biome blocks with alternating Rival/Gym Leader & Shielded Boss checkpoints, culminating in a Wave 200 Legendary showdown. |
| ♾️ **Endless Mode** | Push your fused, enchanted, transformed dream squad as far as you can with infinite wave & level-cap scaling. |
| 🤝 **2P Online Co-op** | Private 6-character invite code lobbies with **zero-server WebRTC P2P** & multi-tab sync — cooperative 2v2 double battles, shared Bosses, route voting, and live Pokémon trading! |
| ⚔️ **2P Versus Roguelite** | Draft with the same 10-point budget and shared seed, build independently, and clash in **temporary-state PvP Checkpoints** every 10 waves (zero permanent damage to your adventure party + anti-snowball catch-up bonuses!). |

---

## ✨ Headline Features

### 🧬 1,025 Pokémon (Gen 1–9) — Cohesive 2D Pixel Art
- Every canonical species from **#001 Bulbasaur** to **#1025 Pecharunt** statically bundled — **120+ iconic starters unlocked from Wave 1** (including all 27 regional starters across Gen 1–9) with `G1`–`G9` filter tabs.
- Uses crisp **2D Gen 5 pixel-art sprites across all 9 generations** (including Smogon/Showdown 2D sprites for Gen 6–9) with automatic CDN fallbacks and offline Service Worker caching.
- Balanced wave progression: early waves strictly spawn unevolved base-stage Pokémon, scaling smoothly into mid-evolutions, full evolutions, and late-game Legendaries.

### ⚗️ Procedural Pokémon Fusion (1,025 × 1,025 Combinations)
- Fuse **any two Pokémon** in the **Fusion Lab** using DNA Splicers found in Events, Treasure Rooms, and Shops.
- Procedurally generates **portmanteau names** (e.g. *Charizard + Blastoise → Charitoise*), inherits primary + secondary typing, blends base stats with a balanced +4% synergy formula, combines **both abilities**, merges move pools, preserves Shiny Tiers & Custom Forms, and supports clean **Unfusion**.

### 💍 All 8 Pokémon Battle Transformations
- **Mega Evolution**, **Gigantamax**, **Dynamax**, **Terastallisation**, **Z-Moves**, **Primal Reversion**, **Ultra Burst**, and **Species Battle Forms** (*Ash-Greninja, Aegislash Blade, Zygarde Complete, Zacian/Zamazenta Crowned, Palafin Hero, Ogerpon, Terapagos Stellar*).
- Strict roguelite anti-stacking balance: maximum **1 major transformation per battle**, temporary turn counters (3 turns for Dynamax/G-Max, 1 turn for Z-Power Surge), and automatic post-battle reset.

### 🌀 14 Rare Custom Variant Forms & 3-Tier Custom Shinies
- Wild Pokémon and Bosses can randomly spawn as **14 rare Custom Variant Forms** (*Shadow, Radiant, Crystal, Volcanic, Abyssal, Cyber, Ancient, Frostborn, Stormforged, Venomous, Astral, Gilded, Bloodmoon, Prismatic*) with unique visual auras, bonus typing, stat buffs, abilities, and signature moves.
- **Every single Pokémon** supports **3-Tier Custom Shinies**: Classic Shiny (`★`), Rare Custom Sapphire/Emerald Palette (`★★`), and Epic Custom Crimson/Obsidian Palette (`★★★`).

### 🔥 16 Stackable Enchantments, 35+ Mutators & 10 Real-Sprite Pokéballs
- Equip and stack **16 Enchantments** onto specific Pokémon (transferable between party members) with **visible pulsing auras & rune badges** in battle.
- Mutate builds with **Form Catalysts, Chaos Orbs, Hidden Patches, Prism Mirrors, 7 Type-Shifter Cores, 6 Nature Mints, 5 Permanent Stat Elixirs, and 6 Coverage TMs**.
- Catch with **10 real-sprite Pokéballs** (*Poké, Premier, Great, Net, Dusk, Quick, Timer, Luxury, Ultra, Master*) — the Battle Ball tab cleanly shows only balls currently in your inventory.

### 🎬 100% Move Animation Coverage & In-Game Gallery
- **Every single registered move** has an explicit, custom-choreographed pixel-art battle animation (17 distinct visual styles: fire streams, thunderbolts, tidal waves, seismic fissures, triple-claw slashes, orbiting swords, energy shields, healing pulses, rock barrages, toxic splashes, and more).
- Preview every move independently in the **Animation Gallery** on the Title Screen, with `1x / 2x / 4x` battle speed, Reduced Motion, and Animation Skip support.

---

## 🖼️ 16 Painted Pixel-Art Battle Arenas

Every biome features its own custom-generated 16-bit/32-bit pixel-art battleground, matching thematic Pokémon pool, and iconic Rival/Gym Leader/Champion encounter:

<div align="center">
  <img src="public/backgrounds/plains.jpg" alt="Verdant Plains" width="24%" />
  <img src="public/backgrounds/forest.jpg" alt="Viridian Forest" width="24%" />
  <img src="public/backgrounds/beach.jpg" alt="Azure Beach" width="24%" />
  <img src="public/backgrounds/lake.jpg" alt="Cerulean Lake" width="24%" />
  <br />
  <img src="public/backgrounds/swamp.jpg" alt="Venomous Marsh" width="24%" />
  <img src="public/backgrounds/desert.jpg" alt="Scorched Desert" width="24%" />
  <img src="public/backgrounds/cave.jpg" alt="Mt. Moon Cavern" width="24%" />
  <img src="public/backgrounds/dojo.jpg" alt="Crimson Dojo" width="24%" />
  <br />
  <img src="public/backgrounds/snowfield.jpg" alt="Glacial Tundra" width="24%" />
  <img src="public/backgrounds/power_plant.jpg" alt="Kanto Power Plant" width="24%" />
  <img src="public/backgrounds/graveyard.jpg" alt="Haunted Tower" width="24%" />
  <img src="public/backgrounds/fairy_glade.jpg" alt="Enchanted Glade" width="24%" />
  <br />
  <img src="public/backgrounds/abyss.jpg" alt="Shadow Abyss" width="32%" />
  <img src="public/backgrounds/space.jpg" alt="Astral Space" width="32%" />
</div>

---

## 📖 Mechanics Deep Dive

<details>
<summary><strong>🌀 All 14 Rare Custom Variant Forms</strong> (click to expand)</summary>

| Variant | Added Type | Key Buffs & Signature Move |
| :--- | :--- | :--- |
| **Shadow** | Dark | +20% Atk/SpA (-10% Def), Moxie, *Night Slash* |
| **Radiant** | Fairy | +15% SpA/SpD/Spe, Magic Guard, *Moonblast* |
| **Crystal** | Rock | +25% Def/SpD, +10% HP, Sturdy, *Power Gem* |
| **Volcanic** | Fire | +20% Atk/SpA, Drought, *Flamethrower* |
| **Abyssal** | Ghost | +20% SpA/Spe, Levitate, *Shadow Ball* |
| **Cyber** | Electric | +20% SpA/Spe, Speed Boost, *Thunderbolt* |
| **Ancient** | Dragon | +20% HP/Atk, Mold Breaker, *Dragon Claw* |
| **Frostborn** | Ice | +15% Def/SpA/SpD, Thick Fat, *Ice Beam* |
| **Stormforged** | Flying | +25% Spe, +15% Atk/SpA, Drizzle, *Hurricane* |
| **Venomous** | Poison | +20% Atk/Spe, Sheer Force, *Sludge Bomb* |
| **Astral** | Psychic | +25% SpA, +15% SpD, Beast Boost, *Psystrike* |
| **Gilded** | Steel | +15% All Stats, Clear Body, *Flash Cannon*, **2x Gold Drops** |
| **Bloodmoon** | Dark | +25% Atk/SpA, +15% HP, Adaptability, *Dark Pulse* |
| **Prismatic** | Fairy | **+20% ALL Stats**, Multiscale, *Dazzling Gleam*, **1.5x Gold** |

</details>

<details>
<summary><strong>✨ All 16 Stackable Enchantments</strong> (click to expand)</summary>

| Enchantment | Effect per Stack (with Visible Battle Aura) |
| :--- | :--- |
| 🔥 **Solar Ember** | +12% Burn chance on hit & +15% Fire damage |
| ❄️ **Frostbite Rune** | +10% Freeze/Slow chance on hit & +15% Ice damage |
| ⚡ **Storm Coil** | +12% Paralyze chance on hit & +12% Speed |
| ☠️ **Venom Sigil** | +15% Poison chance on hit & +15% damage vs statused foes |
| 🌵 **Thorns Mantle** | Reflects 15% of incoming physical damage back at attackers |
| 🛡️ **Aegis Barrier** | Reduces all incoming damage by 10% (up to 40%) |
| 💀 **Executioner's Edge** | +22% bonus damage to foes below 40% HP |
| 🔮 **Arcane Echo** | 18% chance to trigger a bonus Arcane Echo strike |
| 🩸 **Berserker Crest** | Gains up to +35% bonus damage as your HP drops |
| 💨 **Chrono Feather** | +15% Speed & +7% Evasion |
| 👻 **Soul Harvest** | Restores 15% HP & boosts highest offense +1 stage on KO |
| 💚 **Titan Heart** | Restores 6% Max HP at the end of every turn |
| 💎 **Crit Prism** | +1 Critical Hit stage & +20% Critical Hit damage |
| 🌀 **Chaos Sigil** | +12% all damage & random +1 stat boost every turn |
| 🦇 **Blood Siphon** | Drains +15% of all damage dealt as HP |
| ✨ **Midas Touch** | +35% battle Gold & 12% chance on hit to burst bonus Gold |

</details>

<details>
<summary><strong>🔥 All 5 Persistent Adaptive Rivals</strong> (click to expand)</summary>

- **Kael** (*Blazing Rival — Aggressive*): High-offense Fire/Dragon sweepers with Berserker & Solar Ember builds.
- **Lyra** (*Tactician Rival — Tactical*): Balanced Water/Steel/Fairy squads with Aegis Barrier & Frostbite setups.
- **Orion** (*Storm Rival — Speedster*): Blazing Electric/Flying teams with Quick Claw & Chrono Feather pressure.
- **Seraphina** (*Arcane Rival — Mystic*): Psychic/Ghost/Fairy casters wielding Arcane Echo & Soul Harvest.
- **Darius** (*Ironclad Rival — Defensive*): High-endurance Grass/Steel/Rock walls with Thorns Mantle & Titan Heart.

Rivals catch new Pokémon, evolve their roster, equip items, and fairly recruit counter-types based on the Pokémon you revealed in earlier checkpoints!

</details>

---

## 🕹️ Controls & Accessibility

| Platform | Navigation | Confirm / Attack | Back / Cancel | Inspect `(i)` |
| :--- | :--- | :--- | :--- | :--- |
| **Windows (Keyboard)** | `Arrow Keys` / `WASD` | `Enter` / `Z` / `Space` | `Esc` / `X` / `Backspace` | Click `(i)` badge or sprite |
| **Android (Touch)** | Tap 2×2 Move Grid & Tabs | Tap move / item / node | Tap tab / `×` | Tap `(i)` badge or sprite |

- **Speed Controls:** Toggle **1x → 2x → 4x** battle speed anytime from the battle header.
- **Audio & Haptics:** 100% procedural 8-bit/16-bit WebAudio API SFX (Mute, Low-HP Beep, and Android vibration toggles).

---

## 🛠️ Local Development & Documentation

- **Stack:** React 19 · TypeScript 5.7 · Vite 6 (`base: './'`) · Tailwind CSS v4 · Framer Motion 12 · Vitest 3 · WebAudio API · WebRTC DataChannel · PWA Service Worker.
- **Docs:** See [CHANGELOG.md](CHANGELOG.md) for the release history and [HANDOVER.md](HANDOVER.md) for the complete technical architecture reference.

```bash
git clone https://github.com/Empyrios/roguemon.git
cd roguemon
npm install
npm run dev      # Start local dev server
npm test         # Run all 22 unit, integrity & 100% animation coverage tests
npm run build    # Build production static bundle to dist/
```

<div align="center">
  <br />
  <sub>Personal fan project using Pokémon data & 2D pixel-art sprites. Built for Windows, Android, and zero-cost GitHub Pages hosting.</sub>
</div>
