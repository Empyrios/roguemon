# RogueMon — Security, Privacy, Threat Model & 46-Check Verification Matrix (`HYP-276`)

**Audit Date:** 2026-12-16  
**Scope:** Current static client/PWA build (`index.html`, `public/`, `src/`).  
**Deferred Scope (Explicitly Excluded from Deployed Claims):** Email accounts (`HYP-253`), cloud saves (`HYP-251`), private authenticated rooms (`HYP-240`), community Hall of Fame / Echo publishing (`HYP-166`, `HYP-209`), payments/monetization.  
**Notice:** This is an engineering evidence register, **not** a third-party security certification or legal clearance.

---

## 1. Architecture & Trust Boundaries

```
[Player Browser / PWA]
  ├── Boundary 1: localStorage (roguemon_meta_v1, roguemon_active_run_v1, roguemon_party_presets_v1, roguemon_mp_session_v1)
  │     └── Untrusted on read -> sanitized via src/services/saveValidator.ts
  ├── Boundary 2: User JSON Save Import (SaveBackupModal.tsx)
  │     └── Untrusted file/text -> 2 MB cap, stripDangerousKeys, clampFiniteInt, sanitizeRunState
  ├── Boundary 3: 2P Online Relay (src/services/multiplayerTransport.ts)
  │     ├── Public MQTT-over-WSS (broker.emqx.io:8084, broker.hivemq.com:8884)
  │     └── Same-origin BroadcastChannel (local multi-tab)
  │     └── Untrusted packets -> 128 KB cap, 30 pkt/sec rate limit, packet-id dedup, stripDangerousKeys, sanitizeDisplayText
  └── Boundary 4: Static Hosting & External Asset CDNs (index.html CSP)
        ├── GitHub Pages static bundle
        ├── External sprite CDNs (raw.githubusercontent.com, play.pokemonshowdown.com)
        └── Google Fonts (fonts.googleapis.com, fonts.gstatic.com)
```

### Key Threat & Abuse Cases (Current Client-Only Build)
1. **Malicious / Corrupt Save Import (Prototype Pollution, DoS, NaN/OOB Injection):** Mitigated by `safeParseJson` (2 MB limit + `stripDangerousKeys`) and `sanitizeRunState` / `sanitizePokemonInstance` clamping all numeric fields and validating species/item/biome IDs (`src/engine/__tests__/security.test.ts`).
2. **Untrusted Multiplayer Packet Flood / Spoofing / XSS:** Mitigated on client ingestion by 128 KB size cap, 30 pkt/s sliding-window rate limit, packet ID deduplication, `stripDangerousKeys`, and `sanitizeDisplayText`. **Residual Risk (High — Blocked by `HYP-240`):** Public MQTT brokers have no room authentication or server-side game authority; anyone guessing a 6-char room code can observe/inject packets. Competitive integrity cannot be guaranteed client-side alone.
3. **Cross-Site Scripting (XSS):** React JSX auto-escaping + `sanitizeDisplayText` stripping `<`, `>`, and control chars + `index.html` Content-Security-Policy (`object-src 'none'`, `base-uri 'self'`). **Residual Risk (Low):** CSP currently permits `'unsafe-inline'` for Vite/Tailwind compatibility.
4. **Third-Party Metadata Leakage:** External requests to Google Fonts, GitHub raw, Pokemon Showdown, and public MQTT brokers transmit client IP to third parties. Documented in `PrivacyAndTrustModal.tsx` and `docs/ASSET_AND_DEPENDENCY_AUDIT.md`.

---

## 2. Consolidated 46-Check Security & Engineering Matrix (`S01–S18`, `A01–A20`, `E01–E08`)

> Legend: **Pass** (verified in current build with code/test evidence), **Fail** (known gap blocking public release), **Unknown** (requires external/hosting verification), **N/A** (deferred backend/account/payment scope not deployed).

### 2.1 Security Controls (`S01–S18`)

| ID | Control Area | Status | Evidence / Code Reference | Residual Risk / Blocker |
|---|---|---|---|---|
| **S01** | Trust boundaries & threat model documented | **Pass** | `docs/SECURITY_AND_PRIVACY.md` §1 | Re-verify when backend phase begins (`HYP-264`). |
| **S02** | Authentication & session management | **N/A** | No user accounts or server sessions deployed | Blocked for account phase by `HYP-253`. |
| **S03** | Authorization & room access control | **Fail (Public MP)** | Public MQTT room code only (`multiplayerTransport.ts`) | **High risk** for public multiplayer; private authenticated rooms deferred to `HYP-240`. |
| **S04** | Input validation & schema enforcement | **Pass** | `src/services/saveValidator.ts`, `src/engine/__tests__/security.test.ts` | Tested against prototype pollution, NaN, OOB, invalid species/items. |
| **S05** | Output encoding & XSS prevention | **Pass** | React JSX escaping + `sanitizeDisplayText` + CSP in `index.html` | Low risk: `'unsafe-inline'` in CSP `script-src`/`style-src`. |
| **S06** | Injection prevention (SQL/NoSQL/Cmd) | **N/A** | Pure static client; zero database or shell execution | Re-evaluate on backend launch (`HYP-251`/`HYP-264`). |
| **S07** | Secrets management | **Pass** | 0 API keys/tokens/secrets in repo or `dist/` (`git grep` verified) | Maintain pre-commit secret scanning in CI. |
| **S08** | Transport security (HTTPS/WSS) | **Pass** | All external URLs in `index.html`, `sprites.ts`, `multiplayerTransport.ts` use `https://` or `wss://` | Public MQTT broker TLS depends on broker operator. |
| **S09** | Client-side storage safety | **Pass** | No secrets/PII in `localStorage`; read path sanitized via `saveValidator.ts` & `storage.ts` | Local tampering affects only local single-player state. |
| **S10** | Rate limiting & abuse throttling | **Pass (Client) / Fail (Server)** | Client ingress capped at 30 pkt/s & 128 KB (`multiplayerTransport.ts`) | Server-side rate limiting deferred to `HYP-240`. |
| **S11** | Replay & duplicate action protection | **Pass (Client)** | Packet-ID dedup set (`seenPacketIds`), one-time event/reward flags (`seenEventIds`, `claimedRewards`) | Authoritative server idempotency deferred to `HYP-240`. |
| **S12** | Error handling & safe recovery | **Pass** | `try/catch` around JSON parse, storage, audio, transport; graceful fallback defaults | No stack traces exposed to end users. |
| **S13** | Logging & telemetry hygiene | **Pass** | Zero third-party analytics/trackers; no sensitive data logged to console | Verify zero noisy debug logs in production builds. |
| **S14** | CSP & browser security headers | **Pass (Meta) / Unknown (HTTP)** | Meta CSP & `strict-origin-when-cross-origin` in `index.html` | GitHub Pages does not allow custom HTTP response headers (`HSTS` handled by GitHub). |
| **S15** | File upload / import safety | **Pass** | JSON import capped at 2 MB (`MAX_SAVE_JSON_BYTES`), parsed safely without `eval` | Covered by `security.test.ts`. |
| **S16** | CORS & cross-origin isolation | **Pass** | Static assets & read-only sprite fetches; no credentialed cross-origin API calls | Re-verify when backend API is introduced. |
| **S17** | Dependency & supply-chain audit | **Pass (Prod) / Fail (Dev)** | `docs/ASSET_AND_DEPENDENCY_AUDIT.md` (`0` prod vulns; `4` dev-only `vitest` advisories) | Schedule scoped `vitest` major upgrade; remove unused `peerjs`/`trystero`. |
| **S18** | Incident response & data deletion | **Pass (Local)** | One-click local data export & full wipe in `PrivacyAndTrustModal.tsx` | Server-side deletion workflow deferred to `HYP-253`/`HYP-251`. |

### 2.2 Application & Game Integrity Controls (`A01–A20`)

| ID | Control Area | Status | Evidence / Code Reference | Residual Risk / Blocker |
|---|---|---|---|---|
| **A01** | Deterministic PRNG & seed isolation | **Pass** | `src/engine/prng.ts` (`SeededRng`), independent Versus streams | Verified by automated tests. |
| **A02** | Authoritative battle rule validation | **Pass (Local)** | `canActivateTransformation`, `battleEngine.ts` validate actions outside UI | Server authority deferred to `HYP-240`. |
| **A03** | Currency & inventory bounds | **Pass** | `clampFiniteInt` on gold, bag quantities, held-item stacks (`saveValidator.ts`) | Verified in `security.test.ts`. |
| **A04** | Save migration & backward compatibility | **Pass** | Default-coalescing loaders in `src/services/storage.ts` (`loadMeta`, `loadActiveRun`) | Existing v1.x saves load cleanly without data loss. |
| **A05** | Corrupt save rollback / recovery | **Pass** | Invalid/corrupt JSON returns `null` / safe defaults without crashing UI | Verified in `security.test.ts`. |
| **A06** | Party preset rule enforcement | **Pass** | Presets revalidated against unlocks, budget, mode & duplicates on load (`StarterDraft.tsx`) | Cannot bypass draft rules or mutate active runs. |
| **A07** | Reward & unlock idempotency | **Pass** | One-time event/awakening/inherited-trait/curated-challenge completion flags | Reloading does not duplicate unlocks/rewards. |
| **A08** | Echo Arena / practice isolation | **Pass** | Arena/rematch runs on isolated encounter state without mutating active run or Hall of Fame | Verified by automated tests & UI flow. |
| **A09** | Co-op trade atomicity & validation | **Pass** | Trade offer/accept verifies valid party slots and prevents duplicate swaps (`App.tsx`) | Client-mediated until `HYP-240`. |
| **A10** | Co-op shared draft budget enforcement | **Pass** | Host-authoritative `validateJointCoopDraftBudget` blocks overspending/duplicates | Verified by 2-client playtest (`HYP-225`). |
| **A11** | Versus checkpoint snapshot restoration | **Pass** | Pre-duel HP/PP/status restored after PvP checkpoint; no duplicate duel on reload (`HYP-130`) | Verified by unit tests & 2-client playtest. |
| **A12** | Multiplayer disconnect & resync safety | **Pass** | Heartbeat timeout, `RESYNC_REQUEST`, explicit partner status, no silent solo downgrade | Re-verify under authenticated backend (`HYP-240`). |
| **A13** | Competitive leaderboard / community integrity | **N/A** | Deferred (`HYP-166`, `HYP-209`) | Do not claim verified client-only competitive rankings. |
| **A14** | Account / cloud save isolation | **N/A** | Deferred (`HYP-251`, `HYP-253`) | Not deployed. |
| **A15** | Payment / purchase integrity | **N/A** | Zero monetization or payment processing | Not deployed (`HYP-246`). |
| **A16** | Anti-spoiler / hidden info separation | **Pass** | `explainPokemonInteractions` inspects owned/visible state without leaking hidden enemy data | Verified in `HYP-192`. |
| **A17** | Softlock prevention (evolutions, sequences, events) | **Pass** | Safe Continue/skip/fallback paths on evolution, battle sequences, and decline routes | Verified across `HYP-203`, `HYP-164`, `HYP-239`. |
| **A18** | Reduced motion & accessibility compliance | **Pass** | `prefers-reduced-motion`, manual Reduced Motion & Skip Animations toggles, keyboard nav | Verified in `HYP-238`, `HYP-239`. |
| **A19** | Asset IP & permission compliance | **Fail (Public Release)** | `docs/ASSET_AND_DEPENDENCY_AUDIT.md` flags external Pokémon sprites/data as Restricted IP | Blocks public commercial release (`HYP-245`). |
| **A20** | Privacy notice & user data controls | **Pass (Local)** | `PrivacyAndTrustModal.tsx` discloses local storage, external CDNs, and provides export/wipe | Update notices before adding accounts/cloud saves (`HYP-246`). |

### 2.3 Engineering Quality Controls (`E01–E08`)

| ID | Control Area | Status | Evidence / Code Reference | Residual Risk / Notes |
|---|---|---|---|---|
| **E01** | Modularity & engine/UI separation | **Pass** | Pure TypeScript engines in `src/engine/`, data in `src/data/`, React UI in `src/components/` | `src/App.tsx` is large and should be incrementally decomposed in future refactors. |
| **E02** | Strict TypeScript & build cleanliness | **Pass** | `npm run typecheck` (`tsc --noEmit`) & `npm run build` pass with 0 errors | Verified on exact release candidate commit. |
| **E03** | Stable entity identities & state immutability | **Pass** | Unique `uid` per `PokemonInstance`, immutable Hall of Fame snapshots, deterministic map node IDs | Verified in `HYP-210`, `HYP-211`. |
| **E04** | Dead-code & unused dependency review | **Pass (Documented)** | All previously unwired `qolAndPresets.ts` & `exceptionalCreatures.ts` helpers wired into production UI; unused `peerjs`/`trystero` flagged in `HYP-245` | Remove unused `peerjs`/`trystero` in dedicated dependency cleanup. |
| **E05** | Explicit errors & README/doc accuracy | **Pass** | `README.md`, `docs/SECURITY_AND_PRIVACY.md`, `docs/ASSET_AND_DEPENDENCY_AUDIT.md`, `docs/BACKEND_REFERENCE_ARCHITECTURE.md` | Keep docs synced with each version bump. |
| **E06** | Lockfile & runtime support hygiene | **Pass (Prod) / Action (Dev)** | `package-lock.json` committed; Node/Vite/React 19 supported; `vitest` upgrade queued | See `docs/ASSET_AND_DEPENDENCY_AUDIT.md` §2. |
| **E07** | Automated test coverage & regression suite | **Pass** | `vitest run` covering battle, map, meta, security, transforms, exceptional creatures, Echo, Boss Rush, Co-op & Versus | Expanded with targeted regression tests for all audited tickets. |
| **E08** | Independent review & release verification | **Pass (Current Build)** | Re-verified against Pete's independent v1.8.0 source audit with live browser & 2-client playtests | Public commercial release remains gated on `HYP-245` (IP) and `HYP-240` (private MP). |

---

## 3. Privacy & Vendor Inventory Summary (`HYP-242`)
- **Cookies / Trackers / Ads:** None.
- **PII Collected:** None (no emails, accounts, or analytics). Ephemeral 2P nicknames are user-chosen display strings sanitized before display.
- **External Network Endpoints:**
  1. `https://raw.githubusercontent.com/PokeAPI/sprites/...` (sprite images)
  2. `https://play.pokemonshowdown.com/sprites/...` (sprite images)
  3. `https://fonts.googleapis.com` & `https://fonts.gstatic.com` (web fonts)
  4. `wss://broker.emqx.io:8084/mqtt` & `wss://broker.hivemq.com:8884/mqtt` (optional 2P online rooms only)
