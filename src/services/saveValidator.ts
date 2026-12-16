import { PokemonInstance, RunState } from '../types/pokemon';
import { getSpecies } from '../data/species';
import { ITEMS } from '../data/items';
import { BIOMES } from '../data/biomes';

export const MAX_SAVE_JSON_BYTES = 2 * 1024 * 1024; // 2 MB hard cap
export const MAX_PACKET_BYTES = 128 * 1024; // 128 KB hard cap per multiplayer packet
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Strip dangerous prototype-pollution keys recursively from untrusted JSON objects (HYP-277).
 */
export function stripDangerousKeys<T>(value: T, depth = 0): T {
  if (depth > 16 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((v) => stripDangerousKeys(v, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(k)) continue;
    clean[k] = stripDangerousKeys(v, depth + 1);
  }
  return clean as T;
}

/**
 * Sanitize untrusted display text (player names, nicknames, chat pings) to prevent control-char/HTML injection.
 */
export function sanitizeDisplayText(input: unknown, maxLength = 24, fallback = 'Trainer'): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Validate a room code (4-12 uppercase alphanumeric characters).
 */
export function isValidRoomCode(code: unknown): code is string {
  return typeof code === 'string' && /^[A-Z0-9]{4,12}$/.test(code.trim().toUpperCase());
}

export function clampFiniteInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

/**
 * Validate and sanitize a PokemonInstance loaded from localStorage, JSON import, or multiplayer sync.
 */
export function sanitizePokemonInstance(raw: unknown): PokemonInstance | null {
  if (!raw || typeof raw !== 'object') return null;
  const mon = raw as Partial<PokemonInstance>;
  if (typeof mon.speciesId !== 'number' || !Number.isInteger(mon.speciesId) || mon.speciesId < 1 || mon.speciesId > 1025) {
    return null;
  }
  const speciesId = mon.speciesId;
  // Confirm species exists in catalog
  try {
    getSpecies(speciesId);
  } catch {
    return null;
  }

  const level = clampFiniteInt(mon.level, 1, 999, 5);
  const maxHp = clampFiniteInt(mon.maxHp, 1, 999999, 20);
  const hp = clampFiniteInt(mon.hp, 0, maxHp, maxHp);

  const heldItems = Array.isArray(mon.heldItems)
    ? mon.heldItems
        .filter((h) => h && typeof h.itemId === 'string' && Boolean(ITEMS[h.itemId]))
        .slice(0, 24)
        .map((h) => ({
          itemId: h.itemId,
          count: clampFiniteInt(h.count, 1, 99, 1),
        }))
    : [];

  const moves = Array.isArray(mon.moves)
    ? mon.moves
        .filter((m) => m && typeof m.moveId === 'string' && m.moveId.length > 0)
        .slice(0, 4)
        .map((m) => ({
          moveId: m.moveId,
          maxPp: clampFiniteInt(m.maxPp, 1, 99, 15),
          pp: clampFiniteInt(m.pp, 0, 99, 15),
        }))
    : [];

  if (moves.length === 0) {
    moves.push({ moveId: 'tackle', pp: 35, maxPp: 35 });
  }

  return {
    ...(mon as PokemonInstance),
    uid: typeof mon.uid === 'string' && mon.uid.length > 0 ? mon.uid.slice(0, 48) : `mon_${speciesId}_${Date.now()}`,
    speciesId,
    nickname: mon.nickname ? sanitizeDisplayText(mon.nickname, 20, '') || undefined : undefined,
    level,
    hp,
    maxHp,
    heldItems,
    moves,
  };
}

/**
 * Validate and sanitize a RunState loaded from untrusted JSON import or storage (HYP-277).
 */
export function sanitizeRunState(raw: unknown): RunState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = stripDangerousKeys(raw as Partial<RunState>);
  if (!Array.isArray(r.party) || r.party.length === 0) return null;

  const party = r.party
    .slice(0, 6)
    .map(sanitizePokemonInstance)
    .filter((p): p is PokemonInstance => p !== null);
  if (party.length === 0) return null;

  const biomeId = r.biomeId && BIOMES[r.biomeId] ? r.biomeId : 'town';
  const wave = clampFiniteInt(r.wave, 1, 99999, 1);
  const gold = clampFiniteInt(r.gold, 0, 999_999_999, 250);
  const activePartyIndex = clampFiniteInt(r.activePartyIndex, 0, party.length - 1, 0);

  const bag: Record<string, number> = {};
  if (r.bag && typeof r.bag === 'object') {
    for (const [k, v] of Object.entries(r.bag)) {
      if (ITEMS[k]) {
        const qty = clampFiniteInt(v, 0, 9999, 0);
        if (qty > 0) bag[k] = qty;
      }
    }
  }

  return {
    ...(r as RunState),
    runId: typeof r.runId === 'string' && r.runId.length > 0 ? r.runId.slice(0, 64) : `run_${Date.now().toString(36)}`,
    wave,
    biomeId,
    biomeWave: clampFiniteInt(r.biomeWave, 1, 10, ((wave - 1) % 10) + 1),
    gold,
    party,
    activePartyIndex,
    bag,
    multiplayerRoomId: r.multiplayerRoomId && isValidRoomCode(r.multiplayerRoomId)
      ? r.multiplayerRoomId.trim().toUpperCase()
      : undefined,
  };
}

/**
 * Safely parse untrusted JSON text with size limits and prototype-pollution stripping.
 */
export function safeParseJson(jsonText: string, maxBytes = MAX_SAVE_JSON_BYTES): { ok: true; data: unknown } | { ok: false; error: string } {
  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    return { ok: false, error: 'Empty JSON input.' };
  }
  if (jsonText.length > maxBytes) {
    return { ok: false, error: `Input exceeds maximum allowed size (${Math.round(maxBytes / 1024)} KB).` };
  }
  try {
    const raw = JSON.parse(jsonText);
    return { ok: true, data: stripDangerousKeys(raw) };
  } catch (err) {
    return { ok: false, error: `Invalid JSON: ${(err as Error).message}` };
  }
}
