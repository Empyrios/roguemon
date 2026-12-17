<div align="center">

<img src="public/icons/logo.jpg" alt="Roguemon Emblem" width="144" height="144" />

# ⚔️ ROGUEMON ⚔️

### *The Free, Installable Browser & Mobile Pokémon Wave-Battler Roguelite*
**All 1,025 Pokémon (Gen 1–9) · 16 Painted Pixel-Art Arenas · Adventure Map & Boss Rush · 1,025×1,025 Fusion · 9 Battle Transformations · Exceptional Creatures & Move Forge · Echo Arena · 2P Online Co-op & Versus**

<br />

[![Play Now](https://img.shields.io/badge/▶_PLAY_NOW-https%3A%2F%2Fempyrios.github.io%2Froguemon%2F-22c55e?style=for-the-badge)](https://empyrios.github.io/roguemon/)

[![Deploy Status](https://github.com/Empyrios/roguemon/actions/workflows/deploy.yml/badge.svg)](https://github.com/Empyrios/roguemon/actions/workflows/deploy.yml)
![Version](https://img.shields.io/badge/Version-v1.9.2-3b82f6?style=flat-square)
![Pokémon Roster](https://img.shields.io/badge/Pok%C3%A9mon-1%2C025_(Gen_1--9)-ef4444?style=flat-square)
![Pixel Arenas](https://img.shields.io/badge/Pixel_Arenas-16_Biomes-f59e0b?style=flat-square)
![Move Animations](https://img.shields.io/badge/Move_Animations-161%2F161_(23_Styles)-8b5cf6?style=flat-square)
![Tests](https://img.shields.io/badge/Vitest-84%2F84_Passing-10b981?style=flat-square)
![Installable PWA](https://img.shields.io/badge/PWA-Windows_%26_Android-06b6d4?style=flat-square)

<br />

<img src="public/backgrounds/town.jpg" alt="Pallet Town Pixel-Art Arena" width="48%" />
<img src="public/backgrounds/volcano.jpg" alt="Cinnabar Volcano Pixel-Art Arena" width="48%" />

<br />

[Play Free Online](#-play-instantly-or-install-as-an-app) • [Game Modes](#-game-modes) • [Headline Features](#-headline-features) • [16-Biome Gallery](#-16-painted-pixel-art-battle-arenas) • [Mechanics Deep Dive](#-mechanics-deep-dive) • [Controls](#-controls--accessibility) • [Local Dev & Docs](#-local-development--documentation)

</div>

---

## 🎮 Play Instantly or Install as an App

No downloads, no accounts, no paywalls — **Roguemon** runs 100% client-side in your browser and installs natively as a full-screen PWA on **Windows** and **Android**.

- 🌐 **Play in Browser:** **[https://empyrios.github.io/roguemon/](https://empyrios.github.io/roguemon/)**
- 💻 **Install on Windows (Chrome / Edge):** Click **Install Roguemon App** on the Title Screen (or the address bar install icon) for a standalone desktop window with full keyboard controls.
- 📱 **Install on Android (Chrome):** Tap **Install Roguemon App** (or **⋮ → Add to Home screen**) for full-screen portrait/landscape play with `48px` thumb-friendly controls, `100dvh` safe-area support, and optional haptic vibration.
- 🔄 **Cross-Device Save Sync & Privacy:** Auto-saves locally every turn and wave. Export/import validated `.json` save bundles via **Save Sync**, or inspect/wipe all local data in one click via the **Privacy & Trust** modal.

---

## 🗺️ Game Modes

Every run mode unifies around the **illustrated branching Adventure Map** across 16 biomes:

| Mode | Description |
| :--- | :--- |
| 🏆 **Classic Mode (200 Waves)** | Conquer a seeded 200-wave climb across branching Adventure Maps with alternating Rivals, Gym Leaders, Shielded Bosses, and a Wave 200 **Echo Champion Finale** against your latest Hall of Fame team! |
| ♾️ **Endless Mode** | Push your fused, enchanted, awakened dream squad indefinitely with scaling level caps and **Apex Legendary Milestone Bosses** every 50 waves beyond Wave 200. |
| 👑 **Boss Rush (3-Act Gauntlet)** | Map-compatible chain of consecutive Boss encounters separated by Rest Camps & Ancient Vaults with **restricted 35% recovery** between acts and bonus Voucher/Shard rewards on Act 3 clear. |
| 🏟️ **Echo Arena & Curated Trials** | Accessible from **Hall of Fame & Echo Arena** — battle any immutable personal Champion snapshot, trigger a **Strongest Champion Rematch**, or take on **3 versioned Curated Echo Challenges** with enforced battle restrictions (*No Transforms*, *No Healing Items*) in complete isolation from your active run save. |
| 🤝 **2P Online Co-op** | Private 6-character invite rooms over persistent MQTT-over-WSS + same-device multi-tab sync: **16-pt Joint Shared Starter Draft**, **Asymmetric Co-op Roles** (*Vanguard Striker* vs *Tactical Support*), synced 2v2 Double Battles, Co-op Combo Strikes, Partner Rescue, Gold Sharing, Route Voting, and live Pokémon Trading! |
| ⚔️ **2P Versus Roguelite** | Draft with the same 10-point budget and shared world seed (with independent encounter RNG streams), build independently, and clash in safe temporary-state **10-Wave PvP Checkpoints** with anti-snowball catch-up bonuses. |

---

## ✨ Headline Features

### 🧬 1,025 Pokémon (Gen 1–9) & Exceptional Creatures
- Every canonical species from **#001 Bulbasaur** to **#1025 Pecharunt** statically bundled — **120+ starters unlocked from Wave 1** (including all 27 regional starters across Gen 1–9) with `G1`–`G9` filter tabs and **Party Presets** (Save / Load / Delete validated draft teams).
- **Exceptional Individuals:** Seeded rare encounters can spawn **🔴 Alpha** individuals (+15% stats & +50% Bounty Gold), **💎 Perfect Specimens** (flawless 6×31 IVs), and **🗿 Ancient Forms** wielding functional **Forgotten Abilities** (*Primordial Echo*, *Fossil Carapace*, *Temporal Drift*) with real tactical trade-offs.
- **⚡ Awakened Passives & Inherited Traits:** Individual Pokémon unlock once-per-run **Awakened Passives** (*Giant Slayer*, *Executioner Focus*, *Unbreakable Will*) from within-run combat milestones, and defeating exceptional enemies permanently unlocks **Inherited Traits** equippable in future Starter Drafts.
- **✨ Divine Shrine of Arceus (`#493`):** Late-game mythic shrine encounter (`Wave 30+`) offering an optional high-risk battle and capture opportunity against Ancient Arceus — plus a safe decline route.

### 🌿 Branching Custom Evolutions & 🔮 Move Customisation Forge
- **Branching Custom Evolutions:** Evolving Pokémon can unlock multiple biome-, item-, or battle-mastery-driven evolution branches (including Biome-Attuned Custom Form evolutions and Eevee biome/bond paths) with an interactive preview & choice modal.
- **Move Customisation Forge:** Permanently upgrade individual move slots at the Shop Forge or Arcane Move Forge event with **Echo Strike** (`+1` bonus hit), **Vital Siphon** (20% damage drain), **Arc Cleave** (extra Boss Shield break / 35% bench splash), or **PP Mastery** (`+4` Max PP).

### ⚗️ Procedural Pokémon Fusion (1,025 × 1,025 Combinations)
- Fuse **any two Pokémon** in the **Fusion Lab** using DNA Splicers — generating portmanteau names, dual-species composite sprites, blended base stats with synergy boost, combined typing, **both abilities**, merged movepools, preserved Shiny Tiers/Custom Forms, and clean **Unfusion**.

### 💍 9 Battle Transformations (Including Individual Bond Surge)
- Unlock and trigger **Mega Evolution**, **Gigantamax**, **Dynamax**, **Terastallisation**, **Z-Power Surge**, **Primal Reversion**, **Ultra Burst**, **Species Battle Forms**, and **💠 Bond Surge** (unlocked per individual upon reaching 100 within-run Bond).
- Strict roguelite anti-stacking (max 1 major transformation per battle), authoritative eligibility hiding unavailable buttons until unlocked, temporary turn counters, and clean post-battle resets.

### 🌀 14 Custom Variant Forms, 3-Tier Shinies, Item Forge & Live Rules Inspector
- **14 Rare Custom Variant Forms** (*Shadow, Radiant, Crystal, Volcanic, Abyssal, Cyber, Ancient, Frostborn, Stormforged, Venomous, Astral, Gilded, Bloodmoon, Prismatic*), each with distinct combat passives, auras, bonus typing, and signature moves.
- **3-Tier Custom Shinies** (`★`, `★★`, `★★★`) for all 1,025 species, **16 stackable Enchantments** with visible battle auras, **4 Item Set Synergies**, **Team Relics**, **Item Forge Crafting**, and a searchable **Item Encyclopaedia**.
- **Live Rules & Interaction Inspector:** Click `(i)` in battle or shop to inspect every active & conditional Nature, Ability, Passive, Form, Held Item stack/cap, and Set Synergy in real time (without spoiling hidden enemy secrets).

### 🧭 Expanded Adventure Map, Skill Tree, Ascension & Replayability
- **16+ Adventure Map Node Types** including **Rest Camp**, **Black Market**, **Ancient Vault**, **Observatory** (3-clue treasure trails), **Auction House**, **Battle Arena**, **Research Facility**, **57 Mystery & Mythic Events**, and seeded **Run Quests**.
- **Permanent Meta-Progression:** 12-node **Skill Tree** funded by Meta Shards, **Species Mastery** ranks, **14 Achievements**, **Run History**, **4 Difficulty Presets**, **Ascension A0–A10**, **Daily Seeded Challenges**, **5 Challenge Modifiers**, **Wild Randomiser**, and **Corrupted Worlds**.

### 🎬 100% Move Animation Coverage (161 Moves · 23 Styles)
- Every implemented move has an explicit procedural pixel-art animation across **23 distinct styles** with `1x / 2x / 3x / 4x` battle speed, **Reduced Motion**, **Animation Skip**, and an interactive **Animation Gallery** on the Title Screen.

---

## 🖼️ 16 Painted Pixel-Art Battle Arenas

Every biome features its own 16-bit/32-bit pixel-art battleground, thematic elemental battle modifier, wild/boss pool, and Rival/Gym Leader/Champion encounter:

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

| Variant | Added Type | Key Buffs & Combat Passive |
| :--- | :--- | :--- |
| **Shadow** | Dark | +20% Atk/SpA (-10% Def), Moxie, *Glass Shadow (+14% DMG)* |
| **Radiant** | Fairy | +15% SpA/SpD/Spe, Magic Guard, *Radiant Grace (+6% drain, -8% taken)* |
| **Crystal** | Rock | +25% Def/SpD, +10% HP, Sturdy, *Prism Carapace (-12% taken)* |
| **Volcanic** | Fire | +20% Atk/SpA, Drought, *Magma Core (+12% DMG)* |
| **Abyssal** | Ghost | +20% SpA/Spe, Levitate, *Abyssal Siphon (+10% DMG, +5% drain)* |
| **Cyber** | Electric | +20% SpA/Spe, Speed Boost, *Overclocked (+8% DMG, +15% Gold)* |
| **Ancient** | Dragon | +20% HP/Atk, Mold Breaker, *Primordial Might (+8% DMG, -10% taken)* |
| **Frostborn** | Ice | +15% Def/SpA/SpD, Thick Fat, *Permafrost (+9% DMG, -7% taken)* |
| **Stormforged** | Flying | +25% Spe, +15% Atk/SpA, Drizzle, *Tempest Surge (+12% DMG)* |
| **Venomous** | Poison | +20% Atk/Spe, Sheer Force, *Toxic Fang (+10% DMG, +4% drain)* |
| **Astral** | Psychic | +25% SpA, +15% SpD, Beast Boost, *Astral Resonance (+11% DMG)* |
| **Gilded** | Steel | +15% All Stats, Clear Body, *Gilded Aura (+45% Gold)* |
| **Bloodmoon** | Dark | +25% Atk/SpA, +15% HP, Adaptability, *Crimson Harvest (+12% DMG, +10% drain)* |
| **Prismatic** | Fairy | **+20% ALL Stats**, Multiscale, *Prismatic Apex (+14% DMG, -10% taken)* |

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

- **Speed & Motion Controls:** Toggle **1x → 2x → 3x → 4x** battle speed anytime, plus **Reduced Motion** (auto-respects `prefers-reduced-motion`) and **Skip Animations** toggles.
- **Audio & Haptics:** 100% procedural 8-bit/16-bit WebAudio API SFX (Mute, Low-HP Beep, and Android vibration toggles).

---

## 🛠️ Local Development & Documentation

- **Stack:** React 19 · TypeScript 5.7 · Vite 6 (`base: './'`) · Tailwind CSS v4 · Framer Motion 12 · Vitest 3 · WebAudio API · MQTT-over-WSS & BroadcastChannel · PWA Service Worker.
- **Architecture & Audit Docs:**
  - [CHANGELOG.md](CHANGELOG.md) — Full version history through `v1.8.1`
  - [docs/ANIMATION_COVERAGE_MATRIX.md](docs/ANIMATION_COVERAGE_MATRIX.md) — 161/161 move animation table & 10-state sequence coverage matrix
  - [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) — Trust boundaries, threat model & 46-check security/engineering matrix
  - [docs/ASSET_AND_DEPENDENCY_AUDIT.md](docs/ASSET_AND_DEPENDENCY_AUDIT.md) — Per-asset permission inventory & lockfile/advisory audit
  - [docs/BACKEND_REFERENCE_ARCHITECTURE.md](docs/BACKEND_REFERENCE_ARCHITECTURE.md) — Deferred reference architecture for future accounts, cloud saves & private rooms

```bash
git clone https://github.com/Empyrios/roguemon.git
cd roguemon
npm install
npm run typecheck  # Strict TypeScript check
npm test           # Run all 81 automated unit, integrity & coverage tests
npm run dev        # Start local dev server
npm run build      # Build production static bundle to dist/
```

<div align="center">
  <br />
  <sub>Client-side fan project (zero accounts, zero trackers, zero monetization). Built for Windows, Android, and GitHub Pages.</sub>
</div>
