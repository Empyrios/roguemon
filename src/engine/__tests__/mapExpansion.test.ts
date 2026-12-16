import { describe, expect, it } from 'vitest';
import { generateAdventureMap, NODE_META, validateAdventureMap } from '../mapGenerator';
import { advanceRunQuest, resolveSpecialMapNode } from '../mapEncounters';
import { createNewRun } from '../runEngine';

const starter = {
  speciesId: 6,
  shiny: false,
  natureId: 'timid',
  abilityId: 'blaze',
  gender: 'M' as const,
  passiveUnlocked: false,
};

describe('v1.6.0 Adventure Map Expansion, Special Encounters & Run Quests', () => {
  it('registers all 18 Adventure Map node types and generates valid traversable maps', () => {
    expect(Object.keys(NODE_META).length).toBe(18);
    for (let act = 1; act <= 5; act++) {
      const map = generateAdventureMap(act, 'forest', 16000 + act);
      expect(validateAdventureMap(map).valid).toBe(true);
    }
  });

  it('resolves Rest Camp, Ancient Vault, Observatory, Research Facility, and Black Market cleanly', () => {
    const run = createNewRun([starter], 'classic', 16001);
    run.party[0].hp = 10;
    const camp = resolveSpecialMapNode(run, 'rest_camp');
    expect(camp.nextPhase).toBe('map');
    expect(run.party[0].hp).toBeGreaterThan(10);

    const vault = resolveSpecialMapNode(run, 'ancient_vault');
    expect(vault.banner).toContain('Ancient Vault');
    expect((run.relics?.length ?? 0)).toBeGreaterThanOrEqual(1);

    const obs = resolveSpecialMapNode(run, 'observatory');
    expect(obs.banner).toContain('Observatory');
    expect(run.lureWavesRemaining).toBe(5);
    expect(run.treasureCluesFound).toBe(1);

    const lab = resolveSpecialMapNode(run, 'research_facility');
    expect(lab.banner).toContain('Research Facility');
    expect(run.dnaSplicers).toBe(2);

    const bm = resolveSpecialMapNode(run, 'black_market');
    expect(bm.nextPhase).toBe('shop');
  });

  it('tracks and completes multi-biome Run Quests exactly once', () => {
    const run = createNewRun([starter], 'classic', 16002);
    let completionMsg: string | null = null;
    for (let i = 0; i < 12; i++) {
      const msg = advanceRunQuest(run);
      if (msg) completionMsg = msg;
    }
    expect(completionMsg).toContain('Quest Complete');
    expect(run.activeQuest?.completed).toBe(true);
    // Subsequent calls do not re-award
    expect(advanceRunQuest(run)).toBeNull();
  });
});
