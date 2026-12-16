# Roguemon — Security, Privacy & Release Readiness (v1.2.0)

> Covers Linear issues `HYP-241`, `HYP-242`, `HYP-243`, `HYP-244`, `HYP-245`, `HYP-246`, `HYP-247`, `HYP-276`, `HYP-277`, `HYP-278`, and `HYP-279`.

## 1. Trust Boundaries & Threat Model (`HYP-276`)
Roguemon is a **client-side static PWA** with zero proprietary backend servers, zero user accounts, and zero payment processing.
- **Boundary 1 — Browser Local Storage (`localStorage`)**: Stores `roguemon_meta_v1`, `roguemon_active_run_v1`, `roguemon_mp_session_v1`, and `roguemon_multiplayer_room_v1`. Treated as untrusted on read; sanitized through `src/services/saveValidator.ts`.
- **Boundary 2 — User JSON Save Import (`SaveBackupModal`)**: Untrusted external JSON files are size-capped (2 MB), stripped of `__proto__`/`constructor`/`prototype` keys, and clamped to valid species, item, level, HP, and currency bounds (`HYP-277`).
- **Boundary 3 — 2P Online Relay (`multiplayerTransport.ts`)**: Optional 2-player rooms communicate over public MQTT-over-WSS brokers (`broker.emqx.io`, `broker.hivemq.com`) and same-device `BroadcastChannel`. Incoming packets are size-capped (128 KB), rate-limited (30 packets/sec), deduplicated, and stripped of dangerous keys/HTML characters (`HYP-279`).
- **Boundary 4 — Static Hosting & External Sprite CDNs**: Hosted statically on GitHub Pages with Content Security Policy (`index.html`), strict referrer policy, and HTTPS-only external sprite fetches.

## 2. Data, Cookies & Vendor Inventory (`HYP-242`, `HYP-243`, `HYP-244`, `HYP-247`)
- **Cookies / Analytics / Ads**: None. Zero third-party trackers, zero advertising SDKs, zero analytics beacons.
- **Personal Data**: No emails, passwords, real names, or account identifiers are collected. Optional player nicknames in 2P rooms are ephemeral, sanitized display labels.
- **Local Storage Controls**: Players can inspect what is stored locally, export all save data as JSON, or erase all local data in one click via the in-game **Privacy & Trust** modal (`src/components/PrivacyAndTrustModal.tsx`).
- **Children & Safety**: Noncommercial fan project with no open public chat, no accounts, and no monetization.

## 3. Secrets, Logs & Environment Boundaries (`HYP-278`)
- Zero API keys, tokens, or secrets exist in the repository or client bundle.
- Production runtime avoids logging sensitive state or raw user inputs to `console`.

## 4. Asset & Dependency Audit (`HYP-245`, `HYP-246`)
- **Code & UI**: Original TypeScript/React/Tailwind codebase.
- **NPM Dependencies**: `react`, `react-dom`, `framer-motion`, `lucide-react`, `mqtt`, `peerjs`, `trystero`, `tailwindcss`, `vite`, `vitest`, `typescript` — all MIT / Apache-2.0 / ISC permissive open-source licenses.
- **External Sprites**: Loaded dynamically over HTTPS from community PokeAPI / Pokémon Showdown sprite repositories for this **noncommercial** fan project; not redistributed commercially.

## 5. Accessibility, Reduced Motion & Performance Gate (`HYP-241`)
- Respects `prefers-reduced-motion: reduce` automatically on initial load and provides manual **Reduced Motion** and **Skip Animations** toggles in Settings/Title/Pause menus.
- Keyboard navigation (`useKeyboardNav`) + high-contrast `:focus-visible` rings across interactive controls.
- Mobile safe-area insets (`safe-top`, `safe-bottom`, `safe-x`) and responsive `>=40px` touch targets.
