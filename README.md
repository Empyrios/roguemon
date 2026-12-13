# Roguemon

**Roguemon** is a browser-based, installable PWA (Progressive Web App) wave-battler roguelite inspired by PokéRogue, designed for **Windows** (desktop browser + keyboard/mouse + installable app) and **Android** (mobile portrait/landscape touch controls + full-screen home-screen PWA), with 100% free static hosting on **GitHub Pages**.

## Features
- **Gen 1–3 Data Registry (`src/data/`):** 179 species across full evolution chains, 137 moves, 45 abilities, 25 natures, official 18-type effectiveness chart, and Gen 5 animated/static sprite loading with automatic fallback.
- **10-Point Starter Draft & Meta-Progression:** Draft 1–6 starters within a 10-point budget, toggle Shiny/Ability/Nature/Gender, spend Species Candies on Cost Reductions & Passive Unlocks, and hatch Common/Rare/Epic/Legendary/Manaphy eggs in the Egg Gacha.
- **Wave & Biome Progression:** 9 biomes (`Pallet Town -> Verdant Plains -> Viridian Forest -> Cerulean Lake -> Mt. Moon Cavern -> Cinnabar Volcano -> Kanto Power Plant -> Shadow Abyss -> Astral Space`), 10-wave blocks, Boss multi-segment HP shields, Rival/Gym Leader battles, and PokéRogue-style Level Caps.
- **Turn-Based Headless Battle Engine (`src/engine/`):** Official Gen 6+ damage formula, statuses (`BRN`, `PSN`, `TOX`, `PAR`, `SLP`, `FRZ`), volatiles (`Confusion`, `Flinch`, `Leech Seed`, `Protect`), real-time move effectiveness badges, capture mechanics, and smart AI.
- **Post-Wave Shop & Stackable Held Items:** Paid Poké Mart + 3 free tiered loot cards (**Poké / Great / Ultra / Rogue / Master**) with paid Reroll and held-item transfer between party members.
- **Procedural WebAudio Retro SFX & Android Haptics:** Zero external audio files required, unlocked cleanly on first tap.
- **Cross-Device Save Sync:** Auto-saves every turn/wave locally + one-click **Export / Import `.json`** to transfer saves seamlessly between Windows and Android.

## Local Development
```bash
npm install
npm run dev
```

## Testing & Production Build
```bash
npm test
npm run build
```

## Zero-Cost GitHub Pages Deployment
1. Push this repository to GitHub with default branch `main`.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` automatically tests, builds (`base: './'`), and deploys `dist/` to GitHub Pages.

## Install as an App (PWA)
- **Windows (Chrome / Edge):** Click the **Install Roguemon** icon in the address bar.
- **Android (Chrome):** Tap the browser menu (**⋮**) → **Add to Home screen** / **Install app**.
