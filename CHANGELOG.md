# Roguemon Changelog

## [1.8.0] — 2026-12-16
### Inspector QoL, Party Presets, Boss Rush & Backend Reference Architecture (HYP-191..192, 195, 199..201, 225, 227..228, 237, 239, 264)
- **Stat & Interaction Breakdown (`HYP-191`, `HYP-192`, `HYP-201`)**: Added `explainPokemonInteractions` covering Nature, Ability, Passive, Custom Form Passive, Held Items, and Item Set Synergies.
- **Party Presets (`HYP-199`)**: Added local Party Preset persistence (`loadPartyPresets`, `savePartyPreset`, `deletePartyPreset`) in `src/engine/qolAndPresets.ts`.
- **Boss Rush Map & Joint Co-op Draft/Roles (`HYP-225`, `HYP-227`, `HYP-228`)**: Added map-compatible `generateBossRushMap`, shared 16-pt Co-op starter budget validator, and Vanguard/Tactician asymmetric Co-op roles.
- **Reusable Online Backend Reference Architecture (`HYP-264`)**: Documented future Weave-compatible authoritative server, cloud save, and community architecture in `docs/BACKEND_REFERENCE_ARCHITECTURE.md`.

## [1.7.0] — 2026-12-16
### Exceptional Creatures, Fusion Visuals & Boost, Custom Form Passives & Echo Arena (HYP-147, 150..151, 153, 157, 164, 172, 174, 203, 207..208, 210..216, 218)
- **Exceptional Individuals & Inherited Traits (`HYP-164`, `HYP-212`–`218`)**: Added Alpha, Perfect Specimen (6×31 IVs), Awakened, and Ancient traits plus `inheritDefeatedTrait` in `src/data/exceptionalCreatures.ts`.
- **Distinct Custom Form Combat Identities (`HYP-147`)**: All 14 Custom Forms now grant unique mechanical passives in `battleEngine.ts`.
- **Fused Creature Visuals & Mechanical Boost (`HYP-151`, `HYP-153`)**: `SpriteImage.tsx` renders a distinct dual-species composite overlay for fused Pokémon, and Fusion stat synergy was increased to make fusions mechanically worthwhile.
- **Echo Arena & Strongest Historical Rematch (`HYP-207`, `HYP-210`, `HYP-211`)**: Added `selectStrongestHallEntry` and `createEchoArenaEncounter` plus Move PP upgrades (`HYP-208`).

## [1.6.0] — 2026-12-16
### Adventure Map Expansion, Fantasy Redesign & Run Quests (HYP-152, 154..156, 173, 175..179, 217, 219..223)
- **7 New Adventure Map Landmark Encounters**: Added **Rest Camp** (`HYP-177`), **Black Market** (`HYP-217`), **Ancient Vault** (`HYP-219`), **Observatory** (`HYP-220`), **Auction House** (`HYP-221`), **Battle Arena** (`HYP-222`), and **Research Facility** (`HYP-223`) across `mapGenerator.ts`, `mapEncounters.ts`, and `App.tsx`.
- **Illustrated Fantasy Adventure Map (`HYP-156`)**: Warm cartographic parchment glow, compass watermark styling, and live Quest progress strip in `AdventureMapScreen.tsx`.
- **Multi-Biome Run Quests & Treasure Clue Trails (`HYP-173`, `HYP-176`, `HYP-179`)**: Seeded run-exclusive quests awarding Gold & Team Relics on completion plus 3-clue Observatory treasure trails.

## [1.5.0] — 2026-12-16
### Co-op Expansion (HYP-180..184, HYP-224, HYP-226, HYP-230, HYP-231)
- **Co-op Combo Strikes & Partner Bonds (`HYP-181`, `HYP-224`)**: Synchronizing attacks on the same target triggers a **CO-OP COMBO STRIKE** (+18% to +34% damage scaling with Partner Bond level).
- **Co-op Partner Rescue & Emergency Pokémon Lending (`HYP-180`, `HYP-230`)**: New `RESCUE` Co-op turn action revives a downed partner's lead at 40% HP; `lendEmergencyPokemon` transfers healthy reserve Pokémon between partners.
- **Co-op Support Aura & Gold Sharing (`HYP-183`, `HYP-184`, `HYP-226`)**: Healing moves share 20% restoration with your partner's active Pokémon; `shareGoldWithPartner` transfers Gold while building Partner Bond XP.
- **Co-op Coordinated Challenge Objectives (`HYP-182`, `HYP-231`)**: Raid & Wild Co-op encounters feature live coordinated objectives awarding a +250G bonus to both players upon completion.

## [1.4.0] — 2026-12-16
### Deep Content, Item Forge, Boss Phases & Battle QoL (HYP-146, 149, 158, 165, 167, 170, 171, 193, 194, 196, 198, 205, 206)
- **8-Tier Standardised Item Rarities, Cursed Items, Set Bonuses & Divine Pacts (`HYP-158`, `HYP-165`, `HYP-170`, `HYP-205`)**: Standardised 8-tier rarity scale, 4 Item Set Synergies (*Vampiric Lord*, *Precision Striker*, *Iron Citadel*, *Gilded Baron*), and Cursed/Divine Pacts in `src/data/contentExpansion.ts`.
- **Biome Environmental Battle Modifiers (`HYP-171`)**: All 16 biomes now apply thematic elemental battle modifiers.
- **Multi-Phase Boss Enrage (`HYP-167`)**: Bosses breaking half shields trigger a telegraphed Phase 2 Enrage surge.
- **Item Forge Crafting & Searchable Item Encyclopaedia (`HYP-198`, `HYP-206`)**: Added `ItemEncyclopediaModal` with live item search, category filtering, Relic/Set/Pact browser, and deterministic Item Forge crafting accessible from the Post-Wave Shop.
- **Battle QoL (`HYP-149`, `HYP-193`, `HYP-194`, `HYP-196`)**: Added live move damage previews (`~min–max`) in Fight menu, optional safe **AUTO** battle toggle for wild waves (auto-pauses on low HP/Bosses), and a **Leave / Skip Event** action on secret/mystery events.

## [1.3.0] — 2026-12-16
### Meta-Progression & Replayability Wave (HYP-116, HYP-185..190, HYP-197, HYP-229, HYP-232, HYP-234, HYP-235)
- **Permanent Player Skill Tree (`HYP-116`)**: 12 upgradeable skill nodes across Offense, Tactics, and Fortune branches funded by wave-earned Meta Shards, with in-game `MetaProgressionModal`.
- **Configurable Difficulty & Ascension Ladder (`HYP-185`, `HYP-229`)**: 4 difficulty presets (Relaxed, Standard, Veteran, Master) plus unlockable Ascension Levels A0–A10.
- **Daily Seeded Adventures, Challenge Modifiers, Randomiser & Corrupted Worlds (`HYP-186`, `HYP-188`, `HYP-232`, `HYP-235`)**: Deterministic daily seed & modifier, 5 stackable challenge modifiers, wild encounter randomiser, and post-clear Corrupted Worlds (2x Shiny/Form odds & Meta Shards).
- **Achievements, Species Mastery & Detailed Run History (`HYP-187`, `HYP-189`, `HYP-190`)**: 14 auto-evaluated achievements with shard/voucher rewards, per-species Mastery XP & Ranks, and 50-run history log.
- **Endless Milestone Bosses & 4-Tier Battle Speed (`HYP-234`, `HYP-197`)**: Apex Legendary Milestone Bosses every 50 waves past Wave 200 and `1x / 2x / 3x / 4x` adjustable battle playback speed.

## [1.2.0] — 2026-12-16
### Security, Privacy & QA Release Hardening (HYP-241..247, HYP-276..279)
- **Strict Save & Untrusted Input Validation (`HYP-277`)**: Added `src/services/saveValidator.ts` with 2 MB JSON size caps, recursive prototype-pollution stripping (`__proto__`/`constructor`/`prototype`), species/item/stat/currency clamping, and display-text sanitization across `storage.ts` and `multiplayerTransport.ts`.
- **Web Hosting & Network Hardening (`HYP-279`)**: Added strict Content Security Policy (CSP), `strict-origin-when-cross-origin` referrer policy, and pinch-zoom accessibility in `index.html`, plus 128 KB packet size caps and 30 pkt/sec rate limiting on remote multiplayer packets.
- **Privacy, Storage Controls & Release Readiness Docs (`HYP-242`, `HYP-243`, `HYP-244`, `HYP-245`, `HYP-246`, `HYP-247`, `HYP-276`, `HYP-278`)**: Added in-game `PrivacyAndTrustModal` with local-storage explanation, noncommercial fan-project notice, JSON export, and confirmed one-click local data erasure, plus `docs/SECURITY_AND_PRIVACY.md`.
- **Accessibility & Reduced Motion (`HYP-241`)**: Auto-detects `prefers-reduced-motion: reduce` on initial load and exposes a direct **MOTION: LOW/FULL** toggle on the Title Screen.

## [1.1.0] — 2026-12-16
### Added & Fixed (HYP-141..145, HYP-148, HYP-159..163, HYP-168..169, HYP-202, HYP-204, HYP-236, HYP-238)
- **2P Run Preservation & Reconnect (`HYP-141`)**: Persists `MultiplayerSessionSnapshot` (room code, role, room state, active Co-op battle), auto-reconnects on resume, re-syncs mid-battle/victory states, and shows a recoverable reconnect banner instead of downgrading to solo.
- **2P Classic Wave 200 Completion (`HYP-161`)**: Separates `progressionMode` (`classic` | `endless`) from `playerMode` (`solo` | `coop` | `versus`), finishes Classic runs cleanly at Wave 200, and syncs `RUN_VICTORY` across both clients.
- **Adventure Map Unification (`HYP-204`)**: All run modes (Classic, Endless, Co-op, Versus) now progress through the branching Adventure Map with seamless legacy save migration.
- **Personal Hall of Fame & Wave 200 Echo Boss (`HYP-168`, `HYP-169`)**: Immutable, idempotent Hall of Fame snapshots with an in-game inspector (`HallOfFameModal`) and Wave 200 Echo Champion finale.
- **Dedicated Team-Wide Relic Inventory (`HYP-202`) & Full-Team Incentives (`HYP-160`)**: 12 stackable Team Relics (6 slots), live Team Cohesion bonuses, generous bench EXP, Baton Amulet switch boosts, and soft-capped extreme single-mon item stacking.
- **Functional Enemy Held Items (`HYP-163`) & Late-Game Threat Scaling (`HYP-162`)**: Deterministic wave-scaled enemy held-item loadouts, smarter wave-aware Enemy AI, and Wave 60+ Classic / Wave 201+ Endless threat scaling.
- **Battle Polish (`HYP-142`, `HYP-143`, `HYP-144`, `HYP-145`, `HYP-148`, `HYP-159`, `HYP-236`, `HYP-238`)**: Synchronized full move-animation playback, unobstructed responsive Battle/Co-op HP HUDs, Multi-Hit Lens tracking & 2P Co-op support, explicit Continue action after evolution, full-party catch replacement modal, cohesive 2D Gen 5 sprite normalization, focus-visible styling, and 6 new signature move animation styles.

## [2.0.0-expansion] — `feat/major-expansion` (Isolated Development Branch)

### Added
- **Branching Adventure Map Mode (`adventure`)** ([src/engine/mapGenerator.ts](src/engine/mapGenerator.ts), [src/components/AdventureMapScreen.tsx](src/components/AdventureMapScreen.tsx)):
  - Seeded, deterministic 10-row branching DAG map generator across all 16 biomes with guaranteed full traversability (zero dead ends or unreachable nodes).
  - 11 node types: Wild, Trainer, Elite, Rival Checkpoint, Act Boss, Poké Centre, Travelling Merchant, Treasure Room, Mystery Event, Rare Secret Location, and Biome Fork portals.
  - Interactive SVG path visualization, biome-themed pixel-art backdrop, hover/tap node inspection, and party status sidebar.
- **54 Random Encounter Events** ([src/data/events.ts](src/data/events.ts), [src/engine/eventEngine.ts](src/engine/eventEngine.ts), [src/components/EventScreen.tsx](src/components/EventScreen.tsx)):
  - 54 distinct multi-choice events across Common, Rare, and Mythic rarities (Abandoned Labs, Fusion Chambers, Mega/Dynamax/Tera/Z/Primal shrines, Wandering Legendaries, Injured Pokémon, Cursed Chests, Gambling Dens, Move Tutors, Hidden Evo Stones, Ambushes, and Vitality-for-Enchantment Shrines).
  - Deterministic non-repeating selection (`seenEventIds`), resource/HP choice gating, and biome affinity support.
- **Procedural Pokémon Fusion & Unfusion** ([src/engine/fusionEngine.ts](src/engine/fusionEngine.ts), [src/components/FusionLabModal.tsx](src/components/FusionLabModal.tsx)):
  - Supports all 1,025 × 1,025 combinations procedurally: portmanteau naming, inherited typing, balanced 50/50 (+4% synergy) combined base stats, dual ability inheritance, merged move pools, shiny tier & custom form compatibility, and clean Unfusion.
  - Fusion Lineage details added to [src/components/InspectModal.tsx](src/components/InspectModal.tsx).
- **Persistent Adaptive Rivals** ([src/data/rivals.ts](src/data/rivals.ts), [src/engine/rivalEngine.ts](src/engine/rivalEngine.ts)):
  - 5 distinct rivals (*Kael, Lyra, Orion, Seraphina, Darius*) with unique archetypes, dialogue arcs, persistent seeded teams that catch, evolve, and equip items across checkpoints, and fair adaptation to player types observed in previous encounters.
- **Pokémon Transformation Mechanics** ([src/data/transformations.ts](src/data/transformations.ts), [src/engine/transformationEngine.ts](src/engine/transformationEngine.ts)):
  - Supports **Mega Evolution**, **Gigantamax**, **Dynamax**, **Terastallisation**, **Z-Moves**, **Primal Reversion**, **Ultra Burst**, and **Species Battle Forms** (Ash-Greninja, Aegislash Blade, Zygarde Complete, Zacian/Zamazenta Crowned, Palafin Hero, Ogerpon, Terapagos Stellar).
  - Strict anti-stacking (max 1 transformation per battle, no stacking on already-transformed Pokémon), temporary turn expiry (3 turns for Dynamax/G-Max, 1 turn for Z-Power Surge), and clean post-battle reset.
- **Complete Move Animation System & Gallery** ([src/data/moveAnimations.ts](src/data/moveAnimations.ts), [src/components/MoveAnimationLayer.tsx](src/components/MoveAnimationLayer.tsx), [src/components/AnimationGalleryModal.tsx](src/components/AnimationGalleryModal.tsx)):
  - 100% explicit animation assignment for every registered move in `src/data/moves.ts` across 17 bespoke visual styles (beams, streams, lightning bolts, tidal waves, seismic fissures, triple-claw slashes, orbiting swords, shields, heal pulses, rock barrages, toxic splashes, wind gusts, impact rushes, acoustic waves).
  - Supports `1x / 2x / 4x` speed, `reducedMotion`, `skipAnimations`, an in-game **Animation Gallery** previewer, and an automated Vitest coverage gate that fails if any move lacks an explicit animation.
- **Online Co-op & Versus Roguelite Multiplayer** ([src/engine/multiplayerEngine.ts](src/engine/multiplayerEngine.ts), [src/services/multiplayerTransport.ts](src/services/multiplayerTransport.ts), [src/components/MultiplayerLobbyModal.tsx](src/components/MultiplayerLobbyModal.tsx)):
  - Zero-cost P2P transport (BroadcastChannel for instant same-device multi-tab + serverless WebRTC DataChannel Offer/Answer pairing for cross-device play) preserving 100% offline single-player support.
  - Co-op 2v2 double battles, shared Bosses, deterministic route voting, Pokémon trading, and persistent multiplayer saves.
  - Versus Roguelite with shared seed, independent RNG streams, every-10-wave **temporary-state PvP checkpoints** (zero permanent damage to adventure parties), and Anti-Snowball Catch-Up bonuses.
- **Expanded Automated Test Suite** ([src/engine/__tests__/expansion.test.ts](src/engine/__tests__/expansion.test.ts)):
  - 22/22 tests passing across baseline + all expansion systems, including legacy v1 save backwards compatibility.

### Safeguards & Backwards Compatibility
- Created recoverable backup tag `backup/pre-expansion` on `main` (`d73356a`).
- All expansion state fields on `RunState`, `PokemonInstance`, and `MetaSave` are optional; legacy v1 saves load cleanly without data loss.
- Isolated on branch `feat/major-expansion` — not merged to `main` or deployed.
