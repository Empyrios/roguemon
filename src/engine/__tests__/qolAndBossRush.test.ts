import { describe, expect, it } from 'vitest';
import {
  ASYMMETRIC_COOP_ROLES,
  COOP_SHARED_STARTER_BUDGET,
  explainPokemonInteractions,
  generateBossRushMap,
  validateJointCoopDraftBudget,
} from '../qolAndPresets';
import { validateAdventureMap } from '../mapGenerator';
import { createPokemonInstance } from '../pokemonFactory';
import { addHeldItem } from '../stats';
import { SeededRng } from '../prng';

describe('v1.8.0 Inspector QoL, Boss Rush Map & Co-op Draft/Roles (HYP-191..201, 225, 227, 228)', () => {
  it('explains active Nature, Ability, Passive, Custom Form, Held Items & Set Bonuses', () => {
    const rng = new SeededRng(19201);
    const mon = createPokemonInstance({
      speciesId: 6,
      level: 40,
      rng,
      natureId: 'timid',
      passiveUnlocked: true,
      customFormId: 'volcanic',
    });
    addHeldItem(mon, 'scope_lens', 1, 3);
    addHeldItem(mon, 'quick_claw', 1, 3);

    const lines = explainPokemonInteractions(mon);
    expect(lines.some((l) => l.includes('Nature (Timid)'))).toBe(true);
    expect(lines.some((l) => l.includes('Passive'))).toBe(true);
    expect(lines.some((l) => l.includes('Custom Form Passive'))).toBe(true);
    expect(lines.some((l) => l.includes('Precision Striker Set'))).toBe(true);
  });

  it('generates a valid traversable Boss Rush Adventure Map', () => {
    const map = generateBossRushMap(1, 'volcano', 22701);
    expect(validateAdventureMap(map).valid).toBe(true);
    expect(map.nodes.filter((n) => n.type === 'boss').length).toBeGreaterThanOrEqual(5);
  });

  it('validates joint Co-op shared starter budget and asymmetric roles', () => {
    expect(validateJointCoopDraftBudget(8, 8)).toEqual({ ok: true, remaining: 0 });
    expect(validateJointCoopDraftBudget(10, 8).ok).toBe(false);
    expect(COOP_SHARED_STARTER_BUDGET).toBe(16);
    expect(ASYMMETRIC_COOP_ROLES.vanguard.offenseMult).toBeGreaterThan(1.1);
    expect(ASYMMETRIC_COOP_ROLES.tactician.supportHealMult).toBeGreaterThan(1.4);
  });
});
