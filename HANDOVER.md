# Roguemon — Complete Project & Technical Handover Document

> **Purpose:** Exhaustive technical, architectural, gameplay, data, and operational handover reference for **Roguemon**, prepared for direct ingestion into **Atlas** with zero omissions.

---

## 1. Executive Summary & Project Identity

| Attribute | Value |
| :--- | :--- |
| **Project Name** | **Roguemon** (`package.json` name: `roguemon`) |
| **Version** | `1.0.0` (`"private": true`, `"type": "module"`) |
| **Genre / Concept** | Browser & Installable Progressive Web App (PWA) Wave-Battler Roguelite inspired by *PokéRogue* |
| **Live Production URL** | https://empyrios.github.io/roguemon/ |
| **Git Repository** | https://github.com/Empyrios/roguemon.git |
| **Default Branch** | `main` |
| **Local Workspace Path** | `c:\Users\Patryk\.gemini\antigravity\scratch\roguemon` |
| **Target Platforms** | Desktop Web, Windows Standalone PWA (Chrome / Edge), Android Standalone PWA (Chrome, touch + haptics), iOS Safari Web App |
| **Backend Requirement** | **None (100% Static Client-Side Architecture)** — hosted on GitHub Pages, offline-capable via Service Worker, persisted via `localStorage` + portable `.json` Save Sync |
| **Build & Test Health** | TypeScript strict mode (`0` errors), Vitest (`14/14` unit & data-integrity tests passing) |

### Core Value Proposition
Roguemon delivers a fast-paced, deterministic Pokémon wave-battler roguelite featuring:
- **All 1,025 Canonical Base Species (Generations 1–9)** from `#001 Bulbasaur` to `#1025 Pecharunt`, statically bundled in a compact ~288 KB tuple dataset (`src/data/allSpecies.json`).
- **542 Starter-Eligible Evolution Lines**, with **143 iconic starters & fan-favorites unlocked out-of-the-box** (including all 27 regional starters across Gen 1–9).
- **16 Painted Pixel-Art Biome Arenas** rotating every 10 waves, each with strict thematic wild/boss pools, custom ground aura pads, and an iconic Rival, Gym Leader, Elite Four, Wielder, or Champion encounter.
- **14 Rare Custom Variant Forms** (*Shadow, Radiant, Crystal, Volcanic, Abyssal, Cyber, Ancient, Frostborn, Stormforged, Venomous, Astral, Gilded, Bloodmoon, Prismatic*) that grant bonus typing, stat multipliers, abilities, gold multipliers, signature moves, and CSS sprite filters/auras.
- **3-Tier Custom Shiny System** (`★` Classic Shiny, `★★` Rare Custom Shiny, `★★★` Epic Custom Shiny) with deterministic per-species palette generation across all 1,025 species.
- **109 Items Across 14 Categories**, including **10 Real-Sprite Pokéballs**, **16 Stackable Enchantments** with live pulsing battle auras, **29 Custom Transformation Mutators** (Form Catalyst, Chaos Orb, 7 Type-Shifter Cores, 6 Nature Mints, 5 Stat Elixirs, 6 Coverage TMs, Ability Capsule, Hidden Patch, Prism Mirror), **18 Type Boosters**, **13 Stackable Relics/Utility Held Items**, **6 Biome-Persistent X-Items**, **3 Stackable Berries**, and **Egg Gacha Vouchers**.
- **Two Game Modes:** **Classic Mode** (200 Waves culminating in a 4-shield Boss `#384 Rayquaza` battle) and **Endless Mode** (infinite wave & level-cap scaling).
- **100% Procedural Retro Audio & Haptics:** Built-in 8-bit/16-bit WebAudio API synthesizer (`RetroAudioEngine`) with 17 distinct sound effects + Low-HP alarm, zero external audio assets, and optional Android `navigator.vibrate` haptics.

### Git Commit History (`main`)
1. `5278672` — *Initial Roguemon release (Gen 1-9, 14 custom forms, custom items, pixel-art backgrounds, PWA)*
2. `bfb3c82` — *Fix GitHub Pages deploy, upgrade README showcase, add Forms & Guide modal and PWA install button*
3. `d73356a` (`HEAD`) — *Major upgrade: 16 stackable enchants, 3-tier custom shinies, 16 biomes & backgrounds, 2D Gen 6-9 sprites, 10 real-sprite Pokeballs, wave balance, 4x speed, new logo, 120+ starters*

---

## 2. Technology Stack & External Dependencies

### Runtime Dependencies (`package.json`)
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `react` | `^19.0.0` | Core UI rendering and component state |
| `react-dom` | `^19.0.0` | DOM mounting (`ReactDOM.createRoot` in `React.StrictMode`) |
| `framer-motion` | `^12.4.7` | Sprite lunges, hit flashes, screen shake, floating damage/stat popups, Pokéball throw/shake animations, biome cross-fades, pulsing enchantment auras, and evolution transitions |
| `lucide-react` | `^0.475.0` | Crisp UI vector icons across HUDs, tabs, modals, and menus |

### Development & Build Dependencies (`package.json`)
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `typescript` | `^5.7.3` | Strict static typechecking (`ES2022`, `moduleResolution: "bundler"`, `strict: true`) |
| `vite` | `^6.1.0` | Dev server and production bundler (`base: './'`, `outDir: 'dist'`, `sourcemap: false`) |
| `@vitejs/plugin-react` | `^4.3.4` | React Fast Refresh and JSX compilation |
| `tailwindcss` | `^4.0.6` | Utility-first styling via Tailwind v4 CSS-first `@import "tailwindcss";` |
| `@tailwindcss/vite` | `^4.0.6` | Native Vite plugin for Tailwind CSS v4 |
| `vitest` | `^3.0.5` | Headless unit & data-registry integrity test runner |
| `@types/react` | `^19.0.8` | React 19 TypeScript definitions |
| `@types/react-dom` | `^19.0.3` | React DOM 19 TypeScript definitions |

### External Runtime Asset & Font Sources
- **Google Fonts (`index.html`):**
  - `Press Start 2P` (`.font-pixel-title` — retro arcade headers)
  - `Silkscreen` weights `400, 700` (`.font-pixel` — crisp pixel HUD labels, buttons, stats)
  - `Inter` weights `400, 500, 600, 700` (base body prose & descriptions)
- **Pokémon Sprite & Item CDNs (cached offline on first fetch by `public/sw.js`):**
  - **Pokémon Showdown CDN (`https://play.pokemonshowdown.com/sprites/`):**
    - `gen5/`, `gen5-shiny/`, `gen5-back/`, `gen5-back-shiny/` — crisp 2D pixel-art front & back sprites covering **all Gen 1–9 species** (used as primary for Gen 6–9 `#650–#1025` so 3D model rips are avoided, and as first fallback for Gen 1–5).
    - `https://play.pokemonshowdown.com/data/pokedex.json` — queried only by the offline Node data seeder (`scripts/seedAllPokemon.mjs`), **never** required at runtime.
  - **PokéAPI Sprites GitHub Raw (`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/`):**
    - `pokemon/versions/generation-v/black-white/animated/...` — animated Gen 5 2D pixel-art `.gif` front & back sprites (primary for Gen 1–5 `#1–#649`).
    - `pokemon/versions/generation-v/black-white/...` & `pokemon/...` — static 2D `.png` fallbacks.
    - `pokemon/versions/generation-viii/icons/{id}.png` — crisp box/party icons for `#1–#898`.
    - `items/{ball-slug}.png` — official 2D item sprites for all 10 Pokéballs.

---

## 3. Complete Repository Directory & File Inventory

```text
roguemon/
├── .github/
│   └── workflows/
│       └── deploy.yml                 # GitHub Actions CI/CD -> GitHub Pages (Node 22, test + build + deploy)
├── public/
│   ├── .nojekyll                      # Prevents GitHub Pages Jekyll filtering
│   ├── manifest.webmanifest           # Standalone PWA manifest (icons, theme colors, orientation)
│   ├── sw.js                          # Offline Service Worker ('roguemon-cache-v1')
│   ├── backgrounds/                   # 16 painted pixel-art battle arena JPEGs (~12.4 MB total)
│   │   ├── abyss.jpg                  # 701,237 B — Shadow Abyss
│   │   ├── beach.jpg                  # 714,492 B — Azure Beach
│   │   ├── cave.jpg                   # 739,715 B — Mt. Moon Cavern
│   │   ├── desert.jpg                 # 712,329 B — Scorched Desert
│   │   ├── dojo.jpg                   # 901,395 B — Crimson Dojo
│   │   ├── fairy_glade.jpg            # 872,285 B — Enchanted Glade
│   │   ├── forest.jpg                 # 831,618 B — Viridian Forest
│   │   ├── graveyard.jpg              # 786,005 B — Haunted Tower
│   │   ├── lake.jpg                   # 808,896 B — Cerulean Lake
│   │   ├── plains.jpg                 # 702,860 B — Verdant Plains
│   │   ├── power_plant.jpg            # 914,762 B — Kanto Power Plant
│   │   ├── snowfield.jpg              # 776,615 B — Glacial Tundra
│   │   ├── space.jpg                  # 775,986 B — Astral Space
│   │   ├── swamp.jpg                  # 706,304 B — Venomous Marsh
│   │   ├── town.jpg                   # 770,142 B — Pallet Town
│   │   └── volcano.jpg                # 702,409 B — Cinnabar Volcano
│   └── icons/
│       ├── icon-192.png               # 1,423 B — Maskable PWA icon (192x192) & Apple touch icon
│       ├── icon-512.png               # 5,944 B — Maskable PWA icon (512x512)
│       ├── icon.svg                   # 573 B — Scalable vector favicon & PWA icon
│       └── logo.jpg                   # 546,088 B — Roguemon crest emblem displayed on Title Screen & README
├── scripts/
│   └── seedAllPokemon.mjs             # One-time Node.js seeder generating src/data/allSpecies.json from Showdown pokedex.json
├── src/
│   ├── main.tsx                       # Entry point: mounts <App /> and registers ./sw.js Service Worker
│   ├── App.tsx                        # Top-level screen router, run state controller, modal & event queue coordinator
│   ├── index.css                      # Tailwind v4 import, pixel font classes, safe-area helpers, angled HUD clip-paths, CRT scanlines
│   ├── types/
│   │   └── pokemon.ts                 # Complete TypeScript domain model, RunState, MetaSave, SaveBundle, BattleEvent & BattleAction unions
│   ├── data/
│   │   ├── allSpecies.json            # 295,032 B — All 1,025 Gen 1–9 species stored as compact 16-element tuples
│   │   ├── species.ts                 # Tuple hydrator, SPECIES / STARTER_SPECIES registries, O(1) PARENT_MAP, 143 INITIAL_UNLOCKED_STARTERS
│   │   ├── biomes.ts                  # All 16 BiomeDefs, BIOME_ORDER, DARK_BIOMES, thematic pool builder, getBiomeForWave()
│   │   ├── customForms.ts             # All 14 Custom Variant Form definitions & weighted rollRandomCustomForm()
│   │   ├── items.ts                   # RARITY_META + all 109 ItemDefs (including 25 SHOP_ITEMS, 10 Pokéballs, 16 Enchants, 29 Mutators)
│   │   ├── moves.ts                   # All 161 MoveDefs across all 18 Pokémon types
│   │   ├── abilities.ts               # All 45 AbilityDefs + getAbility() fallback helper
│   │   ├── natures.ts                 # All 25 official NatureDefs + getNatureMultiplier() (+10% / -10%)
│   │   ├── sprites.ts                 # Multi-CDN 2D pixel-art fallback chain builder + 3-tier custom shiny CSS generator
│   │   └── typesChart.ts              # Official Gen 6+ 18-type effectiveness matrix, Tailwind TYPE_COLORS, effectiveness badge labels
│   ├── engine/
│   │   ├── prng.ts                    # Deterministic Mulberry32 SeededRng with serializable uint32 state
│   │   ├── stats.ts                   # Stat & stage math, effective typing, cubic EXP curve, level caps, enemy level scaling, held item stacks, effective speed
│   │   ├── pokemonFactory.ts          # PokemonInstance factory, learnset builder, stat recalculation, evolution, biome/wave healing
│   │   ├── runEngine.ts               # Encounter generator, wave BST balancer, new run initializer, loot roller, shop & mutator logic, wave progression
│   │   ├── battleEngine.ts            # Headless turn resolver, Gen 6+ damage engine, Boss shields, catch formula, EXP/level-ups, Enemy AI, BattleEvent emitter
│   │   └── __tests__/
│   │       └── engine.test.ts         # 14 Vitest unit & data-integrity tests covering registries, combat, shields, shop, saves, and mutators
│   ├── components/
│   │   ├── TitleScreen.tsx            # Hero screen, Continue Run card, navigation menu, audio/haptics/beep toggles, PWA install button
│   │   ├── StarterDraft.tsx           # 10-point starter draft, Gen 1–9 filters, ability/nature/gender/3-tier shiny selectors, candy upgrades
│   │   ├── BattleScreen.tsx           # Main combat arena, sequential BattleEvent animator (1x/2x/4x), angled HUDs, 2x2 move grid, Ball/Party/Run tabs, Pause overlay
│   │   ├── BattleBackdrop.tsx         # Cross-fading pixel-art biome backdrop + biome-tinted radial ground BattlePad
│   │   ├── ShopScreen.tsx             # Post-wave Poké Mart, 3-card free loot picker, reroll button, held-item transfer UI, egg hatch banner
│   │   ├── SpriteImage.tsx            # Automatic multi-CDN fallback <img> with 3-tier shiny & custom form CSS filter composition
│   │   ├── TypeBadge.tsx              # Color-coded pixel-font Pokémon type pill badge
│   │   ├── InspectModal.tsx           # PokemonInspectModal (stats, stages, shields, form, ability, passive, items, moves) & MoveInspectModal
│   │   ├── ProgressionModals.tsx      # Mid-run MoveLearnModal (4-slot move replacement) & animated EvolutionModal
│   │   ├── EggGachaModal.tsx          # 3-banner Egg Gacha machine (Shiny UP / Legendary UP / Classic Mix) + 24-slot Egg Incubator
│   │   ├── PokedexModal.tsx           # Searchable Gen 1–9 Starter Pokédex with All / Unlocked / Shiny & Gen 1–9 filters
│   │   ├── SaveBackupModal.tsx        # Cross-device Save Sync (.json file download/upload + clipboard JSON copy/paste)
│   │   └── GuideModal.tsx             # In-game reference for all 14 Custom Variant Forms, core loop, keyboard controls, and PWA installation
│   ├── hooks/
│   │   └── useKeyboardNav.ts          # Reusable desktop keyboard navigation hook (Arrows/WASD, Enter/Z/Space, Esc/X/Backspace)
│   └── services/
│       ├── storage.ts                 # localStorage persistence, default MetaSave, species seen/caught tracking, candy upgrades, Egg Gacha, JSON import/export
│       ├── audio.ts                   # 100% procedural WebAudio API 8-bit/16-bit SFX synthesizer (17 SFX + Low-HP beep loop)
│       └── haptics.ts                 # Android touch vibration patterns via navigator.vibrate
├── .gitignore                         # Ignores node_modules, dist, .DS_Store, *.local
├── index.html                         # HTML shell, mobile viewport lock, OpenGraph/Twitter meta tags, PWA manifest & Google Fonts links
├── package.json                       # Scripts and dependencies
├── package-lock.json                  # Exact locked npm dependency tree
├── tsconfig.json                      # Strict TypeScript compiler configuration
├── vite.config.ts                     # Vite build config (relative base './', React + Tailwind v4 plugins)
└── README.md                          # Public showcase documentation
```

### Production Bundle Footprint (`dist/`)
- **JavaScript Bundle (`dist/assets/index-*.js`):** ~`901 KB` uncompressed (includes React 19, Framer Motion, Lucide icons, full engine, and all 1,025 Pokémon static dataset).
- **CSS Bundle (`dist/assets/index-*.css`):** ~`77 KB` uncompressed.
- **Static Assets:** 16 background JPEGs (`~700–915 KB` each), logo & PWA icons, `manifest.webmanifest`, `sw.js`, `.nojekyll`.

---

## 4. System Architecture & State Flow

### Architectural Design Principles
1. **Strict Headless Engine Separation:** `src/engine/*` and `src/data/*` have **zero React or DOM imports**. Every battle turn, loot roll, shop transaction, and wave transition operates purely on plain TypeScript objects (`RunState`), making the entire game deterministic, serializable to JSON at any frame, and testable in Node/Vitest in `<100ms`.
2. **Immutable Clone-Mutate-Commit Pattern in React:** When the player takes an action in `App.tsx`, the current `RunState` is cloned with `structuredClone(activeRun)`, mutated deterministically by `battleEngine.ts` or `runEngine.ts` (advancing `state.rngState`), committed via `setActiveRun(cloned)` (which immediately auto-saves to `localStorage`), and accompanied by an ordered `BattleEvent[]` log.
3. **Event-Driven Sequential Animation Playback:** `BattleScreen.tsx` does not compute game rules; it consumes `pendingEvents: BattleEvent[]` sequentially inside an async queue scaled by `meta.settings.battleSpeed` (`1x` = `1.0`, `2x` = `0.52`, `4x` = `0.22`, minimum step floor `35ms`), triggering sprite motions, floating numbers, WebAudio SFX, and haptics before calling `onEventsFinished()`.

### High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Data["Static Data Layer (src/data/)"]
        JSON["allSpecies.json (1,025 Tuples)"] --> SP["species.ts (Hydrated Species & 143 Starters)"]
        BM["biomes.ts (16 Biomes & Trainers)"]
        CF["customForms.ts (14 Custom Variant Forms)"]
        IT["items.ts (109 Items, Enchants & Mutators)"]
        MV["moves.ts (161 Moves) & abilities.ts (45 Abilities)"]
        TC["typesChart.ts (18-Type Matrix) & natures.ts (25 Natures)"]
        SR["sprites.ts (2D CDN Chains & 3-Tier Shiny Palettes)"]
    end

    subgraph Engine["Deterministic Headless Engine (src/engine/)"]
        RNG["prng.ts (Mulberry32 SeededRng)"]
        ST["stats.ts & pokemonFactory.ts"]
        RE["runEngine.ts (Waves, Loot, Shop, Mutators)"]
        BE["battleEngine.ts (Turn Resolver, Damage, AI, Catch)"]
    end

    subgraph Services["Device & Persistence Services (src/services/)"]
        STR["storage.ts (localStorage, Gacha, SaveBundle JSON)"]
        AUD["audio.ts (Procedural WebAudio Synthesizer)"]
        HAP["haptics.ts (navigator.vibrate)"]
    end

    subgraph UI["React 19 Presentation Layer (src/App.tsx & src/components/)"]
        APP["App.tsx (Screen Router & State Coordinator)"]
        TS["TitleScreen & Global Modals (Gacha, Pokédex, Guide, SaveSync)"]
        SD["StarterDraft (10-pt Budget & Candy Upgrades)"]
        BS["BattleScreen (Sequential BattleEvent[] Playback)"]
        SS["ShopScreen (Poké Mart, 3-Card Loot, Item Transfer)"]
        PM["ProgressionModals (MoveLearnModal & EvolutionModal)"]
    end

    Data --> Engine
    RNG --> RE
    RNG --> BE
    ST --> RE
    ST --> BE
    APP <--> STR
    APP --> RE
    APP --> BE
    APP --> TS
    APP --> SD
    APP --> BS
    APP --> SS
    APP --> PM
    BS --> AUD
    BS --> HAP
    SR --> BS
```

### Run & Wave Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> TitleScreen
    TitleScreen --> StarterDraft: Start New Run
    TitleScreen --> BattlePhase: Continue Saved Run
    StarterDraft --> BattlePhase: Draft 1-6 Starters (<=10 pts)

    state "Active Run (screen = 'run')" as ActiveRun {
        BattlePhase --> MoveLearnModal: pendingMoveLearns > 0 (after BattleEvents finish)
        MoveLearnModal --> EvolutionModal: pendingEvolutions > 0
        MoveLearnModal --> ShopPhase: Wave Cleared / Caught
        BattlePhase --> EvolutionModal: pendingEvolutions > 0 (no pending moves)
        EvolutionModal --> MoveLearnModal: Evolution taught new move (>4 slots)
        EvolutionModal --> ShopPhase: Wave Cleared / Caught

        BattlePhase --> ShopPhase: Victory or Caught (Waves 1..199 or Endless)
        BattlePhase --> AdvanceWave: Player Fled Wild Battle
        BattlePhase --> VictoryScreen: Classic Wave 200 Cleared (+5 Vouchers)
        BattlePhase --> GameOverScreen: All Party Pokémon Fainted

        ShopPhase --> AdvanceWave: Claim 1 Free Reward OR Click Skip
        AdvanceWave --> BattlePhase: Wave + 1 (Every 10 waves: Full Heal + Biome Change + +1 Voucher + Tick Eggs)
    }

    VictoryScreen --> StarterDraft: New Run
    VictoryScreen --> TitleScreen: Return to Title
    GameOverScreen --> StarterDraft: New Run
    GameOverScreen --> TitleScreen: Return to Title
```

---

## 5. Complete Domain Model & Data Schemas (`src/types/pokemon.ts`)

### Core Enumerations & Primitives
- **`PokemonType` (18 types):** `'normal' | 'fire' | 'water' | 'electric' | 'grass' | 'ice' | 'fighting' | 'poison' | 'ground' | 'flying' | 'psychic' | 'bug' | 'rock' | 'ghost' | 'dragon' | 'dark' | 'steel' | 'fairy'`
- **`MoveCategory`:** `'physical' | 'special' | 'status'`
- **`PrimaryStatus`:** `'BRN' | 'PSN' | 'TOX' | 'PAR' | 'SLP' | 'FRZ' | null`
- **`StatKey`:** `'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe'`
- **`BattleStatKey`:** `'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'acc' | 'eva'` (clamped to `[-6, +6]`)
- **`Gender`:** `'M' | 'F' | 'N'`
- **`ShinyTier`:** `0` (Non-shiny) | `1` (`★` Classic Shiny) | `2` (`★★` Rare Custom Shiny) | `3` (`★★★` Epic Custom Shiny)
- **`CustomFormId` (14 forms):** `'shadow' | 'radiant' | 'crystal' | 'volcanic' | 'abyssal' | 'cyber' | 'ancient' | 'frostborn' | 'stormforged' | 'venomous' | 'astral' | 'gilded' | 'bloodmoon' | 'prismatic'`
- **`BiomeId` (16 biomes):** `'town' | 'plains' | 'forest' | 'lake' | 'beach' | 'desert' | 'cave' | 'swamp' | 'dojo' | 'snowfield' | 'volcano' | 'power_plant' | 'graveyard' | 'fairy_glade' | 'abyss' | 'space'`
- **`LootRarity` (5 tiers):** `'poke' | 'great' | 'ultra' | 'rogue' | 'master'`
- **`ItemCategory` (14 categories):** `'healing' | 'status' | 'revive' | 'pp' | 'ball' | 'lure' | 'held_berry' | 'held_type' | 'held_utility' | 'enchant' | 'x_item' | 'meta' | 'candy' | 'transform'`
- **`EggTier` (5 tiers):** `'common' | 'rare' | 'epic' | 'legendary' | 'manaphy'`
- **`RunMode`:** `'classic' | 'endless'`
- **`EncounterType`:** `'wild' | 'boss' | 'trainer'`
- **`RunPhase`:** `'battle' | 'shop' | 'move_learn' | 'evolve' | 'biome_transition' | 'victory' | 'gameover'` (Note: `move_learn`, `evolve`, and `biome_transition` are rendered as overlays/banners atop `battle`/`shop` driven by `pendingMoveLearns`, `pendingEvolutions`, and `biomeBanner` in `App.tsx`.)

### Key State Interfaces

#### `CompactSpeciesTuple` (`src/data/allSpecies.json` -> `src/data/species.ts`)
Each of the 1,025 entries in `allSpecies.json` is stored as a 16-element positional array for minimal bundle size (~288 KB raw / ~55 KB gzipped):
```ts
type CompactSpeciesTuple = [
  0: id: number,                                        // National Dex # (1..1025)
  1: slug: string,                                      // Showdown key (e.g. "bulbasaur", "nidoranf", "mrmime")
  2: name: string,                                      // Display name (e.g. "Bulbasaur", "Pecharunt")
  3: types: string[],                                   // 1 or 2 lowercase PokemonType strings
  4: stats: [hp, atk, def, spa, spd, spe],              // 6 base stat integers
  5: catchRate: number,                                 // 15, 45, 60, 120, or 220
  6: baseExp: number,                                   // 36..340
  7: starterCost: number,                               // 1..8 draft points
  8: isStarter: number,                                 // 1 if base form (!prevo), 0 if evolved
  9: abilities: string[],                               // 1..3 normalized ability IDs
  10: passive: string,                                  // Unlockable passive ability ID
  11: learnset: [level: number, moveId: string][],      // Sorted level-up learnset pairs
  12: evolution: [targetId: number, level: number] | null,
  13: biomes: string[],                                 // Thematic biome tags
  14: eggTier: string,                                  // 'common' | 'rare' | 'epic' | 'manaphy' | 'legendary'
  15: generation: number                                // 1..9
];
```

#### `PokemonInstance` (Runtime Pokémon in Party or Encounter)
- `uid: string` — Unique runtime identifier (`mon_<base36Timestamp>_<counter>_<4digitRng>`).
- `speciesId: number`, `nickname?: string`, `level: number`, `exp: number`, `nextLevelExp: number`.
- `hp: number`, `maxHp: number`, `stats: BaseStats`, `ivs: BaseStats`.
- `natureId: string`, `abilityId: string`, `passiveUnlocked: boolean`, `gender: Gender`.
- `shiny: boolean`, `shinyTier?: ShinyTier` (`0..3`), `customFormId?: CustomFormId`.
- `typeOverrides?: PokemonType[]` — Applied by Type-Shifter Cores (`[primary]` or `[primary, coreType]`).
- `statMultipliers?: Partial<Record<StatKey, number>>` — Applied by Stat-Mutating Elixirs (clamped `[0.5, 2.5]` per stat).
- `status: PrimaryStatus`, `sleepTurns: number`.
- `moves: MoveSlot[]` (`{ moveId, pp, maxPp }`, up to 4).
- `heldItems: HeldItemStack[]` (`{ itemId, count }`, stackable held items & enchantments).
- `statStages: StatStages` (`atk, def, spa, spd, spe, acc, eva`, each `-6..+6`, persists across waves within a biome).
- `volatiles: VolatileState` (`confusionTurns`, `flinched`, `leechSeed`, `protected`, `protectStreak`, `toxicCounter` — cleared after every wave or switch-out).
- `isBoss?: boolean`, `bossShields?: number`, `bossMaxShields?: number`.

#### `RunState` (Serializable Active Run — `localStorage['roguemon_active_run_v1']`)
- `runId: string`, `mode: 'classic' | 'endless'`, `seed: number`, `rngState: number` (Mulberry32 uint32 state).
- `wave: number` (1..200 in Classic, 1..∞ in Endless), `biomeId: BiomeId`, `biomeWave: number` (`1..10`), `levelCap: number`.
- `gold: number`, `rerollCount: number` (resets to `0` each wave).
- `party: PokemonInstance[]` (`1..6`), `activePartyIndex: number`.
- `bag: Record<string, number>` (Pokéball counts keyed by ball `itemId`).
- `xItemStages: Partial<Record<BattleStatKey, number>>` (tracks active biome X-Item stage buffs; cleared on biome transition).
- `encounter: ActiveEncounter` (`type`, `trainerName?`, `trainerTitle?`, `enemies[]`, `activeEnemyIndex`, `canCatch`, `lureActive?`, `turnCount?`).
- `phase: RunPhase`, `lootOptions: LootOption[]` (3 rolled post-wave cards).
- `pendingMoveLearns: PendingMoveLearn[]`, `pendingEvolutions: PendingEvolution[]`.
- `lureWavesRemaining: number`, `wavesCleared: number`, `pokemonCaught: number`, `startedAt: number`, `updatedAt: number`.

#### `MetaSave` & `SaveBundle` (Permanent Account Progression — `localStorage['roguemon_meta_v1']`)
- `version: 1` (`SAVE_VERSION`).
- `starters: Record<number, StarterUnlock>` (keyed by starter-eligible `speciesId`, 542 entries):
  - `speciesId`, `unlocked`, `shinyUnlocked`, `unlockedShinyTiers?: ShinyTier[]`, `candies`, `costReductions` (`0 | 1 | 2`), `passiveUnlocked`, `seen`, `caughtCount`, `unlockedAbilities: string[]`, `unlockedNatures: string[]`.
- `vouchers: number` (starts at `5` for new saves).
- `eggs: IncubatorEgg[]` (up to `24` active eggs: `{ id, tier, speciesId, wavesRemaining, totalWaves, shiny }`).
- `highestWaveClassic`, `highestWaveEndless`, `classicClears`, `totalRuns`, `totalCaught`.
- `settings`: `{ muted: boolean, volume: number (0..1, default 0.45), lowHpBeep: boolean, haptics: boolean, battleSpeed: 1 | 2 | 4 }`.
- `SaveBundle`: `{ version: number, exportedAt: number, meta: MetaSave, activeRun: RunState | null }`.

#### `BattleAction` & `BattleEvent` Unions
- **`BattleAction` (Player Inputs to `resolveBattleTurn`):**
  1. `{ type: 'MOVE'; moveIndex: number }`
  2. `{ type: 'SWITCH'; partyIndex: number }`
  3. `{ type: 'BALL'; ballId: string }`
  4. `{ type: 'RUN' }`
- **`BattleEvent` (21 Sequentially Animated Output Events):**
  `TURN_START`, `MESSAGE`, `SWITCH_IN`, `MOVE_USED`, `DAMAGE` (includes `isCrit`, `effectiveness`, `shieldBroken`, `remainingShields`), `EFFECTIVENESS`, `HEAL`, `STAT_STAGE`, `STATUS_APPLIED`, `STATUS_CLEARED`, `MISS`, `BALL_THROW`, `BALL_SHAKE`, `CAUGHT`, `BALL_BROKE_FREE`, `FAINT`, `EXP_GAIN`, `LEVEL_UP`, `EVOLVE`, `ITEM_TRIGGER`, `VICTORY`, `DEFEAT`, `FLED` (23 total union discriminants).

---

## 6. Pokédex Data Pipeline & Starter System

### Offline Seeder (`scripts/seedAllPokemon.mjs`)
Generates `src/data/allSpecies.json` from Pokémon Showdown's canonical `pokedex.json`:
1. **Species Filtering:** Keeps only canonical base species with National Dex `num` in `1..1025` and no `forme` property (`1,025` species total).
2. **Generation Mapping:**
   - **Gen 1:** `#1–151` (`151` species / `68` starter lines)
   - **Gen 2:** `#152–251` (`100` species / `54` starter lines)
   - **Gen 3:** `#252–386` (`135` species / `73` starter lines)
   - **Gen 4:** `#387–493` (`107` species / `52` starter lines)
   - **Gen 5:** `#494–649` (`156` species / `82` starter lines)
   - **Gen 6:** `#650–721` (`72` species / `37` starter lines)
   - **Gen 7:** `#722–809` (`88` species / `56` starter lines)
   - **Gen 8:** `#810–905` (`96` species / `48` starter lines)
   - **Gen 9:** `#906–1025` (`120` species / `72` starter lines)
   - **Totals:** **1,025 total species** / **542 starter-eligible base lines** (`!entry.prevo`).
3. **Final-Evolution BST & Starter Cost (`1..8` pts):**
   Recursively walks `evos` (up to depth 3) to compute `finalBst`, and checks Showdown `tags` for `Legendary`, `Mythical`, `Paradox`, or `Ultra Beast` (`isLegendary`):
   - `finalBst >= 660` → **Cost 8** (`23` starter lines)
   - `finalBst >= 600 && isLegendary` → **Cost 7** (`25` starter lines)
   - `finalBst >= 580` → **Cost 6** if `isLegendary` (`28` lines), else **Cost 5** (`15` lines, pseudo-legendaries)
   - `finalBst >= 515` → **Cost 4** (`128` starter lines)
   - `finalBst >= 460` → **Cost 3** (`233` starter lines)
   - `finalBst >= 390` → **Cost 2** (`78` starter lines)
   - `finalBst < 390` → **Cost 1** (`12` starter lines)
4. **Catch Rate & Base EXP:**
   - `isLegendary` → `15`; `bst >= 580` → `45`; `bst >= 480` → `60`; `bst >= 380` → `120`; else `220`.
   - `baseExp = clamp(36, 340, round(bst * 0.42))`.
5. **Ability Normalization & Passive Assignment:**
   - Maps Showdown abilities onto Roguemon's 45 implemented abilities, including 12 explicit signature aliases:
     - `Synchronize` → `synchronise`
     - `Pure Power` → `huge_power`
     - `Shadow Shield` → `multiscale`
     - `Teravolt` / `Turboblaze` → `mold_breaker`
     - `Desolate Land` → `drought`
     - `Primordial Sea` → `drizzle`
     - `Lightning Rod` → `volt_absorb`
     - `Storm Drain` / `Dry Skin` → `water_absorb`
     - `Full Metal Body` / `White Smoke` → `clear_body`
     - `Vital Spirit` → `insomnia`
     - `Chilling Neigh` / `As One (Glastrier)` → `moxie`
     - `Grim Neigh` / `Soul-Heart` / `Protosynthesis` / `Quark Drive` → `beast_boost`
   - Any species without a direct match receives the first entry of `TYPE_FALLBACK_ABILITY[primaryType]`, and its `passiveAbility` is assigned to the first non-duplicate ability from `TYPE_FALLBACK_ABILITY[primaryType]`.
6. **Evolution & Egg Tier Mapping:**
   - Uses `e.evos[0]` (first evolution target) with `targetEntry.evoLevel` or fallback `Lv. 20` (1st evolution) / `Lv. 36` (2nd evolution).
   - Egg Tiers across all 1,025 species (and 542 starter lines):
     - `legendary` (`isLegendary && finalBst >= 600`): `50` species (`47` starter lines)
     - `manaphy` (`isLegendary && finalBst < 600` — Mythicals, Ultra Beasts, Paradoxes): `71` species (`68` starter lines)
     - `epic` (`finalBst >= 550`): `56` species (`23` starter lines)
     - `rare` (`finalBst >= 480`): `585` species (`252` starter lines)
     - `common` (`finalBst < 480`): `263` species (`152` starter lines)
7. **Procedural Learnset Builder (`buildLearnset`):**
   - Selects Physical (`atk >= spa`) or Special (`spa > atk`) move tracks for primary and secondary types, generating up to 11 progressive level-up moves at Levels `1, 1 (utility), 6, 12, 18, 24, 30 (setup/utility), 36, 42, 48, 54, 60`.

### O(1) Evolution Line Resolution (`src/data/species.ts`)
At startup, `species.ts` builds `PARENT_MAP: Record<number, number>` mapping each `evolution.targetId` back to its pre-evolution `id`. Calling `getBaseStarterId(speciesId)` walks up `PARENT_MAP` (up to 4 steps) so catching any evolved wild/boss Pokémon (e.g., `#6 Charizard` or `#130 Gyarados`) awards Species Candies, unlocks, shiny tiers, natures, and abilities directly to its base starter (`#4 Charmander`, `#129 Magikarp`).

### Complete List of 143 Default Unlocked Starters (`INITIAL_UNLOCKED_STARTERS`)
Every new save begins with **143 unlocked starters** (each pre-seeded with `2` Species Candies, `caughtCount: 1`, `seen: true`, and 7 unlocked natures: *Hardy, Adamant, Modest, Timid, Jolly, Bold, Calm*):
- **All 27 Regional Starters (Gen 1–9):** `#1 Bulbasaur`, `#4 Charmander`, `#7 Squirtle`, `#152 Chikorita`, `#155 Cyndaquil`, `#158 Totodile`, `#252 Treecko`, `#255 Torchic`, `#258 Mudkip`, `#387 Turtwig`, `#390 Chimchar`, `#393 Piplup`, `#495 Snivy`, `#498 Tepig`, `#501 Oshawott`, `#650 Chespin`, `#653 Fennekin`, `#656 Froakie`, `#722 Rowlet`, `#725 Litten`, `#728 Popplio`, `#810 Grookey`, `#813 Scorbunny`, `#816 Sobble`, `#906 Sprigatito`, `#909 Fuecoco`, `#912 Quaxly`.
- **Gen 1 Fan Favorites (36):** `#10 Caterpie`, `#13 Weedle`, `#16 Pidgey`, `#25 Pikachu`, `#27 Sandshrew`, `#29 Nidoran-F`, `#32 Nidoran-M`, `#35 Clefairy`, `#37 Vulpix`, `#39 Jigglypuff`, `#41 Zubat`, `#43 Oddish`, `#50 Diglett`, `#52 Meowth`, `#54 Psyduck`, `#58 Growlithe`, `#60 Poliwag`, `#63 Abra`, `#66 Machop`, `#69 Bellsprout`, `#72 Tentacool`, `#74 Geodude`, `#77 Ponyta`, `#79 Slowpoke`, `#81 Magnemite`, `#90 Shellder`, `#92 Gastly`, `#95 Onix`, `#104 Cubone`, `#111 Rhyhorn`, `#116 Horsea`, `#120 Staryu`, `#123 Scyther`, `#129 Magikarp`, `#133 Eevee`, `#147 Dratini`.
- **Gen 2 Fan Favorites (14):** `#172 Pichu`, `#175 Togepi`, `#179 Mareep`, `#183 Marill`, `#194 Wooper`, `#198 Murkrow`, `#200 Misdreavus`, `#214 Heracross`, `#215 Sneasel`, `#216 Teddiursa`, `#220 Swinub`, `#228 Houndour`, `#231 Phanpy`, `#246 Larvitar`.
- **Gen 3 Fan Favorites (18):** `#263 Zigzagoon`, `#270 Lotad`, `#276 Taillow`, `#278 Wingull`, `#280 Ralts`, `#285 Shroomish`, `#304 Aron`, `#309 Electrike`, `#318 Carvanha`, `#322 Numel`, `#328 Trapinch`, `#333 Swablu`, `#349 Feebas`, `#355 Duskull`, `#361 Snorunt`, `#363 Spheal`, `#371 Bagon`, `#374 Beldum`.
- **Gen 4 Fan Favorites (9):** `#396 Starly`, `#403 Shinx`, `#418 Buizel`, `#427 Buneary`, `#436 Bronzor`, `#443 Gible`, `#447 Riolu`, `#453 Croagunk`, `#459 Snover`.
- **Gen 5 Fan Favorites (13):** `#524 Roggenrola`, `#529 Drilbur`, `#532 Timburr`, `#543 Venipede`, `#551 Sandile`, `#554 Darumaka`, `#559 Scraggy`, `#570 Zorua`, `#607 Litwick`, `#610 Axew`, `#624 Pawniard`, `#633 Deino`, `#636 Larvesta`.
- **Gen 6 Fan Favorites (6):** `#661 Fletchling`, `#674 Pancham`, `#679 Honedge`, `#696 Tyrunt`, `#698 Amaura`, `#704 Goomy`.
- **Gen 7 Fan Favorites (6):** `#736 Grubbin`, `#744 Rockruff`, `#749 Mudbray`, `#757 Salandit`, `#778 Mimikyu`, `#782 Jangmo-o`.
- **Gen 8 Fan Favorites (5):** `#821 Rookidee`, `#848 Toxel`, `#859 Impidimp`, `#872 Snom`, `#885 Dreepy`.
- **Gen 9 Fan Favorites (9):** `#921 Pawmi`, `#928 Smoliv`, `#932 Nacli`, `#935 Charcadet`, `#957 Tinkatink`, `#963 Finizen`, `#969 Glimmet`, `#971 Greavard`, `#996 Frigibax`.

---

## 7. 2D Sprite Resolution & 3-Tier Custom Shiny System (`src/data/sprites.ts`)

### Multi-CDN Fallback Chains (`<SpriteImage />`)
`SpriteImage.tsx` maintains a `urlIndex` state and advances through `[chain.primary, ...chain.fallbacks]` automatically on `onError`, guaranteeing zero broken images across all 1,025 Pokémon:
- **Gen 1–5 Battle Sprites (`speciesId <= 649`, front & back, normal & shiny):**
  1. Primary: PokéAPI Gen 5 Black/White **Animated GIF** (`.../generation-v/black-white/animated/[back/][shiny/]{id}.gif`)
  2. Fallback 1: Pokémon Showdown 2D Gen 5 PNG (`.../sprites/gen5[-back][-shiny]/{cleanSlug}.png`)
  3. Fallback 2: PokéAPI Gen 5 Black/White Static PNG
  4. Fallback 3: PokéAPI Base Static PNG
- **Gen 6–9 Battle Sprites (`speciesId >= 650`, front & back, normal & shiny):**
  1. Primary: Pokémon Showdown Smogon **2D Gen 5-style Pixel-Art PNG** (`.../sprites/gen5[-back][-shiny]/{cleanSlug}.png`) — ensures unified 2D pixel-art visuals instead of 3D model renders.
  2. Fallback 1: Pokémon Showdown 2D Gen 5 Front PNG
  3. Fallback 2: PokéAPI Base Static PNG (front/back)
  4. Fallback 3: PokéAPI Base Front Static PNG
- **Party / Mini Icons (`variant="icon"`):**
  1. Primary: PokéAPI Gen 8 Box Icon (`.../generation-viii/icons/{id}.png`) for non-shiny `#1–898`; Showdown `gen5` / `gen5-shiny` PNG for shinies or `#899–1025`.
  2. Fallbacks: Showdown `gen5[-shiny]` PNG → PokéAPI Base Static PNG.

### 3-Tier Custom Shiny System
- **Spawn Odds (`generateEncounter`):**
  - `charmMult = 1 + shinyCharmStacks * 0.85`
  - Wild Shiny Chance: `min(0.28, (lureActive ? 1/42 : 1/96) * charmMult)`
  - Boss Shiny Chance: `wildShinyChance * 1.5` (up to `42%` when wild is at `28%` cap)
  - Trainer Pokémon Shiny Chance: fixed `1/256`
- **Tier Distribution (`rollShinyTier` given shiny hit):**
  - **Tier 1 (`★` Classic Shiny — `58%` of shinies, `r >= 0.42`):** Uses official shiny base sprite + `drop-shadow(0 0 6px rgba(250, 204, 21, 0.7))` (`text-amber-300`).
  - **Tier 2 (`★★` Rare Custom Shiny — `30%` of shinies, `0.12 <= r < 0.42`):** Uses shiny base sprite + deterministic per-species sapphire/emerald/teal/cyan recolor:
    - `hue = 95 + ((speciesId * 37) % 110)` (`95°..205°`)
    - CSS Filter: `hue-rotate(${hue}deg) saturate(1.55) brightness(1.06) drop-shadow(0 0 8px rgba(56, 189, 248, 0.85))` (`text-sky-300`).
  - **Tier 3 (`★★★` Epic Custom Shiny — `12%` of shinies, `r < 0.12`):** Uses shiny base sprite + deterministic per-species obsidian/crimson/amethyst/solar recolor:
    - `hue = 225 + ((speciesId * 53) % 120)` (`225°..345°`)
    - CSS Filter: `hue-rotate(${hue}deg) saturate(1.9) contrast(1.22) brightness(1.05) drop-shadow(0 0 10px rgba(244, 63, 94, 0.95))` (`text-rose-400`).
- **Gameplay Benefit:** Every Shiny Pokémon in the player's party grants **+1 Luck Boost** to post-wave loot rarity rolls (up to `+4` total cap), and catching a shiny awards `5` base Species Candies (instead of `2` wild / `3` boss) and permanently unlocks that `ShinyTier` in Starter Draft! Note: In Starter Draft, once a starter is unlocked, the player can also cycle the Shiny preview/selection button across `OFF → ★ → ★★ → ★★★`.

---

## 8. All 16 Biomes, Wave Balance & Boss/Trainer Schedule (`src/data/biomes.ts`)

### 10-Wave Biome Block Cycle
- Waves are grouped into 10-wave biome blocks: `blockIndex = floor((wave - 1) / 10)`, `biomeId = BIOME_ORDER[blockIndex % 16]`, `biomeWave = ((wave - 1) % 10) + 1`.
- **Within a Biome (Waves `1..9` → `2..10`):** HP, PP, primary status conditions, held items, and stat stages (including X-Item boosts) **persist** between waves; only battle volatiles (`confusion`, `flinch`, `leechSeed`, `protect`, `toxicCounter`) reset.
- **On Biome Transition (`biomeWave === 1`, i.e., entering Waves 11, 21, 31, ...):** Entire party receives a **100% Full Heal** (HP, PP, fainted Pokémon revived to full HP, status cleared, stat stages & `xItemStages` reset to `0`), an emerald toast banner displays, `+1 Egg Voucher` is awarded for clearing Wave 10, and incubating eggs tick down (note: eggs tick after **every** cleared wave in `proceedAfterWaveCleared`).
- **Wave 10 Boss vs. Trainer Alternation (`generateEncounter`):**
  - Even `blockNum` (`0, 2, 4, ...` → Waves **10, 30, 50, 70, 90, 110, 130, 150, 170, 190**) = **Trainer Battle** (Rival / Gym Leader / Elite Four / Champion / Wielder). Cannot catch (`canCatch: false`) and cannot flee. Team size scales by wave: `2` Pokémon at Wave 10, else `min(trainerTeam.length, 3 + floor(blockNum / 3))`. The trainer's final (ace) Pokémon is `level + 1` (others `level - 1`, min 4) and has an `18%` chance to spawn with a **Custom Variant Form**!
  - Odd `blockNum` (`1, 3, 5, ...` → Waves **20, 40, 60, 80, 100, 120, 140, 160, 180**) **AND Wave 200** = **Multi-Shield Biome Boss** (`1.45x` Max HP, `canCatch: true` once all shields are broken). Wave 200 always spawns **Boss `#384 Rayquaza`** with **4 Boss Shields**!

### Complete 16-Biome Reference Table

| Order | Biome ID | Arena Name | Dark Biome? | Wave Block(s) in Classic (1–200) | Background Asset | Thematic Pool Rule (Primary / Secondary / Legendaries) | Wild / Boss Pool Size | Wave-10 Trainer & Full Roster |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| **0** | `town` | **Pallet Town** | No | W1–10 (Trainer), W161–170 (Trainer) | `town.jpg` | Starter-eligible `BST <= 345` (`normal, flying, bug, grass, electric`); Bosses: 27 regional starters + Pikachu + Eevee | 114 / 29 | **Rival Blue:** `#16 Pidgey`, `#133 Eevee`, `#4 Charmander` |
| **1** | `plains` | **Verdant Plains** | No | W11–20 (Boss), W171–180 (Boss) | `plains.jpg` | Primary: `normal, flying`; Secondary: `normal` (No Legends) | 135 / 78 | **Gym Leader Whitney:** `#35 Clefairy`, `#241 Miltank`, `#143 Snorlax` |
| **2** | `forest` | **Viridian Forest** | No | W21–30 (Trainer), W181–190 (Trainer) | `forest.jpg` | Primary: `grass, bug`; Secondary: `grass` (No Legends) | 198 / 102 | **Gym Leader Erika:** `#45 Vileplume`, `#286 Breloom`, `#724 Decidueye`, `#908 Meowscarada` |
| **3** | `beach` | **Azure Beach** | No | W31–40 (Boss), W191–200 (**Final Boss W200 Rayquaza**) | `beach.jpg` | Primary: `water`; Secondary: `flying, ground` (No Legends) | 233 / 131 | **Gym Leader Marlon:** `#279 Pelipper`, `#565 Carracosta`, `#768 Golisopod`, `#964 Palafin` |
| **4** | `lake` | **Cerulean Lake** | No | W41–50 (Trainer) | `lake.jpg` | Primary: `water`; Secondary: `water, ice` (No Legends) | 158 / 86 | **Gym Leader Misty:** `#121 Starmie`, `#130 Gyarados`, `#658 Greninja`, `#350 Milotic` |
| **5** | `swamp` | **Venomous Marsh** | **Yes** | W51–60 (Boss) | `swamp.jpg` | Primary: `poison`; Secondary: `poison, bug` (No Legends) | 89 / 46 | **Elite Four Koga:** `#169 Crobat`, `#454 Toxicroak`, `#758 Salazzle`, `#980 Clodsire` |
| **6** | `desert` | **Scorched Desert** | No | W61–70 (Trainer) | `desert.jpg` | Primary: `ground`; Secondary: `ground, rock` (No Legends) | 84 / 50 | **Gym Leader Clay:** `#530 Excadrill`, `#553 Krookodile`, `#330 Flygon`, `#445 Garchomp` |
| **7** | `cave` | **Mt. Moon Cavern** | **Yes** | W71–80 (Boss) | `cave.jpg` | Primary: `rock`; Secondary: `rock, steel` (No Legends) | 91 / 57 | **Gym Leader Brock:** `#208 Steelix`, `#306 Aggron`, `#248 Tyranitar`, `#934 Garganacl` |
| **8** | `dojo` | **Crimson Dojo** | No | W81–90 (Trainer) | `dojo.jpg` | Primary: `fighting`; Secondary: `fighting` (No Legends) | 64 / 42 | **Gym Leader Bea:** `#68 Machamp`, `#448 Lucario`, `#701 Hawlucha`, `#979 Annihilape` |
| **9** | `snowfield` | **Glacial Tundra** | No | W91–100 (Boss) | `snowfield.jpg` | Primary: `ice`; Secondary: `ice` (No Legends) | 43 / 28 | **Gym Leader Grusha:** `#461 Weavile`, `#473 Mamoswine`, `#873 Frosmoth`, `#998 Baxcalibur` |
| **10** | `volcano` | **Cinnabar Volcano** | No | W101–110 (Trainer) | `volcano.jpg` | Primary: `fire`; Secondary: `fire, dragon` (**Legends Allowed**) | 112 / 70 | **Champion Leon:** `#6 Charizard`, `#815 Cinderace`, `#937 Ceruledge`, `#911 Skeledirge` |
| **11** | `power_plant` | **Kanto Power Plant** | No | W111–120 (Boss) | `power_plant.jpg` | Primary: `electric, steel`; Secondary: `electric, steel` (**Legends Allowed**) | 130 / 94 | **Gym Leader Iono:** `#26 Raichu`, `#462 Magnezone`, `#849 Toxtricity`, `#1000 Gholdengo` |
| **12** | `graveyard` | **Haunted Tower** | **Yes** | W121–130 (Trainer) | `graveyard.jpg` | Primary: `ghost`; Secondary: `ghost, dark` (No Legends) | 79 / 53 | **Gym Leader Morty:** `#94 Gengar`, `#609 Chandelure`, `#778 Mimikyu`, `#887 Dragapult` |
| **13** | `fairy_glade` | **Enchanted Glade** | No | W131–140 (Boss) | `fairy_glade.jpg` | Primary: `fairy`; Secondary: `fairy, psychic` (No Legends) | 91 / 56 | **Champion Diantha:** `#282 Gardevoir`, `#468 Togekiss`, `#700 Sylveon`, `#959 Tinkaton` |
| **14** | `abyss` | **Shadow Abyss** | **Yes** | W141–150 (Trainer) | `abyss.jpg` | Primary: `dark, ghost`; Secondary: `dark, dragon` (**Legends Allowed**) | 131 / 93 | **Wielder Volo:** `#442 Spiritomb`, `#635 Hydreigon`, `#983 Kingambit`, `#487 Giratina` |
| **15** | `space` | **Astral Space** | **Yes** | W151–160 (Boss) | `space.jpg` | Primary: `psychic, dragon`; Secondary: `psychic, dragon` (**Legends Allowed**) | 170 / 116 | **Champion Steven:** `#376 Metagross`, `#373 Salamence`, `#791 Solgaleo`, `#890 Eternatus`, `#384 Rayquaza` |

*(Note: Because Trainer vs. Boss alternates on `blockNum % 2 === 0`, odd-ordered biomes fight their Boss in Cycle 1 [Waves 1–160] and would fight their Trainer in Cycle 2+ in Endless Mode at Waves 180, 200+, etc.)*

### Wave-Balanced Spawn Filtering (`filterPoolByWaveBalance`)
To prevent early waves from spawning fully-evolved apex threats, `runEngine.ts` filters every biome's wild and boss pool by wave bracket (with a `+60 BST` relaxed fallback if a pool subset is empty):
- **Waves 1–10:** Wild `BST <= 355` (unevolved `isStarterEligible` only) · Boss `BST <= 410`
- **Waves 11–20:** Wild `BST <= 415` (unevolved `isStarterEligible` only) · Boss `BST <= 465`
- **Waves 21–35:** Wild `BST <= 480` · Boss `BST <= 525`
- **Waves 36–55:** Wild `BST <= 545` · Boss `BST <= 580`
- **Waves 56+:** Uncapped (`BST <= 999` — full evolutions & Legendaries).
- **Lure Rare-Spawn Bonus:** When a Lure is active on standard waves (`1..9`), there is a `22%` chance to sample from `biome.bossPool` (still filtered by `filterPoolByWaveBalance`) instead of `biome.wildPool`.

---

## 9. All 14 Custom Variant Forms (`src/data/customForms.ts`)

### Form Spawn Mechanics
- **Wild Spawn Chance:** `min(0.35, (lureActive ? 0.10 : 0.06) * (1 + shinyCharmStacks * 0.85))`
- **Boss Spawn Chance:** `min(0.45, (lureActive ? 0.22 : 0.14) * (1 + shinyCharmStacks * 0.85))`
- **Trainer Ace Spawn Chance:** `18%` on a Trainer's final Pokémon.
- **Player Mutation:** Apply **Form Catalyst** (`1,200G` in Poké Mart or Rogue-tier loot drop) to mutate any party Pokémon into a weighted-random Custom Variant Form immediately.
- **Mechanical Effects of a Custom Form:**
  1. Prefixes display name (e.g., `Bloodmoon Charizard`, `Prismatic Rayquaza`) and renders a styled HUD badge.
  2. Adds/replaces secondary typing with `addedType` (unless already that type or overridden by a Type-Shifter Core).
  3. Multiplies all 6 calculated stats (`hp, atk, def, spa, spd, spe`) by `statMults`.
  4. Teaches `bonusMoveId` (appends to moveset if `< 4` moves; replaces 4th move on newly spawned wild/boss Pokémon; queues `MoveLearnModal` when applied via `Form Catalyst` on a 4-move party Pokémon).
  5. Grants `bonusAbilityId` **concurrently** alongside the Pokémon's primary ability and passive ability (`hasAbility()` checks all three!).
  6. Multiplies battle gold drop if `goldMultiplier` is present when defeated as an enemy (`2.0x` Gilded, `1.5x` Prismatic).
  7. Applies custom CSS `spriteFilter` + glowing `drop-shadow` in `auraColor`.

### Complete 14 Custom Variant Forms Table (Total Rarity Weight = `135`)

| Form ID | Name & Badge | Weight (%) | Added Type | HP | ATK | DEF | SPA | SPD | SPE | Signature Move | Bonus Ability | Gold Mult | Aura Color |
| :--- | :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- | :---: | :--- |
| `shadow` | **Shadow** (`SHADOW`) | 14 (10.4%) | `dark` | 1.00x | 1.20x | 0.90x | 1.20x | 0.95x | 1.10x | `night_slash` | `moxie` | 1.0x | Purple (`rgba(147,51,234,0.75)`) |
| `radiant` | **Radiant** (`RADIANT`) | 12 (8.9%) | `fairy` | 1.05x | 1.00x | 1.05x | 1.15x | 1.15x | 1.15x | `moonblast` | `magic_guard` | 1.0x | Gold-Yellow (`rgba(253,224,71,0.75)`) |
| `crystal` | **Crystal** (`CRYSTAL`) | 12 (8.9%) | `rock` | 1.10x | 1.00x | 1.25x | 1.05x | 1.25x | 0.95x | `power_gem` | `sturdy` | 1.0x | Sky Cyan (`rgba(56,189,248,0.75)`) |
| `volcanic` | **Volcanic** (`VOLCANIC`) | 12 (8.9%) | `fire` | 1.05x | 1.20x | 1.00x | 1.20x | 1.00x | 1.05x | `flamethrower` | `drought` | 1.0x | Magma Orange (`rgba(249,115,22,0.8)`) |
| `abyssal` | **Abyssal** (`ABYSSAL`) | 11 (8.1%) | `ghost` | 1.00x | 1.05x | 0.95x | 1.20x | 1.10x | 1.20x | `shadow_ball` | `levitate` | 1.0x | Indigo (`rgba(99,102,241,0.8)`) |
| `cyber` | **Cyber** (`CYBER`) | 11 (8.1%) | `electric` | 1.00x | 1.05x | 1.05x | 1.20x | 1.05x | 1.20x | `thunderbolt` | `speed_boost` | 1.0x | Neon Cyan (`rgba(34,211,238,0.85)`) |
| `frostborn` | **Frostborn** (`FROSTBORN`) | 11 (8.1%) | `ice` | 1.05x | 1.05x | 1.15x | 1.15x | 1.15x | 1.05x | `ice_beam` | `thick_fat` | 1.0x | Ice Blue (`rgba(125,211,252,0.85)`) |
| `ancient` | **Ancient** (`ANCIENT`) | 10 (7.4%) | `dragon` | 1.20x | 1.20x | 1.10x | 1.05x | 1.05x | 0.95x | `dragon_claw` | `mold_breaker` | 1.0x | Amber (`rgba(217,119,6,0.8)`) |
| `stormforged` | **Stormforged** (`STORM`) | 10 (7.4%) | `flying` | 1.00x | 1.15x | 0.95x | 1.15x | 1.00x | 1.25x | `hurricane` | `drizzle` | 1.0x | Tempest Blue (`rgba(96,165,250,0.8)`) |
| `venomous` | **Venomous** (`VENOM`) | 10 (7.4%) | `poison` | 1.00x | 1.20x | 1.00x | 1.15x | 1.00x | 1.20x | `sludge_bomb` | `sheer_force` | 1.0x | Toxic Lime (`rgba(132,204,22,0.8)`) |
| `astral` | **Astral** (`ASTRAL`) | 8 (5.9%) | `psychic` | 1.05x | 1.00x | 1.05x | 1.25x | 1.15x | 1.15x | `psystrike` | `beast_boost` | 1.0x | Fuchsia (`rgba(232,121,249,0.85)`) |
| `gilded` | **Gilded** (`GILDED`) | 6 (4.4%) | `steel` | 1.15x | 1.15x | 1.15x | 1.15x | 1.15x | 1.15x | `flash_cannon` | `clear_body` | **2.0x** | 24k Gold (`rgba(250,204,21,0.9)`) |
| `bloodmoon` | **Bloodmoon** (`BLOODMOON`) | 5 (3.7%) | `dark` | 1.15x | 1.25x | 1.05x | 1.25x | 1.05x | 1.10x | `dark_pulse` | `adaptability` | 1.0x | Crimson (`rgba(225,29,72,0.9)`) |
| `prismatic` | **Prismatic** (`PRISMATIC`) | 3 (2.2%) | `fairy` | **1.20x** | **1.20x** | **1.20x** | **1.20x** | **1.20x** | **1.20x** | `dazzling_gleam` | `multiscale` | **1.5x** | Prism Pink (`rgba(244,114,182,0.95)`) |

---

## 10. Complete Catalog of All 109 Items, Relics, Enchantments & Mutators (`src/data/items.ts`)

### Loot Rarity Tiers & Post-Wave Roll Formula (`rollPostWaveLoot`)
After clearing or catching a wave, 3 distinct items are rolled from eligible categories (`held_berry`, `held_type`, `held_utility`, `enchant`, `x_item`, `candy`, `meta`, `ball`, `transform` — i.e., 99 items in the free loot pool; the 10 healing/status/PP/revive/lure consumables are Poké Mart exclusives).
- `luckBoost = min(4, shinyPartyMembers + (lureWavesRemaining > 0 ? 1 : 0) + (biomeWave === 10 ? 2 : 0))`
- Tier weights as `luckBoost` (`0..4`) increases:
  - **POKÉ (`poke`):** `max(20, 50 - 8 * luckBoost)` (Base `50`) — `14` items
  - **GREAT (`great`):** `28 + 2 * luckBoost` (Base `28`) — `39` items
  - **ULTRA (`ultra`):** `14 + 3 * luckBoost` (Base `14`) — `36` items
  - **ROGUE (`rogue`):** `6 + 2 * luckBoost` (Base `6`) — `15` items
  - **MASTER (`master`):** `2 + 1 * luckBoost` (Base `2`) — `5` items
- Ball bundle quantities when rolled in free loot: `poke_ball` = `5x`, `great_ball` = `3x`, `master_ball` = `1x`, all other specialty/ultra balls = `2x`.
- **Shop Reroll Cost:** `floor((100 + wave * 15) * 1.6^rerollCount)` Gold.

### 10.1 Poké Mart Consumables (`10` items — All in `SHOP_ITEMS`)
| ID | Name | Category | Rarity | Shop Price | Effect |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `potion` | Potion | `healing` | `poke` | `120G` | Restores `25` HP to target living Pokémon |
| `super_potion` | Super Potion | `healing` | `poke` | `280G` | Restores `65` HP to target living Pokémon |
| `hyper_potion` | Hyper Potion | `healing` | `great` | `550G` | Restores `160` HP to target living Pokémon |
| `max_potion` | Max Potion | `healing` | `ultra` | `950G` | Restores `100%` HP to target living Pokémon |
| `full_heal` | Full Heal | `status` | `poke` | `220G` | Cures primary status condition & resets sleep counter |
| `ether` | Ether | `pp` | `great` | `350G` | Restores `10` PP to **all** moves of target Pokémon |
| `max_ether` | Max Ether | `pp` | `ultra` | `700G` | Restores `99` (full) PP to **all** moves of target Pokémon |
| `revive` | Revive | `revive` | `great` | `650G` | Revives fainted Pokémon with `50%` Max HP |
| `max_revive` | Max Revive | `revive` | `ultra` | `1400G` | Revives fainted Pokémon with `100%` Max HP |
| `lure` | Lure | `lure` | `poke` | `300G` | Adds `+5` waves to `lureWavesRemaining` (boosts shiny odds to `1/42`, variant forms, `22%` boss-pool wild spawns, `+1` loot luck) |

### 10.2 All 10 Real-Sprite Pokéballs (`ball` — 9 purchasable in `SHOP_ITEMS`, all 10 in Loot Pool)
All 10 balls render authentic PokéAPI item PNG sprites (`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/{slug}.png`), and only balls with `count > 0` in `run.bag` appear in the Battle `Ball` tab:
| ID | Name | Rarity | Shop Price | Catch Multiplier & Special Bonus |
| :--- | :--- | :--- | :---: | :--- |
| `poke_ball` | Poké Ball | `poke` | `150G` | `1.0x` catch rate (`5x` in starting bag; `5x` per loot card) |
| `premier_ball` | Premier Ball | `poke` | `220G` | `1.25x` catch rate + **`+1` bonus Species Candy** on catch |
| `great_ball` | Great Ball | `great` | `380G` | `1.5x` catch rate (`1x` in starting bag; `3x` per loot card) |
| `net_ball` | Net Ball | `great` | `480G` | **`3.5x`** if target's effective types include `water` or `bug`, else `1.2x` |
| `dusk_ball` | Dusk Ball | `great` | `520G` | **`3.2x`** in `DARK_BIOMES` (`cave, swamp, graveyard, abyss, space`), else `1.2x` |
| `quick_ball` | Quick Ball | `great` | `550G` | **`4.0x`** when thrown on Turn 1 (`turnCount <= 1`), else `1.0x` (`1x` in starting bag) |
| `timer_ball` | Timer Ball | `great` | `550G` | `min(4.0, 1.0 + turnCount * 0.4)` (reaches `4.0x` cap at Turn 8+) |
| `luxury_ball` | Luxury Ball | `ultra` | `650G` | `1.5x` catch rate + **`+2` bonus Species Candies** on catch |
| `ultra_ball` | Ultra Ball | `ultra` | `750G` | `2.2x` catch rate |
| `master_ball` | Master Ball | `master` | *(Loot only)* | `255x` (`100%` guaranteed catch on any wild Pokémon or shield-broken Boss) |

### 10.3 Stackable Held Berries (`held_berry` — `3` items, consumed 1 stack on trigger)
| ID | Name | Rarity | Max Stack | Trigger & Effect |
| :--- | :--- | :--- | :---: | :--- |
| `sitrus_berry` | Sitrus Berry | `poke` | `3` | Auto-heals `25%` Max HP whenever HP drops to `<= 50%` Max HP |
| `lum_berry` | Lum Berry | `great` | `3` | Auto-cures any primary status condition or confusion immediately |
| `leppa_berry` | Leppa Berry | `poke` | `3` | Auto-restores `10` PP to a move the instant its PP hits `0` |

### 10.4 Stackable Utility & Custom Relic Held Items (`held_utility` — `13` items, transferable between party members in Shop)
| ID | Name | Rarity | Max Stack | Exact Mechanical Formula |
| :--- | :--- | :--- | :---: | :--- |
| `exp_share` | Exp. Share | `great` | `5` | Party-wide: raises inactive living party EXP share from `35%` by `+20%` per stack (`min(100%, 35% + 20% * stacks)` — reaches `100%` at 4 stacks) |
| `lucky_egg` | Lucky Egg | `ultra` | `5` | Holder gains `+40%` EXP per stack (`1 + 0.4 * stacks`, up to `3.0x`) |
| `leftovers` | Leftovers | `rogue` | `4` | End of turn: restores `1/16` (`6.25%`) Max HP per stack (up to `25%`/turn) |
| `shell_bell` | Shell Bell | `ultra` | `3` | On damaging attack: heals `12.5%` of total damage dealt per stack |
| `multi_lens` | Multi-Lens | `master` | `2` | Adds `+1` bonus hit per stack to every damaging move (bonus hits use `0.45x` move power scale; each hit can break a separate Boss Shield!) |
| `grip_claw` | Grip Claw | `rogue` | `3` | Player on-hit: `+10%` chance per stack (combined with Midas Touch, capped `75%`) to burst `40 + wave * 10` bonus Gold |
| `scope_lens` | Scope Lens | `ultra` | `3` | Adds `+1` Critical Hit stage per stack |
| `focus_band` | Focus Band | `rogue` | `3` | `15%` chance per stack (capped `60%`, `min(0.6, 0.15 * stacks)`) to survive a fatal hit at `1` HP |
| `quick_claw` | Quick Claw | `ultra` | `3` | `15%` chance per stack (capped `45%`) to move first within the same priority bracket |
| `vampiric_fang` | Vampiric Fang | `rogue` | `3` | Custom Relic: drains `+18%` of total damage dealt as HP per stack (stacks additively with Shell Bell & Blood Siphon) |
| `eviolite_shard` | Eviolite Shard | `ultra` | `3` | Custom Relic: boosts `Def` & `Sp. Def` by `+30%` per stack (`1 + 0.3 * stacks`) if holder's species still has an `evolution` |
| `crown_of_greed` | Crown of Greed | `ultra` | `4` | Custom Relic (Party-wide sum): increases post-battle victory Gold by `+40%` per stack |
| `shiny_charm` | Shiny Charm | `rogue` | `3` | Custom Relic (Party-wide sum): multiplies wild/boss Shiny & Custom Form spawn odds by `1 + 0.85 * stacks` |

### 10.5 Stackable Type Boosters (`held_type` — `18` items, `+20%` move power per stack, Max Stack `5` = `2.0x` power)
All 18 items are `great` rarity except `dragon_fang` (`ultra`):
`silk_scarf` (Normal), `charcoal` (Fire), `mystic_water` (Water), `miracle_seed` (Grass), `magnet` (Electric), `never_melt_ice` (Ice), `black_belt` (Fighting), `poison_barb` (Poison), `soft_sand` (Ground), `sharp_beak` (Flying), `twisted_spoon` (Psychic), `silver_powder` (Bug), `hard_stone` (Rock), `spell_tag` (Ghost), `dragon_fang` (Dragon, `ultra`), `black_glasses` (Dark), `metal_coat` (Steel), `fairy_feather` (Fairy).

### 10.6 Biome-Persistent X-Items (`x_item` — `6` items, all `poke` rarity)
Applies `+1` stat stage immediately to **all current party Pokémon** (clamped `+6`), lasting until the next 10-wave biome transition:
`x_attack` (`atk`), `x_defense` (`def`), `x_sp_atk` (`spa`), `x_sp_def` (`spd`), `x_speed` (`spe`), `x_accuracy` (`acc`).

### 10.7 Candy & Egg Gacha Vouchers (`4` items)
- `rare_candy` (`candy`, `ultra`): Instantly levels target Pokémon `+1` (blocked if `mon.level >= state.levelCap`), triggering new learnset moves and queuing evolutions if thresholds are met.
- `egg_voucher` (`meta`, `ultra`): Immediately adds `+1` Egg Voucher to permanent `MetaSave`.
- `egg_voucher_plus` (`meta`, `rogue`): Immediately adds `+3` Egg Vouchers to permanent `MetaSave`.
- `egg_voucher_premium` (`meta`, `master`): Immediately adds `+5` Egg Vouchers to permanent `MetaSave`.

### 10.8 All 16 Stackable Enchantments (`enchant` — Equippable Held Runes with Pulsing Battle Auras)
Equipped onto specific Pokémon (transferable in Shop). In battle, the active Pokémon's primary enchantment renders an animated pulsing radial aura behind its sprite plus a rune badge strip (`icon + tag/stack`) beneath it:

| ID | Name | Tag | Rarity | Max | Exact Combat Mechanics & Caps |
| :--- | :--- | :---: | :--- | :---: | :--- |
| `enchant_solar_ember` | Solar Ember | `EMBER` | `great` | `5` | `+15%` Fire move damage/stack; on-hit `12%/stack` (cap `60%`) chance to inflict `BRN` |
| `enchant_frostbite` | Frostbite Rune | `FROST` | `great` | `5` | `+15%` Ice move damage/stack; on-hit `10%/stack` (cap `50%`) proc: `45%` chance to `FRZ` (if valid), else lowers foe `SPE -1` |
| `enchant_storm_coil` | Storm Coil | `STORM` | `great` | `5` | `+12%` Effective Speed/stack; on-hit `12%/stack` (cap `60%`) chance to inflict `PAR` |
| `enchant_venom_core` | Venom Sigil | `VENOM` | `great` | `5` | `+15%` damage/stack vs statused foes; on-hit `15%/stack` (cap `65%`) chance to inflict `PSN` |
| `enchant_thorns` | Thorns Mantle | `THORNS` | `great` | `5` | When hit by a physical move (and surviving), reflects `15% * stacks` of total damage back at attacker |
| `enchant_aegis` | Aegis Barrier | `AEGIS` | `ultra` | `4` | Multiplies incoming damage by `max(0.55, 1 - 0.10 * stacks)` (`-10%`/stack, up to `-40%` at 4 stacks) |
| `enchant_executioner` | Executioner's Edge | `EXEC` | `ultra` | `5` | `+22%` bonus damage/stack against defenders at `<= 40%` Max HP |
| `enchant_arcane_echo` | Arcane Echo | `ECHO` | `rogue` | `4` | `18%` chance/stack (cap `75%`) per attack to fire `+1` bonus strike (at `0.45x` bonus-hit power scale) |
| `enchant_berserker` | Berserker Crest | `RAGE` | `ultra` | `5` | Multiplies damage by `1 + missingHpRatio * stacks * 0.35` (up to `+35%`/stack at low HP) |
| `enchant_chrono` | Chrono Feather | `HASTE` | `ultra` | `4` | `+15%` Effective Speed/stack & reduces incoming move accuracy by `7%`/stack (`acc *= max(0.65, 1 - 0.07 * stacks)`) |
| `enchant_soul_harvest` | Soul Harvest | `SOUL` | `rogue` | `4` | On enemy KO: heals `15% * stacks` Max HP and raises highest offensive stat (`atk` or `spa`) by `+1` stage |
| `enchant_titan_heart` | Titan Heart | `TITAN` | `ultra` | `5` | End of turn: restores `6% * stacks` Max HP (combines additively with Leftovers) |
| `enchant_crit_prism` | Crit Prism | `CRIT` | `ultra` | `4` | `+1` Crit Stage/stack AND adds `+0.20 * stacks` to Critical Hit damage multiplier (`1.5 + 0.2*stacks`, or `2.25 + 0.2*stacks` with Sniper) |
| `enchant_chaos_sigil` | Chaos Sigil | `CHAOS` | `master` | `3` | `+12%` all move damage/stack AND grants `+1` stage to a random stat (`atk/def/spa/spd/spe`) at the end of every turn |
| `enchant_siphon_fang` | Blood Siphon | `SIPHON` | `rogue` | `4` | Drains `+15%` of total damage dealt as HP per stack |
| `enchant_midas_touch` | Midas Touch | `MIDAS` | `ultra` | `5` | Party-wide `+35%` post-battle victory Gold/stack + player on-hit `12%/stack` (cap `75%` with Grip Claw) to burst `40 + wave * 10` Gold |

### 10.9 All 29 Custom Transformation / Mutator Items (`transform` — Applied via `applyTransformItem`)
6 of these are also directly purchasable in the Poké Mart (`form_catalyst` `1200G`, `ability_capsule` `500G`, and 4 Nature Mints `adamant_mint`, `modest_mint`, `jolly_mint`, `timid_mint` at `450G` each):
1. **Form, Ability & Shiny Mutators (`5` items):**
   - `form_catalyst` (`rogue`, `1200G` in Shop): Mutates target into a weighted-random **Custom Variant Form**, recalculates stats, and teaches/queues its signature move.
   - `chaos_orb` (`master`): Replaces `abilityId` with a random Mythic Ability different from current ability, chosen uniformly from the 10-ability pool: `huge_power`, `speed_boost`, `adaptability`, `multiscale`, `beast_boost`, `moxie`, `magic_guard`, `regenerator`, `sheer_force`, `technician`.
   - `ability_capsule` (`great`, `500G` in Shop): Cycles target through its natural `sp.abilities` array (fails gracefully without deducting gold if species only has 1 ability).
   - `hidden_patch` (`rogue`): Unlocks `mon.passiveUnlocked = true` for the remainder of the run.
   - `prism_mirror` (`ultra`): Turns a non-shiny Pokémon Shiny (`mon.shiny = true`) for the remainder of the run, increasing party loot luck.
2. **Type-Shifter Cores (`7` items — Override Secondary Typing via `mon.typeOverrides`):**
   - Keeps primary type (`mon.typeOverrides?.[0] ?? sp.types[0]`) and sets secondary type to `coreType` (or single-type `[primary]` if `primary === coreType`):
   - `pyro_core` (`fire`, `ultra`), `hydro_core` (`water`, `ultra`), `volt_core` (`electric`, `ultra`), `umbra_core` (`dark`, `ultra`), `aether_core` (`fairy`, `ultra`), `draco_core` (`dragon`, `rogue`), `ferrum_core` (`steel`, `ultra`).
3. **Nature Mints (`6` items — All `great` rarity):**
   - Changes `mon.natureId` and recalculates stats:
   - `adamant_mint` (`+Atk/-SpA`, `450G` Shop), `modest_mint` (`+SpA/-Atk`, `450G` Shop), `jolly_mint` (`+Spe/-SpA`, `450G` Shop), `timid_mint` (`+Spe/-Atk`, `450G` Shop), `bold_mint` (`+Def/-Atk`, Loot only), `calm_mint` (`+SpD/-Atk`, Loot only).
4. **Stat-Mutating Elixirs (`5` items — Stack multiplicatively in `mon.statMultipliers`, clamped `[0.5x, 2.5x]` per stat):**
   - `titan_elixir` (`ultra`): `+15%` Max HP (`1.15x`), `+15%` Atk (`1.15x`), `-5%` Spe (`0.95x`).
   - `quicksilver_vial` (`ultra`): `+20%` Spe (`1.20x`).
   - `arcane_elixir` (`ultra`): `+18%` SpA (`1.18x`), `+10%` SpD (`1.10x`).
   - `aegis_serum` (`ultra`): `+18%` Def (`1.18x`), `+18%` SpD (`1.18x`).
   - `berserker_serum` (`rogue`): `+30%` Atk (`1.30x`), `+30%` SpA (`1.30x`), `-20%` Max HP (`0.80x`).
5. **Coverage TMs (`6` items — Teach move immediately or queue `MoveLearnModal` if 4 moves known):**
   - `tm_ice_beam` (`ultra` → `ice_beam`), `tm_earthquake` (`ultra` → `earthquake`), `tm_thunderbolt` (`ultra` → `thunderbolt`), `tm_shadow_ball` (`ultra` → `shadow_ball`), `tm_close_combat` (`rogue` → `close_combat`), `tm_moonblast` (`rogue` → `moonblast`).

---

## 11. Combat Mechanics, Formulas, Abilities, Moves & Enemy AI

### 11.1 Deterministic PRNG (`src/engine/prng.ts`)
All battle RNG, encounter spawns, form rolls, shiny rolls, and loot rolls use **`SeededRng`**, a pure **Mulberry32** 32-bit PRNG:
- `state = (state + 0x6d2b79f5) >>> 0`
- Methods: `next()` (`[0, 1)`), `int(min, max)` (inclusive), `chance(p)`, `pick(arr)`.
- Because `state.rngState` (`uint32`) is stored inside `RunState` and persisted to `localStorage` after every turn and shop action, reloading the page or exporting/importing a save preserves exact RNG determinism.

### 11.2 Stat Calculation, IVs, Natures & Multipliers (`src/engine/stats.ts`)
- **IVs:** Wild/Boss/Trainer Pokémon roll `rng.int(10, 31)` independently for each of the 6 stats. Drafted starters always start at `Level 5` with uniform `24` IVs across all 6 stats.
- **Combined Multiplier per Stat `k`:** `mult(k) = (customForm ? customForm.statMults[k] : 1) * (statMultipliers?.[k] ?? 1)`
- **HP Formula:**
  `rawHp = floor(((2 * base.hp + ivs.hp) * level) / 100) + level + 10`
  `hp = max(10, floor(rawHp * mult('hp')))`
  *(If `isBoss === true`, `maxHp = floor(hp * 1.45)`.)*
- **Non-HP Stat Formula (`atk, def, spa, spd, spe`):**
  `raw = floor(((2 * base[k] + ivs[k]) * level) / 100) + 5`
  `stat = max(1, floor(raw * natureMult(k) * mult(k)))`
- **All 25 Official Natures (`src/data/natures.ts`):**
  - **Neutral (`1.0x`):** `hardy`, `docile`, `serious`, `bashful`, `quirky`
  - **+Atk (`1.1x`):** `lonely` (`-Def`), `brave` (`-Spe`), `adamant` (`-SpA`), `naughty` (`-SpD`)
  - **+Def (`1.1x`):** `bold` (`-Atk`), `relaxed` (`-Spe`), `impish` (`-SpA`), `lax` (`-SpD`)
  - **+Spe (`1.1x`):** `timid` (`-Atk`), `hasty` (`-Def`), `jolly` (`-SpA`), `naive` (`-SpD`)
  - **+SpA (`1.1x`):** `modest` (`-Atk`), `mild` (`-Def`), `quiet` (`-Spe`), `rash` (`-SpD`)
  - **+SpD (`1.1x`):** `calm` (`-Atk`), `gentle` (`-Def`), `sassy` (`-Spe`), `careful` (`-SpA`)
- **Stat & Accuracy Stage Multipliers (`[-6, +6]`):**
  - Combat stats (`atk, def, spa, spd, spe`): `stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage)` (`0.25x` at `-6` up to `4.0x` at `+6`).
  - Accuracy/Evasion (`netStage = clamp(-6, +6, attacker.acc - defender.eva)`): `s >= 0 ? (3 + s) / 3 : 3 / (3 - s)` (`0.33x` to `3.0x`).

### 11.3 Effective Typing & Triple-Ability Stacking
- **Effective Types (`getEffectiveTypes`):**
  1. If `mon.typeOverrides` exists (from a Type-Shifter Core), returns `mon.typeOverrides`.
  2. Else if `mon.customFormId` exists, returns `[sp.types[0], form.addedType]` (or `[...sp.types]` if `sp.types` already contains `form.addedType`).
  3. Else returns `[...sp.types]`.
- **Concurrent Multi-Ability System (`hasAbility(mon, abilityId)`):**
  Returns `true` if **any** of the following match `abilityId`:
  1. `mon.abilityId` (Primary / Chaos Orb / Ability Capsule ability)
  2. `sp.passiveAbility` (when `mon.passiveUnlocked === true` via Candy upgrade or Hidden Patch)
  3. `customForm.bonusAbilityId` (when `mon.customFormId` is active)

### 11.4 Complete Registry of All 45 Implemented Abilities (`src/data/abilities.ts`)
| Ability ID | Display Name | Exact Engine Implementation |
| :--- | :--- | :--- |
| `overgrow` | Overgrow | `1.5x` Grass move power when `hp <= floor(maxHp / 3)` |
| `blaze` | Blaze | `1.5x` Fire move power when `hp <= floor(maxHp / 3)` |
| `torrent` | Torrent | `1.5x` Water move power when `hp <= floor(maxHp / 3)` |
| `swarm` | Swarm | `1.5x` Bug move power when `hp <= floor(maxHp / 3)` |
| `intimidate` | Intimidate | On switch-in / enemy send-out: lowers foe `ATK -1` stage (blocked by `clear_body`) |
| `levitate` | Levitate | `0x` immunity to `ground` moves (ignored by `mold_breaker`) |
| `sturdy` | Sturdy | Survives any single hit from `hp === maxHp` at `1` HP (ignored by `mold_breaker`) |
| `static` | Static | `30%` chance to inflict `PAR` on attacker when hit by a `physical` move |
| `flame_body` | Flame Body | `30%` chance to inflict `BRN` on attacker when hit by a `physical` move |
| `poison_point` | Poison Point | `30%` chance to inflict `PSN` on attacker when hit by a `physical` move |
| `guts` | Guts | `1.5x` physical `ATK` when statused AND bypasses Burn's `0.5x` physical `ATK` penalty |
| `technician` | Technician | `1.5x` move power when `power <= 60` |
| `huge_power` | Huge Power | `2.0x` physical `ATK` |
| `adaptability` | Adaptability | Increases STAB multiplier from `1.5x` to `2.0x` |
| `speed_boost` | Speed Boost | End of turn: raises `SPE +1` stage |
| `natural_cure` | Natural Cure | On voluntary switch-out: cures primary status & resets `sleepTurns` |
| `clear_body` | Clear Body | Blocks opponent-inflicted stat stage reductions & Intimidate |
| `pressure` | Pressure | Attacks targeting this Pokémon deduct `2` PP instead of `1` |
| `swift_swim` | Swift Swim | Always active `+25%` (`1.25x`) Effective Speed in battle |
| `chlorophyll` | Chlorophyll | Always active `+25%` (`1.25x`) Effective Speed in battle |
| `thick_fat` | Thick Fat | `0.5x` damage taken from `fire` and `ice` moves (ignored by `mold_breaker`) |
| `volt_absorb` | Volt Absorb | Absorbs `electric` moves (`0` damage) and heals `25%` Max HP (ignored by `mold_breaker`) |
| `water_absorb` | Water Absorb | Absorbs `water` moves (`0` damage) and heals `25%` Max HP (ignored by `mold_breaker`) |
| `flash_fire` | Flash Fire | Absorbs `fire` moves (`0` damage) and heals `25%` Max HP via absorb handler (ignored by `mold_breaker`) |
| `magic_guard` | Magic Guard | Blocks all indirect damage from `BRN`, `PSN`, `TOX`, `Leech Seed`, and move `recoilRatio` |
| `regenerator` | Regenerator | On voluntary switch-out: restores `floor(maxHp / 3)` (`33%`) HP |
| `shed_skin` | Shed Skin | End of turn: `33%` chance to cure primary status condition |
| `compound_eyes` | Compound Eyes | Multiplies move accuracy by `1.3x` (`+30%`) |
| `sniper` | Sniper | Base Critical Hit multiplier becomes `2.25x` instead of `1.5x` |
| `sheer_force` | Sheer Force | `1.3x` move power on moves with `move.secondary`, and suppresses secondary effect triggers |
| `multiscale` | Multiscale | `0.5x` damage taken when at `hp === maxHp` (ignored by `mold_breaker`) |
| `serene_grace` | Serene Grace | `2.0x` secondary effect trigger chance (`move.secondary.chance * 2`) |
| `moxie` | Moxie | Raises `ATK +1` stage upon knocking out an enemy |
| `keen_eye` | Keen Eye | Prevents opponent moves from lowering `acc` stage |
| `immunity` | Immunity | Blocks `PSN` and `TOX` application |
| `insomnia` | Insomnia | Blocks `SLP` application |
| `rock_head` | Rock Head | Negates move `recoilRatio` damage |
| `sand_veil` | Sand Veil | Multiplies incoming move accuracy by `0.9x` (`10%` evasion) |
| `marvel_scale` | Marvel Scale | `1.5x` physical `DEF` when afflicted with a primary status (ignored by `mold_breaker`) |
| `mold_breaker` | Mold Breaker | Ignores defender's `levitate`, `volt_absorb`, `water_absorb`, `flash_fire`, `marvel_scale`, `thick_fat`, `multiscale`, and `sturdy` |
| `beast_boost` | Beast Boost | Raises highest offensive stat (`atk >= spa ? 'atk' : 'spa'`) by `+1` stage on enemy KO |
| `drought` | Drought | Always active `1.25x` Fire move power |
| `drizzle` | Drizzle | Always active `1.25x` Water move power |
| `synchronise` | Synchronize | Mirrors opponent-applied status-move `BRN`, `PAR`, or `PSN` back onto the attacker |
| `iron_fist` | Iron Fist | `1.2x` move power on `PUNCH_MOVES` (`fire_punch, ice_punch, thunder_punch, mach_punch, drain_punch, bullet_punch, meteor_mash, sucker_punch`) |

### 11.5 Complete Registry of All 161 Moves (`src/data/moves.ts`)
Total: **161 Moves** (`78` Physical, `55` Special, `28` Status; `accuracy: 0` = never misses):
- **Normal (`23`):** `tackle` (40P), `scratch` (40P), `pound` (40P), `quick_attack` (40P, +1 prio), `extreme_speed` (80P, +2 prio), `slash` (70P, high crit), `body_slam` (85P, 30% PAR), `double_edge` (120P, 33% recoil), `hyper_voice` (90S), `tri_attack` (80S, 20% PAR), `facade` (70P, 2x if statused), `headbutt` (70P, 30% flinch), `double_slap` (20P, 90acc, 2–5 hits), `growl` (Status, foe Atk -1), `tail_whip` (Status, foe Def -1), `swords_dance` (Status, self Atk +2), `protect` (Status, +4 prio, halves consecutive chance `1 / 2^streak`), `recover` (Status, heal 50%), `shell_smash` (Status, self Atk/SpA/Spe +2, Def/SpD -1), `glare` (Status, 100acc PAR), `sing` (Status, 65acc SLP), `supersonic` (Status, 70acc confusion), `belly_drum` (Status, self Atk +4 [no HP cost in Roguemon]).
- **Fire (`12`):** `ember` (40S, 10% BRN), `flame_wheel` (60P, 10% BRN), `fire_fang` (65P, 95acc, 10% BRN), `fire_punch` (75P, 10% BRN), `flamethrower` (90S, 10% BRN), `fire_blast` (110S, 85acc, 10% BRN), `flare_blitz` (120P, 33% recoil, 10% BRN), `blaze_kick` (85P, 90acc, high crit, 10% BRN), `heat_wave` (95S, 90acc, 10% BRN), `overheat` (130S, 90acc, self SpA -2), `will_o_wisp` (Status, 85acc BRN), `sacred_fire` (100P, 95acc, 50% BRN).
- **Water (`11`):** `water_gun` (40S), `aqua_jet` (40P, +1 prio), `water_pulse` (60S, 20% confuse), `bubble_beam` (65S, 10% foe Spe -1), `waterfall` (80P, 20% flinch), `scald` (80S, 30% BRN), `surf` (90S), `aqua_tail` (90P, 90acc), `muddy_water` (90S, 85acc, 30% foe Acc -1), `hydro_pump` (110S, 80acc), `crabhammer` (100P, 90acc, high crit).
- **Grass (`15`):** `vine_whip` (45P), `absorb` (40S, 50% drain), `mega_drain` (55S, 50% drain), `razor_leaf` (55P, 95acc, high crit), `bullet_seed` (25P, 2–5 hits), `giga_drain` (75S, 50% drain), `seed_bomb` (80P), `energy_ball` (90S, 10% foe SpD -1), `leaf_blade` (90P, high crit), `solar_beam` (120S, single-turn), `leaf_storm` (130S, 90acc, self SpA -2), `leech_seed` (Status, 90acc leech_seed), `sleep_powder` (Status, 75acc SLP), `spore` (Status, 100acc SLP), `synthesis` (Status, heal 50%).
- **Electric (`9`):** `thunder_shock` (40S, 10% PAR), `spark` (65P, 30% PAR), `thunder_punch` (75P, 10% PAR), `discharge` (80S, 30% PAR), `thunderbolt` (90S, 10% PAR), `wild_charge` (90P, 25% recoil), `thunder` (110S, 70acc, 30% PAR), `volt_tackle` (120P, 33% recoil, 10% PAR), `thunder_wave` (Status, 90acc PAR).
- **Ice (`8`):** `powder_snow` (40S, 10% FRZ), `ice_shard` (40P, +1 prio), `icy_wind` (55S, 95acc, 100% foe Spe -1), `ice_punch` (75P, 10% FRZ), `icicle_spear` (25P, 2–5 hits), `ice_beam` (90S, 10% FRZ), `blizzard` (110S, 70acc, 10% FRZ), `icicle_crash` (85P, 90acc, 30% flinch).
- **Fighting (`10`):** `karate_chop` (50P, high crit), `mach_punch` (40P, +1 prio), `double_kick` (30P, 2 hits), `brick_break` (75P), `drain_punch` (75P, 50% drain), `aura_sphere` (80S, never misses), `cross_chop` (100P, 80acc, high crit), `close_combat` (120P, self Def/SpD -1), `focus_blast` (120S, 70acc, 10% foe SpD -1), `bulk_up` (Status, self Atk/Def +1).
- **Poison (`7`):** `poison_sting` (30P, 30% PSN), `acid` (40S, 10% foe SpD -1), `poison_jab` (80P, 30% PSN), `sludge_bomb` (90S, 30% PSN), `sludge_wave` (95S, 10% PSN), `gunk_shot` (120P, 80acc, 30% PSN), `toxic` (Status, 90acc TOX).
- **Ground (`6`):** `mud_slap` (35S, 100% foe Acc -1), `bulldoze` (60P, 100% foe Spe -1), `dig` (80P, single-turn), `earth_power` (90S, 10% foe SpD -1), `earthquake` (100P), `precipice_blades` (120P, 85acc).
- **Flying (`8`):** `peck` (40P), `wing_attack` (60P), `aerial_ace` (60P, never misses), `air_slash` (75S, 95acc, 30% flinch), `drill_peck` (80P), `hurricane` (110S, 70acc, 30% confuse), `brave_bird` (120P, 33% recoil), `roost` (Status, heal 50%).
- **Psychic (`9`):** `confusion` (50S, 10% confuse), `psybeam` (65S, 10% confuse), `zen_headbutt` (80P, 90acc, 20% flinch), `psychic` (90S, 10% foe SpD -1), `psyshock` (80S), `psystrike` (100S), `calm_mind` (Status, self SpA/SpD +1), `agility` (Status, self Spe +2), `hypnosis` (Status, 60acc SLP).
- **Bug (`7`):** `bug_bite` (60P), `silver_wind` (60S, 10% self Atk/Def/SpA/SpD/Spe +1), `x_scissor` (80P), `bug_buzz` (90S, 10% foe SpD -1), `leech_life` (80P, 50% drain), `megahorn` (120P, 85acc), `quiver_dance` (Status, self SpA/SpD/Spe +1).
- **Rock (`6`):** `rock_throw` (50P, 90acc), `rock_tomb` (60P, 95acc, 100% foe Spe -1), `rock_slide` (75P, 90acc, 30% flinch), `power_gem` (80S), `stone_edge` (100P, 80acc, high crit), `head_smash` (150P, 80acc, 50% recoil).
- **Ghost (`5`):** `lick` (30P, 30% PAR), `shadow_sneak` (40P, +1 prio), `shadow_claw` (70P, high crit), `shadow_ball` (80S, 20% foe SpD -1), `confuse_ray` (Status, 100acc confuse).
- **Dragon (`6`):** `dragon_breath` (60S, 30% PAR), `dragon_claw` (80P), `dragon_pulse` (85S), `outrage` (120P, no lock-in), `draco_meteor` (130S, 90acc, self SpA -2), `dragon_dance` (Status, self Atk/Spe +1).
- **Dark (`6`):** `bite` (60P, 30% flinch), `sucker_punch` (70P, +1 prio), `night_slash` (70P, high crit), `crunch` (80P, 20% foe Def -1), `dark_pulse` (80S, 20% flinch), `nasty_plot` (Status, self SpA +2).
- **Steel (`7`):** `metal_claw` (50P, 95acc, 10% self Atk +1), `bullet_punch` (40P, +1 prio), `iron_head` (80P, 30% flinch), `flash_cannon` (80S, 10% foe SpD -1), `meteor_mash` (90P, 90acc, 20% self Atk +1), `iron_tail` (100P, 75acc, 30% foe Def -1), `iron_defense` (Status, self Def +2).
- **Fairy (`6`):** `fairy_wind` (40S), `draining_kiss` (50S, 75% drain), `dazzling_gleam` (80S), `play_rough` (90P, 90acc, 10% foe Atk -1), `moonblast` (95S, 30% foe SpA -1), `charm` (Status, foe Atk -2).

### 11.6 Turn Resolution, Damage Engine & Boss Shields (`src/engine/battleEngine.ts`)
1. **Action Branching (`resolveBattleTurn`):**
   - **`RUN`:** Blocked in Trainer battles. Escape probability: `playerSpe >= enemySpe ? 0.95 : max(0.45, playerSpe / max(1, enemySpe))`. On success, skips Shop/EXP/Gold and advances directly to next wave; on failure, enemy executes a free attack.
   - **`BALL`:** Blocked in Trainer battles or if `enemy.isBoss && enemy.bossShields > 0` (does **not** consume ball or turn when blocked!). Consumes `1` ball, computes catch score:
     - `hpFactor = (3 * maxHp - 2 * hp) / (3 * maxHp)`
     - `statusBonus = (SLP || FRZ) ? 2.0 : (status !== null ? 1.5 : 1.0)`
     - `catchScore = clamp(1, 255, hpFactor * sp.catchRate * ballMult * statusBonus)`
     - `caught = ballMult >= 255 || rng.chance(min(0.98, (catchScore / 255)^0.72))`
     - On Catch: Awards `(shiny ? 5 : isBoss ? 3 : 2) + (luxury_ball ? 2 : premier_ball ? 1 : 0)` Species Candies to `getBaseStarterId(enemy.speciesId)`, unlocks starter/ability/nature/shinyTier in `MetaSave`, appends to `state.party` if `party.length < 6` (stripping boss flags), awards full faint EXP + `80 + wave * 22` Gold, and transitions to `ShopScreen`.
     - On Break Free (`1..2` shakes): Enemy executes a free attack.
   - **`SWITCH`:** Voluntary switches trigger `natural_cure` & `regenerator` on outgoing Pokémon, send in new Pokémon, trigger `intimidate`, and allow the enemy to attack. Forced switches (after player Pokémon fainted) send in the replacement and trigger `intimidate` **without** giving the enemy an extra attack.
   - **`MOVE`:** Turn order resolved by:
     1. Move `priority` (`+4` Protect, `+2` Extreme Speed, `+1` Quick Attack / Aqua Jet / Ice Shard / Mach Punch / Shadow Sneak / Sucker Punch / Bullet Punch, `0` standard).
     2. `Quick Claw` proc (`min(0.45, 0.15 * stacks)`) if only one side procs.
     3. `getEffectiveSpeed(mon)` = `floor(stats.spe * stageMult(spe) * (PAR ? 0.5 : 1) * (swift_swim || chlorophyll ? 1.25 : 1) * (1 + 0.12 * stormCoil) * (1 + 0.15 * chronoFeather))`.
     4. `50%` RNG coin flip on speed tie.
2. **Pre-Move Status Checks:**
   - Flinch cancels move (`1` turn).
   - `SLP` lasts `1..3` turns (`sleepTurns` decrements before waking).
   - `FRZ` has `25%` thaw chance per turn (or `100%` if using a `fire`-type move).
   - `PAR` has `25%` full-paralysis immobile chance.
   - `Confusion` lasts `2..4` turns; `33%` self-hit chance dealing `max(1, floor(maxHp * 0.12))` typeless damage.
3. **Gen 6+ Damage Formula & Multi-Hit / Shield Gating:**
   - **Hit Count:** `totalHits = (multiHit ? rng.int(min, max) : 1) + multiLensStacks + (arcaneEchoProc ? 1 : 0)`. Bonus hits (`hit >= baseHits`) use `powerScale = 0.45`.
   - **Critical Hit Stages:** `stage = (move.critRatio ?? 1) - 1 + scopeLensStacks + critPrismStacks`, mapped onto `[1/24, 1/8, 1/2, 1.0]`. Critical hits ignore negative attacker stages (`max(0, atkStage)`) and positive defender stages (`min(0, defStage)`).
   - **Base Formula:** `baseDamage = floor((floor(2 * level / 5 + 2) * modifiedPower * (A / max(1, D))) / 50 + 2)`, multiplied by STAB (`1.5x` or `2.0x` Adaptability), Type Effectiveness (`0x, 0.25x, 0.5x, 1x, 2x, 4x`), Crit (`1.5x` or `2.25x` Sniper `+ 0.20 * critPrismStacks`), all active offensive/defensive Enchantments & Abilities, and random roll `0.85..1.00`.
   - **Boss Multi-Segment Shield Gate:** Bosses spawn with `2` shields (`W1–39`), `3` shields (`W40–99`), or `4` shields (`W100+`). With `S` remaining shields out of `M` max shields, the next HP gate sits at `threshold = floor((maxHp * S) / (M + 1))`. Any single hit that would drop `hp - dmg <= threshold` is **clamped** to `dmg = max(1, hp - threshold)` and decrements `bossShields` by `1` (`shieldBroken: true`). Thus a single-hit move can never break more than 1 shield per turn, whereas Multi-Hit moves, Multi-Lens, and Arcane Echo can shatter multiple shields in one turn!
4. **End-of-Turn Pipeline (`applyEndOfTurnEffects`):**
   - Resets `protected` and `flinched`.
   - Applies `Leftovers` (`stacks / 16`) + `Titan Heart` (`0.06 * stacks`) healing.
   - Applies `Chaos Sigil` (`+1` random combat stat stage), `Speed Boost` (`+1 spe`), `Shed Skin` (`33%` cure).
   - Applies indirect damage (unless `magic_guard`): `BRN` (`1/16` maxHp), `PSN` (`1/8` maxHp), `TOX` (`min(15, counter + 1) / 16` maxHp), and `Leech Seed` (`1/8` maxHp drained to opponent).
   - Evaluates held berries (`Sitrus`, `Lum`) after every damage/status step.

### 11.7 EXP Curve, PokéRogue Level Caps & Economy
- **EXP Curve (`expForLevel`):** Cubic Medium-Fast curve `floor(0.8 * level^3)`.
- **Enemy Level Scaling (`getEnemyLevelForWave`):** Interpolates linearly across the 10-wave biome from `prevCap` (`5` on Wave 1) to `currentCap` on Wave 10; Bosses spawn at `cap + 1` (`W1–49`) or `cap + 2` (`W50+`).
- **Level Caps by 10-Wave Bracket (`getLevelCapForWave`):**
  - `W1–10`: **Lv. 12** · `W11–20`: **Lv. 20** · `W21–30`: **Lv. 28** · `W31–40`: **Lv. 36** · `W41–50`: **Lv. 44**
  - `W51–60`: **Lv. 52** · `W61–70`: **Lv. 60** · `W71–80`: **Lv. 68** · `W81–90`: **Lv. 76**
  - `W91+` (`bracket >= 9`): **`76 + (bracket - 8) * 11`** (reaches **Lv. 197** at `W191–200`, and scales infinitely in Endless Mode).
- **EXP Yield on Faint/Catch (`awardExpOnEnemyFaint`):**
  - `baseExpYield = max(25, floor((enemySp.baseExp * enemy.level) / 4.2) * (trainer ? 1.35 : isBoss ? 1.5 : 1.0))`
  - Active Pokémon receives `100% * (1 + 0.4 * luckyEggStacks)`; living inactive party Pokémon receive `min(1.0, 0.35 + 0.2 * totalPartyExpShareStacks) * (1 + 0.4 * luckyEggStacks)`. Pokémon at `level >= levelCap` gain `0` EXP.
- **Victory Gold Formula:**
  - On KO Victory: `floor(((trainer ? 240 : boss ? 210 : 95) + wave * 24) * (1 + 0.4 * partyCrownOfGreedStacks + 0.35 * partyMidasTouchStacks) * (enemyForm.goldMultiplier ?? 1))`
  - On Wild/Boss Catch: `80 + wave * 22` Gold.
  - On Hit Procs (Player): `40 + wave * 10` Gold per Grip Claw / Midas Touch trigger.

### 11.8 Smart Enemy AI (`chooseEnemyMoveIndex`)
Scores every move with `pp > 0` starting from `10 + rng.next() * 8` (small jitter to prevent deterministic loops):
- **Status Moves:**
  - Healing (`healRatio`): `+75` if `enemy.hp < 45%`, else `-40`.
  - `Protect`: `+15` if `protectStreak === 0`, else `-50`.
  - Primary status (`statusEffect`): `+42` if `canApplyPrimaryStatus(player, status)` is true, else `-50`.
  - Self-buffs (`statChanges.target === 'self'`): `+30 + 10 * totalStageSum` if `enemy.hp > 65%`, else `-15`.
  - `Leech Seed`: `+38` if player is neither seeded nor Grass-type, else `-50`.
  - Opponent debuffs: `+12`.
- **Damaging Moves:**
  - `effectiveness === 0`: `-100` (avoids immunities).
  - Otherwise: `expected = power * avgHits * (STAB ? 1.5 : 1.0) * effectiveness * ((accuracy || 100) / 100)`, adds `expected * 0.65`.
  - Finisher priority bonus: `+35` if `priority > 0` and `player.hp < 25%`.

---

## 12. Meta-Progression, Egg Gacha & Cross-Device Save Sync (`src/services/storage.ts`)

### Permanent Species Candy Upgrades
Earned by catching Pokémon (`2` wild, `3` boss, `5` shiny, `+1` Premier Ball, `+2` Luxury Ball) or hatching Eggs (`3` common/rare/epic/manaphy, `4` legendary, `6` shiny):
- **Starter Cost Reduction (`purchaseCostReduction`):** Up to `2` reductions per species (minimum cost floor `1` pt). 1st reduction costs **`5` Candies**; 2nd reduction costs **`10` Candies**.
- **Passive Ability Unlock (`purchasePassiveUnlock`):** Permanently unlocks the species' secondary passive ability for **`8` Candies** on all future runs.

### Egg Gacha Machine (`pullEggFromGacha` & `tickEggIncubators`)
- **Voucher Sources:** `5` free vouchers on a new save; `+1` voucher every 10th wave cleared (Boss/Trainer milestone); `+5` vouchers for clearing Classic Mode Wave 200; `+1 / +3 / +5` from loot roll Vouchers.
- **Incubator Capacity:** Up to **`24` Eggs** incubating simultaneously; pulls (`1x` or `5x`) cost `1` Voucher per egg.
- **3 Gacha Banners & Exact Drop Tables:**

| Banner ID | UI Title | Shiny Odds | Legendary (`30w`) | Manaphy/Mythic (`20w`) | Epic (`18w`) | Rare (`10w`) | Common (`5w`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `'shiny'` | **Shiny UP!** | **`1 / 12` (8.33%)** | `4%` | `3%` | `15%` | `33%` | `45%` |
| `'legendary'` | **Legendary UP!** | `1 / 32` (3.13%) | **`8%`** | **`4%`** | **`18%`** | `32%` | `38%` |
| `'move'` | **Classic Mix** | `1 / 32` (3.13%) | `4%` | `3%` | `15%` | `33%` | `45%` |

- **Hatching:** Every wave cleared in any run decrements `wavesRemaining` by `1` on all incubating eggs. Reaching `0` hatches the starter species, awards candies (`6` shiny / `4` legendary / `3` other), unlocks a random Nature and Ability on that starter, and displays a fuchsia **EGG HATCHED!** banner at the top of `ShopScreen`.

### LocalStorage & Cross-Device Save Sync (`SaveBackupModal.tsx`)
- **Storage Keys:**
  - `roguemon_meta_v1` — Permanent `MetaSave` JSON (auto-saved via `useEffect` whenever `meta` changes).
  - `roguemon_active_run_v1` — Active `RunState` JSON (auto-saved after every turn, catch, purchase, loot claim, move learn, evolution, and wave advance; cleared on `New Run` / `Title` after victory/gameover).
- **Forward-Compatible Save Merging:** `loadMetaSave()` and `parseSaveJson()` merge saved `starters` onto `createDefaultMetaSave()`, ensuring any newly added species in `INITIAL_UNLOCKED_STARTERS` automatically unlock even on older saves.
- **Cross-Device Sync (`SaveBundle`):** Players can export via **Download `.json`** (`roguemon-save-YYYY-MM-DD.json`) or **Copy Save JSON** to clipboard, and restore on Windows or Android via file upload or JSON paste.

---

## 13. UI/UX, Controls, Procedural Audio & Haptics

### Responsive Layout & Visual Styling (`src/index.css` & `src/components/*`)
- **Viewport Lock:** `height: 100dvh; overflow: hidden; touch-action: manipulation;` with iOS/Android notch helpers (`.safe-top`, `.safe-bottom`, `.safe-x`).
- **Adaptive Split Layout:**
  - **Mobile Portrait (`< lg`):** Stacked vertical layout — Battle Arena on top (`min-h-[46%]`), Control Deck (Dialogue + Tabs + 2×2 Move Grid) anchored on bottom for one-handed thumb play.
  - **Desktop / Landscape (`lg:` `>= 1024px`):** Widescreen side-by-side split — full-height Pixel-Art Arena on the left, `420px–460px` Battle Control Deck / Starter Inspector on the right.
- **PokéRogue Visual Touches:** CSS `clip-path` angled HUD plates (`.hud-plate-enemy`, `.hud-plate-player`), `image-rendering: pixelated`, retro 2px slate borders with drop-shadows (`.pixel-panel`, `.pixel-btn` `min-height: 48px`), real-time type effectiveness badges (`4x SUPER`, `2x SUPER`, `0.5x WEAK`, `0.25x WEAK`, `0x IMMUNE`) directly on move buttons, and dedicated `(i)` inspect buttons on all Pokémon and moves (zero desktop-only hover traps).

### Keyboard & Touch Controls (`src/hooks/useKeyboardNav.ts`)
- **Navigate (`Up / Down / Left / Right`):** `Arrow Keys` or `W / A / S / D` (automatically ignored when focus is inside `<input>`, `<textarea>`, or `<select>`).
- **Confirm / Attack:** `Enter`, `Z`, or `Space`.
- **Back / Cancel:** `Escape`, `X`, or `Backspace`.
- **Battle Speed Toggle:** Cycles `1x → 2x → 4x → 1x` in the top-right Battle header (persisted in `meta.settings.battleSpeed`).

### Procedural WebAudio SFX Synthesizer (`src/services/audio.ts`)
`RetroAudioEngine` synthesizes 100% of game audio at runtime using WebAudio `OscillatorNode` (`square`, `triangle`, `sawtooth`, `sine`) and bandpass-filtered white-noise `AudioBufferSourceNode` (`900 Hz`), automatically unlocking on the user's first `pointerdown` or `keydown`:
- **17 Synthesized Sound Effects:** `playBlip()`, `playConfirm()`, `playCancel()`, `playHit()`, `playSuperEffective()`, `playNotVeryEffective()`, `playStatUp()`, `playStatDown()`, `playStatus()`, `playHeal()`, `playBallThrow()`, `playBallShake()`, `playBallCatch()`, `playFaint()`, `playLevelUp()`, `playEvolve()`, `playVictory()`.
- **Low-HP Warning Alarm (`setLowHpBeep`):** Optional toggleable two-tone `880 Hz → 660 Hz` square-wave beep every `1,100ms` when active player Pokémon HP is `<= 22%` (default `OFF` so players aren't annoyed unless enabled on Title Screen).

### Android Haptics (`src/services/haptics.ts`)
Wraps `navigator.vibrate` (toggleable on Title Screen, default `ON`):
`tap` (`10ms`), `hit` (`22ms`), `superEffective` (`[28, 35, 45]`), `ballShake` (`18ms`), `caught` (`[25, 40, 25, 40, 60]`), `levelUp` (`[20, 30, 40]`).

---

## 14. Progressive Web App (PWA) & Service Worker (`public/manifest.webmanifest`, `public/sw.js`)

- **Manifest (`manifest.webmanifest`):** `display: "standalone"`, `orientation: "any"`, `start_url: "./"`, `scope: "./"`, `background_color: "#020617"`, `theme_color: "#0f172a"`, maskable `192x192` & `512x512` PNG icons + scalable SVG icon.
- **In-App Install Prompt (`TitleScreen.tsx`):** Captures the browser's `beforeinstallprompt` event and surfaces a prominent indigo **`INSTALL ROGUEMON APP (WINDOWS / ANDROID)`** button when installable.
- **Service Worker (`public/sw.js` — Cache Name `roguemon-cache-v1`):**
  - **Pre-cached App Shell on `install`:** `./`, `./index.html`, `./manifest.webmanifest`, `./icons/icon.svg`, `./icons/icon-192.png` (calls `skipWaiting()` and cleans old caches on `activate` + `clients.claim()`).
  - **Cache-First Strategy (with background cache population):** Applied to all `GET` requests matching `githubusercontent.com` (PokéAPI sprites & ball icons), `pokemonshowdown.com` (2D Gen 1–9 pixel sprites), or static file extensions `\.(js|css|png|jpg|jpeg|webp|svg|gif|woff2?)$` (including all 16 biome backgrounds and Google font binaries). Supports both standard `res.ok` and cross-origin `opaque` responses.
  - **Network-First with Offline Fallback:** HTML navigation requests try network first, update cache, and fall back to cached response or `./index.html` when offline.

---

## 15. Local Development, Testing & CI/CD Deployment

### NPM Scripts & CLI Commands
```bash
npm install                    # Install dependencies
npm run dev                    # Start Vite local dev server (HMR)
npm test                       # Run all 14 Vitest headless unit & data-integrity tests (vitest run)
npm run typecheck              # Run strict TypeScript check (tsc --noEmit)
npm run build                  # Run tsc -b && vite build -> outputs static production bundle to dist/
npm run preview                # Preview built dist/ bundle locally
node scripts/seedAllPokemon.mjs # (Optional maintenance) Re-fetch Showdown pokedex.json & rebuild src/data/allSpecies.json
```
> **Windows PowerShell Note:** On Windows systems where PowerShell's `ExecutionPolicy` blocks `npm.ps1`, invoke `npm.cmd` (e.g., `npm.cmd test`, `npm.cmd run build`) or set `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

### Automated Test Suite Coverage (`src/engine/__tests__/engine.test.ts` — `14/14` Passing)
1. **Data Registry Integrity (4 tests):**
   - Verifies exactly `1,025` species (`#1 Bulbasaur` to `#1025 Pecharunt`) and `>= 120` moves (`161` actual).
   - Iterates every single one of the `1,025` species verifying every learnset `moveId` exists in `MOVES`, every ability & `passiveAbility` exists in `ABILITIES`, and every `evolution.targetId` exists in `SPECIES`.
   - Iterates all `16` biomes in `BIOME_ORDER` verifying every ID in `wildPool`, `bossPool`, and `trainerTeam` exists in `SPECIES`.
   - Simulates `25` seeded runs verifying Waves 1–10 only spawn unevolved `isStarterEligible` Pokémon with `BST <= 360`.
2. **18-Type Effectiveness Chart (1 test):** Verifies `4x`, `2x`, `0.5x`, `0.25x`, and `0x` immunities (`Electric -> Water/Flying = 4x`, `Ground -> Flying = 0x`, `Dragon -> Fairy = 0x`, `Fighting <-> Ghost = 0x`, `Fire -> Water/Rock = 0.25x`).
3. **Headless Battle Engine (3 tests):**
   - Verifies STAB & type effectiveness scaling in `calculateDamage`.
   - Verifies Boss Multi-Segment Shield HP clamping (cannot one-shot past a shield gate) and capture blocking while `bossShields > 0`.
   - Verifies `Master Ball` capture flow, party addition, and `CAUGHT` event emission.
4. **Run State Machine & Shop (2 tests):**
   - Verifies intra-biome HP & stat-stage persistence (`Wave 1 -> 2`) and full heal + stat-stage reset + biome transition (`Wave 10 -> 11`).
   - Verifies 3-option post-wave loot rolling, Poké Mart purchase (`buyShopItem`), held-item party transfer (`transferHeldItem`), and loot claiming (`claimLootReward`).
5. **Save Manager & Meta-Progression (2 tests):**
   - Verifies `exportSaveJson` -> `parseSaveJson` lossless round-trip serialization of `MetaSave` + `RunState`.
   - Verifies Species Candy `purchaseCostReduction`, `purchasePassiveUnlock`, `pullEggFromGacha`, and `tickEggIncubators` hatching.
6. **Custom Variant Forms & Transformation Mutators (2 tests):**
   - Validates all `14` Custom Forms reference valid `MOVES` and `ABILITIES`.
   - End-to-end tests `form_catalyst`, `pyro_core`, `adamant_mint`, `berserker_serum`, `chaos_orb`, and `tm_ice_beam`.

### GitHub Actions CI/CD Pipeline (`.github/workflows/deploy.yml`)
- **Triggers:** Every `push` to `main` or manual `workflow_dispatch`.
- **Permissions:** `contents: read`, `pages: write`, `id-token: write` (concurrency group `'pages'`, `cancel-in-progress: false`).
- **`build` Job (`ubuntu-latest`, Node `22` with `npm` cache):**
  1. `actions/checkout@v4`
  2. `actions/setup-node@v4` (`node-version: 22`)
  3. `npm ci`
  4. `npm test` (blocks broken deployments if any engine or data test fails!)
  5. `npm run build`
  6. `actions/configure-pages@v5` + `actions/upload-pages-artifact@v3` (`path: ./dist`)
- **`deploy` Job (`ubuntu-latest`, `needs: build`, `environment: github-pages`):**
  - Publishes artifact via `actions/deploy-pages@v4` directly to https://empyrios.github.io/roguemon/.

---

## 16. Known Codebase Nuances, Documentation Drift & Future Maintenance Notes

To ensure zero surprises for future developers or agents picking up Roguemon from Atlas, note the following exact implementation details:

1. **Public Copy / Meta Tag Drift After Commit `d73356a`:**
   - Commit `d73356a` upgraded the game from 9 biomes to **16 biomes**, 27 default starters to **143 default starters**, ~35 custom items to **109 total items** (adding **16 stackable enchantments** and **10 real-sprite Pokéballs**), added **3-tier custom shinies**, and added **4x battle speed**.
   - While `TitleScreen.tsx` was updated (`"ALL 1,025 POKÉMON · 16 ARENAS · 14 FORMS · 3-TIER SHINIES"`), `README.md` (lines 37–40) and `index.html` (`og:description`, line 21) still say *"9 pixel-art battle arenas"*, *"all 27 regional starters unlocked from the start"*, and *"35+ mutator items"*. Updating `README.md` and `index.html` copy is a quick polish win if desired.
2. **Classic Mode 200 Waves vs. 16-Biome Rotation:**
   - Because there are `16` biomes of `10` waves each, one full loop of `BIOME_ORDER` spans **Waves 1–160** (`town` at W1–10 through `space` at W151–160).
   - **Waves 161–200** wrap around to `town` (W161–170), `plains` (W171–180), `forest` (W181–190), and `beach` (W191–200). At **Wave 200**, `generateEncounter` overrides the Trainer check (`wave !== 200`) and forces **4-Shield Final Boss `#384 Rayquaza`** (taking place in `beach` — Azure Beach). If desired in a future patch, Wave 191–200 could force `space` (`Astral Space`) so Rayquaza is fought in space.
3. **Starter Draft Shiny Tier Toggle Behavior (`StarterDraft.tsx` lines 411–435):**
   - In `StarterDraft.tsx`, clicking the Shiny button on any unlocked starter cycles `shinyTier` through `0 (OFF) → 1 (★) → 2 (★★) → 3 (★★★)` unconditionally without gating the button on `focusedUnlock.unlockedShinyTiers` (though `getCustom()` defaults to the player's highest legitimately unlocked tier in `unlockedShinyTiers`). If strict gating is ever desired, restrict cycling to `[0, ...(focusedUnlock.unlockedShinyTiers ?? [])]`.
4. **Egg Gacha `'move'` ("Classic Mix") Banner & Egg Shiny Tiers (`storage.ts` lines 222–296):**
   - `pullEggFromGacha` rolls `shiny: boolean` (`1/12` on `'shiny'`, `1/32` on `'legendary'` and `'move'`) and hatches as Tier 1 Shiny (`shinyTier` default `1`) rather than rolling `ShinyTier` `1..3`. Additionally, the `'move'` (*Classic Mix*) banner shares the standard tier weights and does not yet grant special egg-exclusive moves.
5. **`Prism Mirror` (`shiny_mirror`) Runtime Flag (`runEngine.ts` lines 412–416):**
   - Sets `mon.shiny = true` without explicitly assigning `mon.shinyTier = 1`. `<SpriteImage />` handles this cleanly via `shinyTier ?? (shiny ? 1 : 0)`, though Battle HUD star badges check `player.shinyTier ?? (player.shiny ? 1 : 0)` as well, so it renders `★` properly.
6. **Full Party (`6/6`) Catch Behavior (`battleEngine.ts` lines 1260–1270):**
   - Catching a wild/boss Pokémon when `state.party.length === 6` awards full Species Candies, permanent Pokédex/Shiny/Nature/Ability unlocks, EXP, and Gold, and completes the wave, without prompting to swap/release an existing party member.
7. **Simplified Linear Evolutions (`scripts/seedAllPokemon.mjs` lines 305–313):**
   - Branching, trade, friendship, and evolution-stone lines are intentionally normalized to level-up evolutions using `evos[0]` (e.g., `#133 Eevee` evolves into `#134 Vaporeon` at `Lv. 20`; two-stage lines without explicit Showdown `evoLevel` evolve at `Lv. 20` and `Lv. 36`) so every line can evolve naturally during fast roguelite wave runs.
8. **Unused `SpeciesDef.biomes` Field vs. `biomes.ts` Runtime Pools:**
   - `allSpecies.json` includes a legacy 9-biome `biomes` array per species from `seedAllPokemon.mjs`, whereas `src/data/biomes.ts` dynamically constructs strict type-matched `wildPool` and `bossPool` arrays across all **16** biomes at startup via `buildStrictPool()`. Runtime spawning exclusively uses `BIOMES[biomeId].wildPool` and `bossPool`.
9. **Service Worker Cache Versioning (`public/sw.js`):**
   - `CACHE_NAME` is `'roguemon-cache-v1'`. Because `.js`, `.css`, and `.jpg` match the cache-first regex in `sw.js`, Vite's content-hashed JS/CSS filenames (`index-CEJga8Bl.js`) naturally bust cache on new deploys, **but** overwriting an unhashed asset in `public/backgrounds/*.jpg` or `public/icons/*` at the same filename requires bumping `CACHE_NAME` (e.g. to `'roguemon-cache-v2'`) so existing PWA installs evict old cached images.


---

## 13. Major Expansion Update (`feat/major-expansion`) Technical Documentation

> **Branch:** `feat/major-expansion` (isolated from `main`)  
> **Recoverable Backup Tag:** `backup/pre-expansion` (pinned to `main` commit `d73356a`)  
> **Status:** Implemented, Typechecked (`tsc --noEmit`: 0 errors), Automated Tests (`22/22` Vitest passing), Production Build (`dist/` verified), NOT merged to `main` or deployed pending approval.

### 13.1 Expansion Feature Completion Tracker
| System | Files | Status |
| :--- | :--- | :--- |
| **Branching Adventure Map** | `src/engine/mapGenerator.ts`, `src/components/AdventureMapScreen.tsx` | Complete — seeded 10-row DAG across all 16 biomes, 11 node types, SVG paths, validated across 50 seeds |
| **54 Random Encounter Events** | `src/data/events.ts`, `src/engine/eventEngine.ts`, `src/components/EventScreen.tsx` | Complete — 54 unique multi-choice events (Common/Rare/Mythic), non-repeating `seenEventIds`, resource/HP gating |
| **Procedural Pokémon Fusion & Unfusion** | `src/engine/fusionEngine.ts`, `src/components/FusionLabModal.tsx`, `src/components/InspectModal.tsx` | Complete — 1,025×1,025 procedural portmanteau naming, inherited typing/abilities, balanced base stats (+4% synergy), shiny/form support, clean unfusion |
| **Persistent Adaptive Rivals** | `src/data/rivals.ts`, `src/engine/rivalEngine.ts` | Complete — 5 rivals with dialogue arcs, persistent team growth/evolution/items, fair adaptation to `observedPlayerTypes` |
| **Pokémon Transformations (All 8)** | `src/data/transformations.ts`, `src/engine/transformationEngine.ts`, `src/components/BattleScreen.tsx` | Complete — Mega, Gigantamax, Dynamax, Terastallisation, Z-Moves, Primal Reversion, Ultra Burst, Species Battle Forms + strict anti-stacking |
| **Complete Move Animation System** | `src/data/moveAnimations.ts`, `src/components/MoveAnimationLayer.tsx`, `src/components/AnimationGalleryModal.tsx` | Complete — 100% explicit per-move animation registry (0 missing moves), 17 visual choreography styles, Animation Gallery, automated Vitest coverage gate |
| **Online Co-op & Versus Multiplayer** | `src/engine/multiplayerEngine.ts`, `src/services/multiplayerTransport.ts`, `src/components/MultiplayerLobbyModal.tsx` | Complete — zero-cost BroadcastChannel + serverless WebRTC P2P DataChannel, Co-op 2v2 double battles/route voting/trading, Versus temporary-state PvP checkpoints & anti-snowball catch-up |
| **Save Backwards Compatibility** | `src/types/pokemon.ts`, `src/services/storage.ts`, `src/engine/__tests__/expansion.test.ts` | Complete — all new fields optional; legacy v1 saves verified by automated test |

### 13.2 Known Limitations & Notes
- **Serverless Cross-Device WebRTC Pairing:** Because Roguemon uses zero paid backend infrastructure, cross-device Online Co-op / Versus uses copy-paste WebRTC Offer/Answer SDP pairing (while same-device multi-tab sync works instantaneously via `BroadcastChannel` using only the 6-character room code). An optional free signaling relay can be plugged into `RoguemonTransport` in the future if desired.
- **Bundle Size:** The production JS chunk is ~260 KB gzipped (including all 1,025 Gen 1–9 species, 161 moves, 109 items, 54 events, and all expansion UI). Code-splitting modals via `React.lazy` is an optional future optimization.

### 13.3 Deployment & Rollback Instructions
- **To Deploy After Approval:**
  ```powershell
  git checkout main
  git merge --no-ff feat/major-expansion
  git push origin main
  ```
  GitHub Actions (`.github/workflows/deploy.yml`) will automatically run tests, build `dist/`, and publish to `https://empyrios.github.io/roguemon/`.
- **To Roll Back Immediately to Pre-Expansion Baseline:**
  ```powershell
  git checkout main
  git reset --hard backup/pre-expansion
  ```
