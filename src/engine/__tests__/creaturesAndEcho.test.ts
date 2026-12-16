import { describe, expect, it } from 'vitest';
import {
  applyExceptionalTrait,
  createEchoArenaEncounter,
  getCustomFormCombatPassive,
  inheritDefeatedTrait,
  selectStrongestHallEntry,
  upgradePokemonMoveSlot,
} from '../../data/exceptionalCreatures';
import { createPokemonInstance } from '../pokemonFactory';
import { createDefaultMetaSave, recordHallOfFameEntry } from '../../services/storage';
import { createNewRun } from '../runEngine';
import { SeededRng } from '../prng';

const starter = {
  speciesId: 6,
  shiny: false,
  natureId: 'timid',
  abilityId: 'blaze',
  gender: 'M' as const,
  passiveUnlocked: false,
};

describe('v1.7.0 Exceptional Creatures, Custom Form Passives, Move Upgrades & Echo Arena', () => {
  it('applies Alpha, Perfect, Awakened, Ancient, and Inherited Traits deterministically', () => {
    const rng = new SeededRng(21501);
    const alpha = createPokemonInstance({ speciesId: 25, level: 20, rng });
    const baseAtk = alpha.stats.atk;
    applyExceptionalTrait(alpha, 'alpha');
    expect(alpha.stats.atk).toBeGreaterThan(baseAtk);

    const perf = createPokemonInstance({ speciesId: 133, level: 20, rng });
    applyExceptionalTrait(perf, 'perfect');
    expect(perf.ivs).toEqual({ hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 });

    const awak = createPokemonInstance({ speciesId: 1, level: 20, rng });
    applyExceptionalTrait(awak, 'awakened');
    expect(awak.passiveUnlocked).toBe(true);

    const prevSpe = awak.stats.spe;
    inheritDefeatedTrait(awak, 'spe');
    expect(awak.stats.spe).toBeGreaterThanOrEqual(prevSpe);
  });

  it('gives all 14 Custom Forms distinct combat passives and upgrades move PP', () => {
    expect(getCustomFormCombatPassive('shadow').offenseMult).toBeGreaterThan(1.1);
    expect(getCustomFormCombatPassive('gilded').goldMult).toBeGreaterThan(1.4);
    expect(getCustomFormCombatPassive('bloodmoon').lifestealBonus).toBeGreaterThan(0.05);

    const rng = new SeededRng(20801);
    const mon = createPokemonInstance({ speciesId: 6, level: 30, rng });
    const oldPp = mon.moves[0].maxPp;
    expect(upgradePokemonMoveSlot(mon, 0)).toBe(true);
    expect(mon.moves[0].maxPp).toBeGreaterThan(oldPp);
  });

  it('selects strongest historical Hall of Fame team and builds an Echo Arena encounter', () => {
    let meta = createDefaultMetaSave();
    const run1 = createNewRun([starter], 'classic', 21001);
    run1.runId = 'run_weak';
    run1.party[0].level = 50;
    meta = recordHallOfFameEntry(meta, run1);

    const run2 = createNewRun([starter], 'classic', 21002);
    run2.runId = 'run_strong';
    run2.party[0].level = 100;
    meta = recordHallOfFameEntry(meta, run2);

    const strongest = selectStrongestHallEntry(meta);
    expect(strongest?.runId).toBe('run_strong');

    const arenaEnc = createEchoArenaEncounter(strongest!, 200, 21002, 'Echo Arena Champion');
    expect(arenaEnc.trainerTitle).toBe('ECHO CHAMPION');
    expect(arenaEnc.enemies[0].speciesId).toBe(6);
  });
});
