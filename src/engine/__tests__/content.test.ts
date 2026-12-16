import { describe, expect, it } from 'vitest';
import {
  BIOME_MODIFIERS,
  craftForgeRecipe,
  EIGHT_TIER_RARITY,
  getActiveItemSets,
  getBiomeTypeModifier,
  mapLootToStandardTier,
} from '../../data/contentExpansion';
import { estimateMoveDamageRange, resolveBattleTurn } from '../battleEngine';
import { createNewRun } from '../runEngine';
import { addHeldItem } from '../stats';
import { getMove } from '../../data/moves';

const starter = {
  speciesId: 6,
  shiny: false,
  natureId: 'timid',
  abilityId: 'blaze',
  gender: 'M' as const,
  passiveUnlocked: false,
};

describe('v1.4.0 Content, Items, Forge, Biome Modifiers, Boss Phases & Damage Preview', () => {
  it('defines 8 standardised rarity tiers and maps existing loot rarities cleanly', () => {
    expect(Object.keys(EIGHT_TIER_RARITY).length).toBe(8);
    expect(mapLootToStandardTier('rogue')).toBe('legendary');
    expect(mapLootToStandardTier('master')).toBe('mythic');
  });

  it('applies Biome environmental battle modifiers across all 16 biomes', () => {
    expect(Object.keys(BIOME_MODIFIERS).length).toBe(16);
    expect(getBiomeTypeModifier('volcano', 'fire')).toBeGreaterThan(1.1);
    expect(getBiomeTypeModifier('volcano', 'water')).toBeLessThan(1.0);
  });

  it('activates Item Set Bonuses and crafts Item Forge recipes deterministically', () => {
    const run = createNewRun([starter], 'classic', 17001);
    const mon = run.party[0];
    addHeldItem(mon, 'scope_lens', 1, 3);
    addHeldItem(mon, 'quick_claw', 1, 3);
    const sets = getActiveItemSets(mon);
    expect(sets.some((s) => s.id === 'precision_striker')).toBe(true);

    run.gold = 1000;
    const forged = craftForgeRecipe(run, 0, 'forge_multi_lens');
    expect(forged.ok).toBe(true);
    expect(mon.heldItems.some((h) => h.itemId === 'multi_lens')).toBe(true);
    expect(run.gold).toBe(400);
  });

  it('estimates damage ranges for damaging moves and returns null for status moves', () => {
    const run = createNewRun([starter], 'classic', 19301);
    const dmg = estimateMoveDamageRange(run.party[0], run.encounter.enemies[0], getMove('flamethrower'), 'volcano');
    expect(dmg).not.toBeNull();
    expect(dmg!.max).toBeGreaterThanOrEqual(dmg!.min);
    expect(estimateMoveDamageRange(run.party[0], run.encounter.enemies[0], getMove('swords_dance'), 'volcano')).toBeNull();
  });

  it('triggers Multi-Phase Boss Phase 2 Enrage when shields drop to half', () => {
    const run = createNewRun([starter], 'classic', 16701);
    run.wave = 40;
    run.phase = 'battle';
    run.party[0].level = 50;
    run.party[0].moves = [{ moveId: 'flamethrower', pp: 15, maxPp: 15 }];
    const boss = run.encounter.enemies[0];
    boss.isBoss = true;
    boss.bossMaxShields = 2;
    boss.bossShields = 2;
    boss.maxHp = 120;
    boss.hp = 120;

    const turn = resolveBattleTurn(run, { type: 'MOVE', moveIndex: 0 });
    expect(turn.events.some((e) => e.type === 'MESSAGE' && e.text.includes('PHASE 2 ENRAGE'))).toBe(true);
  });
});
