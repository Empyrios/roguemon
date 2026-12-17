# Roguemon Changelog

## [1.9.2] — 2026-12-17
- **60fps HTML5 Canvas VFX Engine**: Rebuilt `MoveAnimationLayer.tsx` on a hardware-accelerated `<canvas>` with additive-blended (`lighter`) beams, procedural multi-fork lightning bolts, tapered anime slash arcs, 3D orbiting pixel blades, intertwined dragon helices, falling meteors, shockwave rings, and physics particles across all 23 move styles.
- **Creature Squash-and-Stretch, Hitstop & Ball Arc**: Upgraded `BattleScreen.tsx` with 5-beat creature poses (`windup`, `lunge`, `cast`, `idle`), white hit-flash + squash-and-stretch knockback, 75ms impact hitstop on crits/super-effective hits, and parabolic Pokéball throws.

## [1.9.1] — 2026-12-17
- **Persistent Version Watermark**: Added an always-visible, non-blocking `v{version}` badge in the bottom-right corner across all game screens, automatically synced with `package.json`.
- **Documentation**: Updated `README.md` badges to reflect `v1.9.1` and `84/84` passing Vitest checks.

## [1.9.0] — 2026-12-17
### Visual, UI/UX & Animation Overhaul (Design Follow-up `#126`–`#135`)
- **Battle HUD & Tactical Control Deck (`#128`, `#135`)**: Redesigned Enemy & Player HUD cards with obsidian-glass layering, embedded animated portrait chips, type-adaptive ambient glows, glossy multi-stop HP bars with delayed damage trails, low-HP heartbeat glow, rolling numeric counters, sliding spring tab bar (`Fight / Ball / Party / Run`), cursor-spotlight elemental Move Cards, and polished Pokéball & Party switcher cards.
- **5-Beat Combat Animations & Living Biomes (`#132`)**: Structured `MoveAnimationLayer.tsx` around Anticipation → Travel/Contact → Impact → Recovery with dedicated secondary effects (stat buffs/debuffs, healing, boss shield shatter, status, recoil) and added lightweight biome-specific atmospheric layers across all 16 biomes in `BattleBackdrop.tsx` (drifting leaves, snow, embers, fireflies, water shimmer, mist, sparks, stars).
- **Adventure Map Semantic Zoom & Traversal (`#129`)**: Added Overview / Standard / Detail semantic zoom levels, curved SVG route paths with animated active dashes, risk/reward badges, and an animated Lead Pokémon avatar that glides along the chosen path.
- **8-Tier Rarity Reveals, Equipment Preview & Inspection (`#126`, `#127`, `#130`)**: Added colour + non-colour glyph `RarityBadge` across all 8 approved tiers (Normal Grey → Primordial Rainbow), proportionate skippable reward reveals and side-by-side equipment previews in `ShopScreen.tsx`, visual stat bars with Nature indicators in `InspectModal.tsx`, and a 3-branch connected Skill Tree with sticky Upgrade Preview inspector in `MetaProgressionModal.tsx`.
- **Cinematic Encounters, Hall of Fame & Multiplayer/Save Visibility (`#131`, `#133`, `#134`)**: Added always-skippable non-blocking `CinematicOverlay` banners (Boss/Rival/Echo Finale/Exceptional/Transformations), explicit 2P connection status pills (`SYNCED` / `RECONNECTING…` / `WAITING P2` / `OFFLINE`) and `SaveStatusPill` indicators, and live Pause accessibility `SquashSwitch` controls (`Reduced Motion`, `Screen Shake`, `Screen Flash`, `Large Text`) with full save backwards compatibility (84/84 automated tests passing).

## [1.8.1] — 2026-12-16
### v1.8.0 Audit Reconciliation, Full UI/Engine Wiring & Verification (`HYP-127`, `HYP-164`, `HYP-192`, `HYP-199`, `HYP-203`, `HYP-208`, `HYP-210`–`216`, `HYP-218`, `HYP-225`, `HYP-227`–`228`, `HYP-238`–`239`)
- **Live Rules & Interaction Inspector (`HYP-192`)**: Wired `explainPokemonInteractionsStructured` into `InspectModal.tsx` with live active/inactive conditional ability states, item stack counts/caps, set synergies, form passives, and enemy-spoiler protection.
- **Party Presets in Starter Draft (`HYP-199`)**: Wired named Save / Load / Delete preset controls into `StarterDraft.tsx` with `validatePartyPresetForDraft` (enforcing starter unlocks, point budgets, duplicates, partner picks, and malformed data safety).
- **Boss Rush 3-Act Map Mode (`HYP-227`)**: Added selectable `Boss Rush · 3-Act` mode wired to `generateBossRushMap`, restricted 35% recovery between acts, and Act 3 victory rewards while preserving Classic/Endless saves.
- **Divine Shrine of Arceus & Ancient Guardians (`HYP-164`, `HYP-212`)**: Added late-game gated (`minWave: 30`) Divine Shrine encounter for catchable Ancient Arceus (`#493`), `ancient_guardian_shrine`, and 3 functional Forgotten Abilities (`primordial_echo`, `fossil_carapace`, `temporal_drift`) with tactical trade-offs.
- **Exceptional Individuals, Awakening, Bond Surge & Inherited Traits (`HYP-213`–`216`, `HYP-218`)**: Wired seeded Alpha/Perfect/Ancient encounters, once-only within-run Awakened Passives, per-individual Run Bond (`bond_surge`), and permanently unlockable/equippable Inherited Traits.
- **Branching Custom Evolutions (`HYP-203`)**: Added biome/item/battle-mastery branching choices & preview UI in `EvolutionModal` with item consumption and custom-form evolution paths.
- **Move Customisation Forge (`HYP-208`)**: Expanded to all 4 upgrade types (`pp_boost`, `multi_strike`, `siphon_heal`, `spread_arc`), wired into `ShopScreen.tsx`, `arcane_move_forge` event, and `battleEngine.ts`.
- **Isolated Echo Arena, Strongest Rematch & Local Curated Trials (`HYP-210`, `HYP-211`, `HYP-207`)**: Wired Echo Arena & Strongest Historical Rematch into `HallOfFameModal.tsx` on isolated `arenaRun` state (never mutating active runs or Hall of Fame), plus 3 versioned local Curated Echo Challenges with engine-enforced restrictions.
- **Joint Co-op Shared Budget, Asymmetric Roles & Transport Hardening (`HYP-225`, `HYP-228`, `HYP-130`)**: Wired real-time 16-pt shared Co-op starter draft (`COOP_DRAFT_SYNC`), Vanguard/Tactician role assignment (`ASYMMETRIC_ROLE_ASSIGN`), Versus independent Guest RNG stream, `VERSUS_ELIMINATED` notice, and `worker-src 'self' blob:` CSP fix in `index.html`.
- **Animation & Security/Asset Audits (`HYP-238`, `HYP-239`, `HYP-245`, `HYP-276`)**: Published `docs/ANIMATION_COVERAGE_MATRIX.md` (161/161 moves + 10 sequence states), `docs/ASSET_AND_DEPENDENCY_AUDIT.md`, and the 46-check security/engineering matrix in `docs/SECURITY_AND_PRIVACY.md`.

### Outstanding Review Tickets & Deferred Scope (Not Closed in v1.8.1)
- **`HYP-207` (In Review)**: Local versioned Curated Echo Challenges are complete and verified; online community-published Echo teams remain deferred to `HYP-209` / `HYP-166`.
- **`HYP-130` (In Review)**: 2P Co-op end-to-end sync, Joint Shared Budget, Asymmetric Roles, Versus independent RNG, and safe PvP checkpoint snapshots are verified; full 2-client Stage 199/200 Versus Final Championship playtest, owner elimination/tie policy confirmation, and private authenticated rooms (`HYP-240`) remain open.
- **`HYP-245` (In Review — Release Blocker)**: Full asset/dependency audit completed (0 prod npm vulnerabilities; 4 dev-only `vitest` advisories); external Pokémon sprites/data are flagged as Restricted IP and `public/backgrounds/*.jpg` as Unknown provenance before any public commercial distribution.
- **`HYP-276` (In Review — Release Gate)**: 46-check security/engineering matrix completed; public-release gates remain open pending `HYP-240`, `HYP-245`, and deferred backend/account features (`HYP-253` accounts/auth, `HYP-251` cloud saves, `HYP-166`/`HYP-209` community services).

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
