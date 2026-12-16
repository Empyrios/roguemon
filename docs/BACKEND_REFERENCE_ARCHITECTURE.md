# Reusable Online Game Backend Reference Architecture (Weave Integration — `HYP-264`)

> Reference blueprint for future server-backed multiplayer, accounts, cloud saves, and verified community features across Roguemon and future Weave-themed original-monster games.

## 1. Architectural Separation
- **Deterministic Simulation Core (`src/engine/`)**: Pure TypeScript modules (`battleEngine`, `runEngine`, `multiplayerEngine`, `mapGenerator`, `relics`) run identically in browser clients and Node/Edge authoritative servers.
- **Transport Abstraction (`RoguemonTransport`)**: Swap MQTT-WSS P2P relay for an authenticated WebSocket room server without changing React UI or game rules.

## 2. Core Services (Future Online Phase)
1. **Auth & Sessions (`HYP-253`)**: Short-lived HTTP-only session cookies or JWTs with rotation, CSRF protection, and explicit role claims (`host` | `guest`).
2. **Authoritative Room Server (`HYP-240`)**: Validates room membership, enforces turn-action ordering, computes `resolveCoopBattleTurn` server-side, and broadcasts signed snapshots with monotonic `version` counters.
3. **Cloud Save & Conflict Resolution (`HYP-251`)**: Versioned JSONB save records scoped per authenticated `user_id` with optimistic concurrency (`expected_version`) and strict `saveValidator.ts` schema validation on both client and server.
4. **Verified Community Hall of Fame & Echoes (`HYP-166`, `HYP-209`, `HYP-233`)**: Private-by-default records with explicit opt-in publication, server-verified run seed/replay hash, minimal public display alias, and one-click withdrawal/deletion (`HYP-244`).

## 3. Security, Privacy & Rate-Limit Guardrails
- Strict input validation & size caps (2 MB saves, 128 KB packets).
- Per-user and per-room WebSocket rate limiting.
- Zero third-party ad/analytics SDKs; full data export and account erasure endpoints.
