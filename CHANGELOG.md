# Roguemon Changelog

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
