# RogueMon — Asset, Licence & Dependency Audit (`HYP-245`)

**Audit Date:** 2026-12-16  
**Scope:** Exact repository state (`package.json`, `package-lock.json`, `index.html`, `public/`, `src/`).  
**Standard:** P17 (Asset & IP Permissions), S17 (Dependency & Supply-Chain Provenance), E06 (Supported Runtime & Lockfile Hygiene).  
**Disclaimer:** Noncommercial fan-project intent is **not** treated as licence permission. This document inventories actual assets, external requests, and dependencies with honest classification (`Verified`, `Unknown`, `Restricted`) and release-blocking dispositions.

---

## 1. Per-Asset & External Request Permission Inventory

| Asset / Category | Location / Source | Licence / Permission Status | Classification | Attribution / Distribution Constraints | Replacement / Release Disposition |
|---|---|---|---|---|---|
| **Application Source Code** | `src/**/*.ts`, `src/**/*.tsx`, `src/index.css` | Original project codebase | **Verified** | Authored in repository | Clear for distribution. |
| **Procedural Audio SFX** | `src/services/audio.ts` | 100% procedural WebAudio API synthesis (0 external audio files) | **Verified** | Original code; no third-party audio samples | Clear for distribution. |
| **Move & Battle Visual Effects** | `src/components/MoveAnimationLayer.tsx`, `src/data/moveAnimations.ts` | Original CSS/SVG/Framer Motion procedural effects | **Verified** | Original code; no external sprite sheets | Clear for distribution. |
| **App Icons (SVG/PNG)** | `public/icons/icon.svg`, `icon-192.png`, `icon-512.png` | Original simple geometric PWA icons | **Verified** | Project-authored | Clear for distribution. |
| **Icon Library (`lucide-react`)** | `node_modules/lucide-react` | ISC Licence | **Verified** | Retain ISC notice in licence bundle | Clear for distribution. |
| **Web Fonts (`Press Start 2P`, `Silkscreen`, `Inter`)** | `index.html` → `https://fonts.googleapis.com` & `https://fonts.gstatic.com` | SIL Open Font License 1.1 (OFL-1.1) | **Verified (Licence) / Privacy Note** | OFL-1.1 permits bundling & redistribution; external CDN requests expose user IP to Google | **Recommended before public release:** Self-host `.woff2` font files in `public/fonts/` to eliminate third-party font CDN requests. |
| **Biome Backgrounds (16 JPGs) & Title Logo** | `public/backgrounds/*.jpg` (16 files), `public/icons/logo.jpg` | No upstream provenance manifest or licence file recorded in repo | **Unknown** | Must confirm original generation / commercial usage rights and absence of third-party trademarks | **Action required before public release:** Owner to record provenance/licence receipt or replace with verified original artwork. |
| **Creature Sprites (External CDNs)** | `src/data/sprites.ts` → `https://raw.githubusercontent.com/PokeAPI/sprites/...` & `https://play.pokemonshowdown.com/sprites/...` | Third-party copyrighted Pokémon character likenesses & sprites (Nintendo / Creatures / GAME FREAK). PokeAPI/Showdown repos do not grant commercial/public redistribution rights to Pokémon IP. | **Restricted (Release Blocker)** | Cannot be redistributed or published commercially/publicly without rights-holder licence. Noncommercial intent is **not** permission. | **Blocks public commercial release.** Replace with original, permission-cleared monster sprite pack before any public distribution. |
| **Species / Move / Ability / Item Catalog Data** | `src/data/allSpecies.json`, `src/data/moves.ts`, `src/data/abilities.ts`, `src/data/items.ts`, `src/data/transformations.ts` | Contains Pokémon trademarks, species names, and franchise terminology | **Restricted (Release Blocker)** | Third-party franchise trademarks & game terminology | **Blocks public commercial release.** Replace with original monster/move/item IP before public distribution. |
| **Public MQTT-over-WSS Relays** | `src/services/multiplayerTransport.ts` → `wss://broker.emqx.io:8084/mqtt`, `wss://broker.hivemq.com:8884/mqtt` | Public community test brokers (no SLA, no auth) | **Restricted (Production Risk)** | Not suitable for authenticated or private production multiplayer | Local/dev testing only; replace with owned authenticated relay before public release (`HYP-240`). |

---

## 2. Direct & Transitive NPM Dependency Audit (`S17`, `E06`)

### 2.1 Lockfile & Provenance Summary
- **Lockfile:** `package-lock.json` present and committed.
- **Total locked packages:** `251` (`62` production, `190` dev, `82` optional, `0` unknown licences).
- **Direct Production Dependencies (`package.json`):**
  - `react` (`^19.0.0`, MIT) — Active, legitimate, supported.
  - `react-dom` (`^19.0.0`, MIT) — Active, legitimate, supported.
  - `framer-motion` (`^12.4.7`, MIT) — Active, legitimate, supported.
  - `lucide-react` (`^0.475.0`, ISC) — Active, legitimate, supported.
  - `mqtt` (`^5.17.0`, MIT) — Active, legitimate, used by `src/services/multiplayerTransport.ts`.
  - `peerjs` (`^1.5.5`, MIT) — **Unused in `src/`** (0 imports). Flagged for scoped removal in cleanup pass.
  - `trystero` (`^0.27.0`, MIT) — **Unused in `src/`** (0 imports). Flagged for scoped removal in cleanup pass.
- **Direct Dev Dependencies (`package.json`):**
  - `vite` (`^6.1.0`, MIT), `@vitejs/plugin-react` (`^4.3.4`, MIT), `tailwindcss` (`^4.0.6`, MIT), `@tailwindcss/vite` (`^4.0.6`, MIT), `typescript` (`^5.7.3`, Apache-2.0), `vitest` (`^3.0.5`, locked `3.2.7`, MIT), `@types/react` (`^19.0.8`, MIT), `@types/react-dom` (`^19.0.3`, MIT).

### 2.2 Transitive Licence Distribution (251 Locked Packages)
| Licence | Count | Scope | Notes |
|---|---:|---|---|
| `MIT` | 217 | Prod & Dev | Permissive |
| `MPL-2.0` | 12 | **Dev only** (`lightningcss` + platform binaries) | File-level weak copyleft; build tool only, not bundled into `dist/` |
| `ISC` | 11 | Prod & Dev | Permissive |
| `Apache-2.0` | 4 | Prod & Dev | Permissive |
| `BSD-3-Clause` | 3 | Prod & Dev | Permissive |
| `0BSD` | 2 | Dev | Permissive |
| `CC-BY-4.0` | 1 | **Dev only** (`caniuse-lite@1.0.30001833`) | Build-time CSS browser target data only; not bundled into `dist/` |
| `BlueOak-1.0.0` | 1 | **Dev only** (`graceful-fs@4.2.12`) | Permissive build tool dependency |
| `UNKNOWN` | 0 | — | All 251 packages declare valid SPDX identifiers |

### 2.3 `npm audit` Vulnerability & Reachability Disposition (Run 2026-12-16)
- **Production runtime (`dist/`) advisories:** **0** (`prod: 62`, 0 critical, 0 high, 0 moderate, 0 low).
- **Development-only (`vitest` test runner) advisories:** **3 affected packages / 4 advisories**:

| Package | Advisory ID | Severity | Direct / Transitive | Reachability in RogueMon | Fix Available | Disposition |
|---|---|---|---|---|---|---|
| `tinypool` | `GHSA-5gmw-xhrv-c9v3` | **Critical** | Transitive (via `vitest`) | **Not reachable in production.** Dev-only unit test worker pool; never bundled into `dist/` or exposed to untrusted input. | `vitest@5.1.2` (semver major) | **Accepted for local dev only; schedule scoped `vitest` major upgrade** with full test-suite verification (avoid unvetted blanket migration). |
| `tinypool` | `GHSA-85c8-ppgw-ccpr` | **Critical** | Transitive (via `vitest`) | **Not reachable in production.** Dev-only unit test worker pool (`run()` options). | `vitest@5.1.2` (semver major) | Same as above. |
| `@vitest/mocker` / `vitest` | `GHSA-82fw-gwwq-j7x9` | **Moderate** | Direct/Transitive (`vitest`) | **Not reachable in production.** Dev-only mock server redirect path traversal; no exposed dev server in production. | `vitest@5.1.2` (semver major) | Same as above. |
| `@vitest/mocker` | `GHSA-qxg6-89mg-rqv8` | **Moderate** | Transitive (`vitest`) | **Not reachable in production.** Dev-only manual mock registration. | `vitest@5.1.2` (semver major) | Same as above. |

---

## 3. Public Release Gate Summary (`HYP-245`)
1. **Verified & Clear:** Original TS/React codebase, procedural WebAudio SFX, original CSS/SVG battle animations, PWA icons, and all 62 production npm dependencies (0 runtime vulnerabilities, 100% permissive MIT/ISC/Apache-2.0/BSD licences).
2. **Release Blockers Identified & Documented:**
   - External Pokémon sprites (`PokeAPI`, `Pokemon Showdown`) and franchise data (`allSpecies.json`, moves/abilities) are **Restricted IP** — must be replaced with original permission-cleared monster assets & data before any public/commercial release.
   - `public/backgrounds/*.jpg` and `public/icons/logo.jpg` are **Unknown provenance** — require owner confirmation or replacement before public release.
   - Google Fonts external CDN requests should be self-hosted before public release.
   - Dev-only `vitest` advisories are documented with zero production reachability; schedule a dedicated `vitest` upgrade PR.
