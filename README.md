<div align="center">

<img src="public/icons/logo.jpg" alt="Roguemon Logo" width="120" height="120" style="border-radius: 16px;" />

# ROGUEMON

**A Browser & Installable PWA Wave-Battler Roguelite — All 1,025 Pokémon (Gen 1–9), 14 Rare Custom Forms & Painted Pixel-Art Arenas**

[![Play Now](https://img.shields.io/badge/▶_PLAY_NOW-Live_on_GitHub_Pages-22c55e?style=for-the-badge)](https://empyrios.github.io/roguemon/)
[![Deploy Status](https://github.com/Empyrios/roguemon/actions/workflows/deploy.yml/badge.svg)](https://github.com/Empyrios/roguemon/actions/workflows/deploy.yml)
![React 19](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=flat-square&logo=typescript)
![PWA Ready](https://img.shields.io/badge/PWA-Windows_%26_Android-a855f7?style=flat-square)

<br />

<img src="public/backgrounds/town.jpg" alt="Pallet Town Battle Arena" width="48%" />
<img src="public/backgrounds/volcano.jpg" alt="Cinnabar Volcano Battle Arena" width="48%" />

</div>

---

## Play Online or Install as an App

- **Live Website:** https://empyrios.github.io/roguemon/
- **Windows (Chrome / Edge):** Open the site and click **Install App** on the Title Screen (or the install icon in the address bar) to run Roguemon as a standalone desktop window.
- **Android (Chrome):** Open the site and tap **Install App** (or **⋮ → Add to Home screen**) for a full-screen mobile experience with touch controls & optional haptics.
- **Windows ⇄ Android Save Sync:** Use **Save Sync** on the Title or Pause menu to export/import your `.json` save file (unlocked starters, shinies, candies, vouchers, eggs, and active run).

---

## Highlights

| Feature | Details |
| :--- | :--- |
| **All 1,025 Pokémon (Gen 1–9)** | Every generation from `#001 Bulbasaur` to `#1025 Pecharunt` bundled statically — all 27 regional starters unlocked from the start, with Generation filter tabs (`G1`–`G9`) in Starter Draft & Pokédex. |
| **14 Rare Custom Variant Forms** | **Shadow**, **Radiant**, **Crystal**, **Volcanic**, **Abyssal**, **Cyber**, **Ancient**, **Frostborn**, **Stormforged**, **Venomous**, **Astral**, **Gilded** (2x Gold), **Bloodmoon**, and ultra-rare **Prismatic** (+20% all stats) spawn randomly with custom auras, bonus typing, stat buffs, abilities, and signature moves! |
| **9 Pixel-Art Biome Arenas** | Custom 16-bit/32-bit painted pixel-art battlegrounds across 10-wave blocks: **Pallet Town → Verdant Plains → Viridian Forest → Cerulean Lake → Mt. Moon Cavern → Cinnabar Volcano → Kanto Power Plant → Shadow Abyss → Astral Space**. |
| **35+ Custom Mutator & Relic Items** | **Form Catalyst**, **Chaos Orb**, **Hidden Patch**, **Prism Mirror**, **7 Type-Shifter Cores**, **6 Nature Mints**, **5 Stat Elixirs**, **6 Coverage TMs**, plus stackable relics (**Vampiric Fang**, **Eviolite Shard**, **Crown of Greed**, **Shiny Charm**, **Multi-Lens**, **Grip Claw**, **Leftovers**). |
| **Classic (200 Waves) & Endless** | Multi-segment Boss HP shields, Rival/Gym Leader/Champion battles, PokéRogue-style Level Caps, mid-battle level-ups, Move-Learn & Evolution modals, Egg Gacha Machine, and procedural 8-bit/16-bit WebAudio SFX. |

---

## Biome Gallery

<div align="center">
  <img src="public/backgrounds/forest.jpg" alt="Viridian Forest" width="31%" />
  <img src="public/backgrounds/lake.jpg" alt="Cerulean Lake" width="31%" />
  <img src="public/backgrounds/cave.jpg" alt="Mt. Moon Cavern" width="31%" />
  <br />
  <img src="public/backgrounds/power_plant.jpg" alt="Kanto Power Plant" width="31%" />
  <img src="public/backgrounds/abyss.jpg" alt="Shadow Abyss" width="31%" />
  <img src="public/backgrounds/space.jpg" alt="Astral Space" width="31%" />
</div>

---

## Controls

| Platform | Navigation | Confirm | Back / Cancel | Inspect |
| :--- | :--- | :--- | :--- | :--- |
| **Windows (Keyboard)** | `Arrow Keys` / `WASD` | `Enter` / `Z` / `Space` | `Esc` / `X` / `Backspace` | Click `(i)` badge or sprite |
| **Android (Touch)** | Tap 2×2 Move Grid & Tabs | Tap move / item | Tap tab / `×` | Tap `(i)` badge or sprite |

---

## Local Development

```bash
npm install
npm run dev      # Start local Vite dev server
npm test         # Run headless battle & data integrity unit tests
npm run build    # Build static production bundle to dist/
```
