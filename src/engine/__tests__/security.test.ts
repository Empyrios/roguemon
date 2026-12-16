import { describe, expect, it } from 'vitest';
import {
  isValidRoomCode,
  MAX_SAVE_JSON_BYTES,
  safeParseJson,
  sanitizeDisplayText,
  sanitizePokemonInstance,
  sanitizeRunState,
  stripDangerousKeys,
} from '../../services/saveValidator';
import { createDefaultMetaSave, parseSaveJson } from '../../services/storage';
import { createNewRun } from '../runEngine';

describe('HYP-277 & HYP-279: Untrusted Save/Import Validation & Input Sanitization', () => {
  it('strips prototype-pollution keys (__proto__, constructor, prototype) recursively', () => {
    const hostile = JSON.parse('{"a":1,"__proto__":{"polluted":true},"nested":{"constructor":{"x":1},"ok":2}}');
    const clean = stripDangerousKeys(hostile) as Record<string, unknown>;
    expect(clean.a).toBe(1);
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean.nested as object, 'constructor')).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('rejects oversized JSON imports exceeding MAX_SAVE_JSON_BYTES', () => {
    const huge = '{"meta":{' + ' '.repeat(MAX_SAVE_JSON_BYTES + 10) + '}}';
    const res = safeParseJson(huge);
    expect(res.ok).toBe(false);
  });

  it('sanitizes display text and validates room codes strictly', () => {
    expect(sanitizeDisplayText('<script>alert(1)</script>\nAsh', 20)).toBe('scriptalert(1)/scrip');
    expect(sanitizeDisplayText('   \u0000\u0007  ', 20, 'Fallback')).toBe('Fallback');
    expect(isValidRoomCode('AB12CD')).toBe(true);
    expect(isValidRoomCode('bad room!')).toBe(false);
    expect(isValidRoomCode('A')).toBe(false);
  });

  it('clamps out-of-bounds wave/gold/HP and strips unknown items on untrusted RunState imports', () => {
    const validRun = createNewRun(
      [{ speciesId: 6, shiny: false, natureId: 'timid', abilityId: 'blaze', gender: 'M', passiveUnlocked: false }],
      'classic',
      999
    );
    const tampered = {
      ...validRun,
      wave: -50,
      gold: Number.POSITIVE_INFINITY,
      bag: { poke_ball: 5, fake_exploit_item: 999 },
      party: [
        {
          ...validRun.party[0],
          level: 50000,
          hp: 9999999,
          maxHp: 100,
          heldItems: [{ itemId: 'nonexistent_item', count: 99 }, { itemId: 'leftovers', count: 2 }],
        },
      ],
    };

    const sanitized = sanitizeRunState(tampered);
    expect(sanitized).not.toBeNull();
    expect(sanitized!.wave).toBe(1);
    expect(sanitized!.gold).toBe(250);
    expect(sanitized!.bag.fake_exploit_item).toBeUndefined();
    expect(sanitized!.bag.poke_ball).toBe(5);
    expect(sanitized!.party[0].level).toBe(999);
    expect(sanitized!.party[0].hp).toBe(100);
    expect(sanitized!.party[0].heldItems.map((h) => h.itemId)).toEqual(['leftovers']);
  });

  it('rejects invalid species in sanitizePokemonInstance and validates full save bundles', () => {
    expect(sanitizePokemonInstance({ speciesId: 99999 })).toBeNull();
    const meta = createDefaultMetaSave();
    const res = parseSaveJson(JSON.stringify({ version: 2, exportedAt: Date.now(), meta, activeRun: null }));
    expect(res.ok).toBe(true);
  });
});
