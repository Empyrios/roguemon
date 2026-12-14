import { describe, it, expect } from 'vitest';
import { SPECIES, SPECIES_LIST } from '../../data/species';
import { MOVES } from '../../data/moves';
import { ABILITIES } from '../../data/abilities';
import { BIOMES, BIOME_ORDER } from '../../data/biomes';
import { getTypeEffectiveness } from '../../data/typesChart';
import { SeededRng } from '../prng';
import { createPokemonInstance } from '../pokemonFactory';
import { calculateDamage, resolveBattleTurn } from '../battleEngine';
import {
  advanceToNextWave,
  applyTransformItem,
  buyShopItem,
  claimLootReward,
  createNewRun,
  rollPostWaveLoot,
  transferHeldItem,
} from '../runEngine';
import { CUSTOM_FORM_LIST } from '../../data/customForms';
import { addHeldItem, getEffectiveTypes, getLevelCapForWave } from '../stats';

describe('Data Registry Integrity', () => {
  it('has all 1,025 Gen 1-9 species and 120+ moves', () => {
    expect(SPECIES_LIST.length).toBe(1025);
    expect(SPECIES[1].name).toBe('Bulbasaur');
    expect(SPECIES[1025].name).toBe('Pecharunt');
    expect(Object.keys(MOVES).length).toBeGreaterThanOrEqual(120);
  });

  it('all species reference valid moves, abilities, passives, and evolution targets', () => {
    for (const sp of SPECIES_LIST) {
      expect(sp.learnset.length).toBeGreaterThan(0);
      for (const entry of sp.learnset) {
        expect(MOVES[entry.moveId], `Missing move ${entry.moveId} on ${sp.name}`).toBeDefined();
      }
      for (const ab of sp.abilities) {
        expect(ABILITIES[ab], `Missing ability ${ab} on ${sp.name}`).toBeDefined();
      }
      expect(ABILITIES[sp.passiveAbility], `Missing passive ${sp.passiveAbility} on ${sp.name}`).toBeDefined();
      if (sp.evolution) {
        expect(SPECIES[sp.evolution.targetId], `Missing evo target ${sp.evolution.targetId} on ${sp.name}`).toBeDefined();
      }
    }
  });

  it('all 16 biomes reference valid species IDs', () => {
    expect(BIOME_ORDER.length).toBe(16);
    for (const bId of BIOME_ORDER) {
      const b = BIOMES[bId];
      for (const id of [...b.wildPool, ...b.bossPool, ...b.trainerTeam]) {
        expect(SPECIES[id], `Missing species ${id} in biome ${bId}`).toBeDefined();
      }
    }
  });

  it('early waves (1-10) only spawn balanced unevolved base-stage Pokémon', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const run = createNewRun(
        [{ speciesId: 1, shiny: false, natureId: 'modest', abilityId: 'overgrow', gender: 'M', passiveUnlocked: false }],
        'classic',
        seed * 1337
      );
      const enemy = run.encounter.enemies[0];
      const sp = SPECIES[enemy.speciesId];
      expect(sp.isStarterEligible).toBe(true);
      const bst = sp.baseStats.hp + sp.baseStats.atk + sp.baseStats.def + sp.baseStats.spa + sp.baseStats.spd + sp.baseStats.spe;
      expect(bst).toBeLessThanOrEqual(360);
    }
  });
});

describe('18-Type Effectiveness Chart', () => {
  it('computes 4x, 2x, 0.5x, 0.25x, and 0x immunities accurately', () => {
    expect(getTypeEffectiveness('electric', ['water', 'flying'])).toBe(4);
    expect(getTypeEffectiveness('ground', ['electric'])).toBe(2);
    expect(getTypeEffectiveness('ground', ['flying'])).toBe(0);
    expect(getTypeEffectiveness('dragon', ['fairy'])).toBe(0);
    expect(getTypeEffectiveness('fire', ['water', 'rock'])).toBe(0.25);
    expect(getTypeEffectiveness('fighting', ['ghost'])).toBe(0);
    expect(getTypeEffectiveness('ghost', ['normal'])).toBe(0);
  });
});

describe('Headless Battle Engine', () => {
  it('calculates STAB and type effectiveness in damage formula', () => {
    const rng = new SeededRng(42);
    const charizard = createPokemonInstance({ speciesId: 6, level: 50, rng, natureId: 'modest' });
    const venusaur = createPokemonInstance({ speciesId: 3, level: 50, rng, natureId: 'calm' });
    const blastoise = createPokemonInstance({ speciesId: 9, level: 50, rng, natureId: 'calm' });

    const vsGrass = calculateDamage(charizard, venusaur, MOVES['flamethrower'], new SeededRng(99));
    const vsWater = calculateDamage(charizard, blastoise, MOVES['flamethrower'], new SeededRng(99));

    expect(vsGrass.effectiveness).toBe(2);
    expect(vsWater.effectiveness).toBe(0.5);
    expect(vsGrass.damage).toBeGreaterThan(vsWater.damage * 2.5);
  });

  it('gates Boss damage at shield thresholds and blocks capture until shields are broken', () => {
    const run = createNewRun(
      [{ speciesId: 6, shiny: false, natureId: 'modest', abilityId: 'blaze', gender: 'M', passiveUnlocked: false }],
      'classic',
      1234
    );
    const rng = new SeededRng(1234);
    run.party[0].level = 80;
    run.party[0].stats.spa = 400;
    run.party[0].stats.spe = 300;
    run.party[0].hp = 300;
    run.party[0].maxHp = 300;
    run.party[0].moves = [{ moveId: 'flamethrower', pp: 15, maxPp: 15 }];

    const boss = createPokemonInstance({ speciesId: 3, level: 20, rng, isBoss: true, bossShields: 2 });
    boss.moves = [{ moveId: 'tackle', pp: 35, maxPp: 35 }];
    run.encounter = { type: 'boss', enemies: [boss], activeEnemyIndex: 0, canCatch: true };

    // Try throwing Pokéball while shields remain -> blocked
    const ballRes = resolveBattleTurn(run, { type: 'BALL', ballId: 'poke_ball' });
    expect(ballRes.battleEnded).toBeNull();
    expect(ballRes.events.some((e) => e.type === 'MESSAGE' && e.text.includes('Boss Shield'))).toBe(true);

    // Attack should break only 1 shield and not KO from full HP
    const atkRes = resolveBattleTurn(run, { type: 'MOVE', moveIndex: 0 });
    expect(boss.bossShields).toBe(1);
    expect(boss.hp).toBeGreaterThan(0);
    expect(atkRes.events.some((e) => e.type === 'DAMAGE' && e.shieldBroken)).toBe(true);
  });

  it('allows Master Ball capture once wild or shieldless', () => {
    const run = createNewRun(
      [{ speciesId: 25, shiny: false, natureId: 'timid', abilityId: 'static', gender: 'M', passiveUnlocked: false }],
      'classic',
      555
    );
    run.bag['master_ball'] = 1;
    const res = resolveBattleTurn(run, { type: 'BALL', ballId: 'master_ball' });
    expect(res.battleEnded).toBe('caught');
    expect(run.party.length).toBe(2);
    expect(res.events.some((e) => e.type === 'CAUGHT')).toBe(true);
  });
});

describe('Run State Machine & Shop', () => {
  it('persists HP/stat stages within a biome and full-heals on wave 11 biome transition', () => {
    const run = createNewRun(
      [{ speciesId: 1, shiny: false, natureId: 'modest', abilityId: 'overgrow', gender: 'M', passiveUnlocked: false }],
      'classic',
      777
    );
    run.party[0].hp = 5;
    run.party[0].statStages.atk = 2;

    const r1 = advanceToNextWave(run);
    expect(r1.biomeChanged).toBe(false);
    expect(run.wave).toBe(2);
    expect(run.party[0].hp).toBe(5);
    expect(run.party[0].statStages.atk).toBe(2);

    // Jump to wave 10 -> wave 11 (Plains biome transition)
    run.wave = 10;
    run.biomeWave = 10;
    const r2 = advanceToNextWave(run);
    expect(r2.biomeChanged).toBe(true);
    expect(run.wave).toBe(11);
    expect(run.biomeId).toBe('plains');
    expect(run.party[0].hp).toBe(run.party[0].maxHp);
    expect(run.party[0].statStages.atk).toBe(0);
    expect(run.levelCap).toBe(getLevelCapForWave(11));
  });

  it('rolls 3 loot options, supports shop purchase, and transfers held items', () => {
    const run = createNewRun(
      [
        { speciesId: 4, shiny: false, natureId: 'timid', abilityId: 'blaze', gender: 'M', passiveUnlocked: false },
        { speciesId: 7, shiny: false, natureId: 'bold', abilityId: 'torrent', gender: 'F', passiveUnlocked: false },
      ],
      'classic',
      888
    );
    const loot = rollPostWaveLoot(run);
    expect(loot.length).toBe(3);

    const buy = buyShopItem(run, 'poke_ball');
    expect(buy.ok).toBe(true);
    expect(run.bag['poke_ball']).toBe(6);

    addHeldItem(run.party[0], 'charcoal', 1, 5);
    expect(transferHeldItem(run, 0, 1, 'charcoal')).toBe(true);
    expect(run.party[0].heldItems.length).toBe(0);
    expect(run.party[1].heldItems[0]).toEqual({ itemId: 'charcoal', count: 1 });

    // Claiming a loot option succeeds
    const claim = claimLootReward(run, loot[0].id, 0);
    expect(claim.ok).toBe(true);
  });
});

import {
  createDefaultMetaSave,
  exportSaveJson,
  parseSaveJson,
  pullEggFromGacha,
  purchaseCostReduction,
  purchasePassiveUnlock,
  tickEggIncubators,
} from '../../services/storage';

describe('Save Manager & Meta-Progression', () => {
  it('exports and re-imports valid SaveBundle JSON for cross-device transfer', () => {
    const meta = createDefaultMetaSave();
    const run = createNewRun(
      [{ speciesId: 1, shiny: false, natureId: 'modest', abilityId: 'overgrow', gender: 'M', passiveUnlocked: false }],
      'classic',
      999
    );
    const json = exportSaveJson(meta, run);
    const parsed = parseSaveJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.bundle.meta.vouchers).toBe(meta.vouchers);
      expect(parsed.bundle.activeRun?.wave).toBe(1);
      expect(parsed.bundle.activeRun?.party[0].speciesId).toBe(1);
    }
  });

  it('supports Species Candy upgrades and Egg Gacha hatching', () => {
    let meta = createDefaultMetaSave();
    meta.starters[1].candies = 20;

    const afterCost = purchaseCostReduction(meta, 1);
    expect(afterCost).not.toBeNull();
    expect(afterCost!.starters[1].costReductions).toBe(1);

    const afterPassive = purchasePassiveUnlock(afterCost!, 1);
    expect(afterPassive).not.toBeNull();
    expect(afterPassive!.starters[1].passiveUnlocked).toBe(true);

    const pulled = pullEggFromGacha(afterPassive!, 'shiny');
    expect(pulled).not.toBeNull();
    expect(pulled!.meta.eggs.length).toBe(1);

    // Tick down egg until hatched
    let cur = pulled!.meta;
    cur.eggs[0].wavesRemaining = 1;
    const hatched = tickEggIncubators(cur);
    expect(hatched.hatched.length).toBe(1);
    expect(hatched.meta.eggs.length).toBe(0);
  });
});

describe('Custom Variant Forms & Custom Transformation Items', () => {
  it('validates all 14 custom forms and their bonus moves/abilities', () => {
    expect(CUSTOM_FORM_LIST.length).toBe(14);
    for (const form of CUSTOM_FORM_LIST) {
      expect(MOVES[form.bonusMoveId]).toBeDefined();
      if (form.bonusAbilityId) {
        expect(ABILITIES[form.bonusAbilityId]).toBeDefined();
      }
    }
  });

  it('mutates Pokémon with Form Catalyst, Type-Shifter Core, Nature Mint, Chaos Orb, Elixir, and TM', () => {
    const run = createNewRun(
      [{ speciesId: 906, shiny: false, natureId: 'hardy', abilityId: 'overgrow', gender: 'M', passiveUnlocked: false }],
      'classic',
      2026
    );
    const mon = run.party[0];

    // Form Catalyst assigns a Custom Form
    const fRes = applyTransformItem(run, 'form_catalyst', mon);
    expect(fRes.ok).toBe(true);
    expect(mon.customFormId).toBeDefined();

    // Pyro Core changes secondary typing to Fire
    const tRes = applyTransformItem(run, 'pyro_core', mon);
    expect(tRes.ok).toBe(true);
    expect(getEffectiveTypes(mon)).toContain('fire');

    // Adamant Mint changes nature
    const mRes = applyTransformItem(run, 'adamant_mint', mon);
    expect(mRes.ok).toBe(true);
    expect(mon.natureId).toBe('adamant');

    // Berserker Serum boosts Atk & SpA, reduces HP
    const atkBefore = mon.stats.atk;
    const eRes = applyTransformItem(run, 'berserker_serum', mon);
    expect(eRes.ok).toBe(true);
    expect(mon.stats.atk).toBeGreaterThan(atkBefore);

    // Chaos Orb mutates ability
    const cRes = applyTransformItem(run, 'chaos_orb', mon);
    expect(cRes.ok).toBe(true);

    // TM teaches Ice Beam
    const tmRes = applyTransformItem(run, 'tm_ice_beam', mon);
    expect(tmRes.ok).toBe(true);
  });
});

