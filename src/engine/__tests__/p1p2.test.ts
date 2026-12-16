import { describe, expect, it } from 'vitest';
import {
  advanceToNextWave,
  claimLootReward,
  createNewRun,
  generateEncounter,
  isClassicProgression,
  resolvePendingCatch,
} from '../runEngine';
import { resolveBattleTurn } from '../battleEngine';
import { createCoopEncounter, resolveCoopBattleTurn } from '../multiplayerEngine';
import { createPokemonInstance } from '../pokemonFactory';
import { addHeldItem } from '../stats';
import { SeededRng } from '../prng';
import { BIOMES } from '../../data/biomes';
import { getEffectiveMoveAnimMs, getMissingMoveAnimations, MOVE_ANIMATIONS } from '../../data/moveAnimations';
import { getSpeciesVisualScale } from '../../data/sprites';
import {
  addRunRelic,
  applyPostBattleRelics,
  getSoftCappedStacks,
  getTeamSynergySummary,
  MAX_RELIC_SLOTS,
} from '../../data/relics';
import {
  createDefaultMetaSave,
  getLatestEchoHallEntry,
  normalizeRunModes,
  recordHallOfFameEntry,
} from '../../services/storage';

const baseStarter = {
  speciesId: 6, // Charizard
  shiny: false,
  natureId: 'timid',
  abilityId: 'blaze',
  gender: 'M' as const,
  passiveUnlocked: false,
};

describe('HYP-141 & HYP-161 & HYP-204: 2P Preservation, Wave 200 Classic Completion & Adventure Map Unification', () => {
  it('unifies ALL run modes (Classic, Endless, Co-op, Versus) around the Adventure Map', () => {
    for (const mode of ['classic', 'endless', 'coop', 'versus'] as const) {
      const run = createNewRun([baseStarter], mode, 4242);
      expect(run.phase).toBe('map');
      expect(run.adventureMap).toBeDefined();
      expect(run.adventureMap!.nodes.length).toBeGreaterThan(0);
    }
  });

  it('finishes 2P Classic runs after clearing wave 200 and never advances to wave 201', () => {
    const coopClassic = createNewRun([baseStarter], 'coop', 777, {
      progressionMode: 'classic',
      playerMode: 'coop',
    });
    coopClassic.multiplayerRoomId = 'ROOM2P';
    coopClassic.wave = 200;

    expect(isClassicProgression(coopClassic)).toBe(true);
    const res = advanceToNextWave(coopClassic);
    expect(res.classicVictory).toBe(true);
    expect(coopClassic.phase).toBe('victory');
    expect(coopClassic.wave).toBe(200);
  });

  it('allows 2P Endless runs to continue past wave 200 and preserves 2P identity on reload normalization', () => {
    const coopEndless = createNewRun([baseStarter], 'coop', 888, {
      progressionMode: 'endless',
      playerMode: 'coop',
    });
    coopEndless.multiplayerRoomId = 'END2P';
    coopEndless.wave = 200;

    expect(isClassicProgression(coopEndless)).toBe(false);
    const res = advanceToNextWave(coopEndless);
    expect(res.classicVictory).toBe(false);
    expect(coopEndless.wave).toBe(201);
    expect(coopEndless.phase).toBe('map');

    const normalized = normalizeRunModes(structuredClone(coopEndless));
    expect(normalized.playerMode).toBe('coop');
    expect(normalized.progressionMode).toBe('endless');
    expect(normalized.multiplayerRoomId).toBe('END2P');
  });
});

describe('HYP-142 & HYP-238: Move Animation Timing & Expanded Signature Styles', () => {
  it('computes full recognizable animation durations across speed settings and reduced motion', () => {
    const normal = getEffectiveMoveAnimMs('flamethrower', 1, false, false);
    const fast2x = getEffectiveMoveAnimMs('flamethrower', 2, false, false);
    const fast4x = getEffectiveMoveAnimMs('flamethrower', 4, false, false);
    const reduced = getEffectiveMoveAnimMs('flamethrower', 1, true, false);
    const skipped = getEffectiveMoveAnimMs('flamethrower', 1, false, true);

    expect(normal).toBeGreaterThanOrEqual(500);
    expect(fast2x).toBeLessThan(normal);
    expect(fast4x).toBeLessThan(fast2x);
    expect(fast4x).toBeGreaterThanOrEqual(180);
    expect(reduced).toBeGreaterThanOrEqual(140);
    expect(skipped).toBeLessThan(reduced);
  });

  it('maintains 100% move animation coverage including new signature styles', () => {
    expect(getMissingMoveAnimations()).toEqual([]);
    const styles = new Set(Object.values(MOVE_ANIMATIONS).map((a) => a.style));
    expect(styles.has('meteor_storm')).toBe(true);
    expect(styles.has('psychic_rings')).toBe(true);
    expect(styles.has('dragon_surge')).toBe(true);
    expect(styles.has('frost_nova')).toBe(true);
    expect(styles.has('blade_cross')).toBe(true);
    expect(styles.has('venom_fang')).toBe(true);
  });
});

describe('HYP-144: Multi-Hit Lens deterministic effectiveness (Solo & 2P Co-op)', () => {
  it('adds exact bonus hits on damaging moves, emits ITEM_TRIGGER, and ignores status moves', () => {
    const run = createNewRun([baseStarter], 'classic', 14401);
    run.phase = 'battle';
    const attacker = run.party[0];
    attacker.level = 30;
    attacker.moves = [
      { moveId: 'tackle', pp: 35, maxPp: 35 },
      { moveId: 'swords_dance', pp: 20, maxPp: 20 },
    ];
    addHeldItem(attacker, 'multi_lens', 2, 3);

    // Give enemy high HP so all 3 hits land cleanly
    const enemy = run.encounter.enemies[0];
    enemy.maxHp = 5000;
    enemy.hp = 5000;

    const dmgTurn = resolveBattleTurn(run, { type: 'MOVE', moveIndex: 0 });
    const triggerEv = dmgTurn.events.find((e) => e.type === 'ITEM_TRIGGER' && e.itemName === 'Multi-Hit Lens');
    const damageEvs = dmgTurn.events.filter((e) => e.type === 'DAMAGE' && e.targetSide === 'enemy');
    expect(triggerEv).toBeDefined();
    expect(damageEvs.length).toBe(3); // 1 base + 2 multi_lens

    // Status move should NOT trigger Multi-Hit Lens
    const statusTurn = resolveBattleTurn(run, { type: 'MOVE', moveIndex: 1 });
    const statusLens = statusTurn.events.find((e) => e.type === 'ITEM_TRIGGER' && e.itemName === 'Multi-Hit Lens');
    expect(statusLens).toBeUndefined();
  });

  it('activates Multi-Hit Lens in 2P Co-op double battles', () => {
    const rng = new SeededRng(14402);
    const p1 = createPokemonInstance({ speciesId: 6, level: 25, rng });
    p1.moves = [{ moveId: 'tackle', pp: 35, maxPp: 35 }];
    addHeldItem(p1, 'multi_lens', 1, 3);
    const p2 = createPokemonInstance({ speciesId: 9, level: 25, rng });

    const battle = createCoopEncounter({
      wave: 20,
      biome: BIOMES.plains,
      encounterType: 'wild',
      seed: 14402,
      hostName: 'Host',
      guestName: 'Guest',
      hostParty: [p1],
      guestParty: [p2],
      hostActiveIndex: 0,
      guestActiveIndex: 0,
    });
    battle.enemies[0].maxHp = 4000;
    battle.enemies[0].hp = 4000;

    const resolved = resolveCoopBattleTurn(
      battle,
      { type: 'MOVE', moveIndex: 0, targetEnemyIndex: 0 },
      { type: 'PASS' }
    );
    expect(resolved.log.some((l) => l.includes('Multi-Hit Lens'))).toBe(true);
    expect(resolved.log.some((l) => l.includes('[2 hits]'))).toBe(true);
  });
});

describe('HYP-148: Party replacement when catching at six members', () => {
  it('queues pendingCatch at 6 members, preserves outgoing held items on replacement, or declines cleanly', () => {
    const rng = new SeededRng(14801);
    const run = createNewRun([baseStarter], 'classic', 14801);
    while (run.party.length < 6) {
      run.party.push(createPokemonInstance({ speciesId: 25, level: 10, rng }));
    }
    addHeldItem(run.party[2], 'leftovers', 1, 3);
    run.bag.master_ball = 2;
    run.phase = 'battle';
    run.encounter.canCatch = true;
    const targetSpecies = run.encounter.enemies[0].speciesId;

    const catchRes = resolveBattleTurn(run, { type: 'BALL', ballId: 'master_ball' });
    expect(catchRes.battleEnded).toBe('caught');
    expect(run.party.length).toBe(6);
    expect(run.pendingCatch).toBeTruthy();
    expect(run.pendingCatch!.speciesId).toBe(targetSpecies);

    // Replace slot 2 -> newcomer inherits slot 2's Leftovers!
    const rep = resolvePendingCatch(run, 2);
    expect(rep.ok).toBe(true);
    expect(run.pendingCatch).toBeNull();
    expect(run.party[2].speciesId).toBe(targetSpecies);
    expect(run.party[2].heldItems.some((h) => h.itemId === 'leftovers')).toBe(true);

    // Decline path clears pendingCatch without changing party
    run.pendingCatch = createPokemonInstance({ speciesId: 133, level: 12, rng });
    const dec = resolvePendingCatch(run, null);
    expect(dec.ok).toBe(true);
    expect(run.pendingCatch).toBeNull();
    expect(run.party.length).toBe(6);
  });
});

describe('HYP-159, HYP-160, HYP-162, HYP-163 & HYP-202: Sprites, Team Synergy, Enemy Items & Relics', () => {
  it('normalizes sprite visual scale while preserving size hierarchy', () => {
    const small = getSpeciesVisualScale(300, true, true);
    const mid = getSpeciesVisualScale(420, false, true);
    const legend = getSpeciesVisualScale(680, false, false);
    expect(small).toBeLessThan(mid);
    expect(mid).toBeLessThan(legend);
  });

  it('rewards a full balanced party over a single carry and soft-caps extreme stacking', () => {
    const rng = new SeededRng(16001);
    const soloRun = createNewRun([baseStarter], 'classic', 16001);
    const fullRun = createNewRun([baseStarter], 'classic', 16001);
    for (const spId of [9, 3, 25, 94, 149]) {
      fullRun.party.push(createPokemonInstance({ speciesId: spId, level: 5, rng }));
    }

    const soloSyn = getTeamSynergySummary(soloRun);
    const fullSyn = getTeamSynergySummary(fullRun);
    expect(fullSyn.offenseMultiplier).toBeGreaterThan(soloSyn.offenseMultiplier);
    expect(fullSyn.damageTakenMultiplier).toBeLessThan(soloSyn.damageTakenMultiplier);
    expect(getSoftCappedStacks(3)).toBe(3);
    expect(getSoftCappedStacks(6)).toBeLessThan(6);
  });

  it('equips late-game bosses and trainers with functional held items and scales Wave 150+ threats', () => {
    const rng = new SeededRng(16301);
    const lateBossEnc = generateEncounter(150, BIOMES.space, rng, false, 0, 'boss');
    const lateBoss = lateBossEnc.enemies[0];
    expect(lateBoss.heldItems.length).toBeGreaterThanOrEqual(2);
    expect(lateBoss.ivs.atk).toBeGreaterThanOrEqual(27);
  });

  it('manages dedicated Team Relics with 6-slot cap, stack caps, loot claiming, and post-battle recovery', () => {
    const run = createNewRun([baseStarter], 'classic', 20201);
    expect(addRunRelic(run, 'squad_banner').ok).toBe(true);
    expect(addRunRelic(run, 'vitality_totem').ok).toBe(true);
    expect(addRunRelic(run, 'pp_wellspring').ok).toBe(true);
    expect(addRunRelic(run, 'golden_chalice').ok).toBe(true);
    expect(addRunRelic(run, 'lucky_clover').ok).toBe(true);
    expect(addRunRelic(run, 'capture_beacon').ok).toBe(true);
    expect(run.relics!.length).toBe(MAX_RELIC_SLOTS);
    // 7th distinct relic rejected cleanly
    expect(addRunRelic(run, 'revival_bell').ok).toBe(false);

    // Post-battle relic heals damaged party member & restores PP
    run.party[0].hp = 5;
    run.party[0].moves[0].pp = 1;
    applyPostBattleRelics(run);
    expect(run.party[0].hp).toBeGreaterThan(5);
    expect(run.party[0].moves[0].pp).toBeGreaterThan(1);

    // Claiming a relic: loot option upgrades existing stack
    run.lootOptions = [{ id: 'opt_relic', itemId: 'relic:squad_banner', rarity: 'ultra', quantity: 1 }];
    const claimed = claimLootReward(run, 'opt_relic');
    expect(claimed.ok).toBe(true);
    expect(run.relics!.find((r) => r.relicId === 'squad_banner')!.count).toBe(2);
  });
});

describe('HYP-168 & HYP-169: Personal Hall of Fame & Wave 200 Echo Final Boss', () => {
  it('records immutable idempotent Hall of Fame snapshots and spawns them as the Wave 200 Echo Boss', () => {
    let meta = createDefaultMetaSave();
    const run = createNewRun([baseStarter], 'classic', 16801);
    run.wave = 200;
    run.party[0].level = 100;
    addHeldItem(run.party[0], 'leftovers', 1, 3);

    meta = recordHallOfFameEntry(meta, run);
    // Idempotent: recording same runId twice does not duplicate!
    meta = recordHallOfFameEntry(meta, run);
    expect(meta.hallOfFame!.length).toBe(1);

    // Mutating original party does not mutate the Hall of Fame snapshot
    run.party[0].level = 1;
    expect(meta.hallOfFame![0].team[0].level).toBe(100);

    // Next run pins the latest Hall of Fame team as its Wave 200 Echo Boss!
    const latest = getLatestEchoHallEntry(meta, 'solo');
    expect(latest).toBeTruthy();

    const nextRun = createNewRun([baseStarter], 'classic', 16802, {
      echoTeamSnapshot: latest!.team,
      echoSourceHallId: latest!.id,
      echoSourceLabel: 'Echo Champion',
    });
    const rng = new SeededRng(16802);
    const echoEnc = generateEncounter(
      200,
      BIOMES.space,
      rng,
      false,
      0,
      'boss',
      nextRun.echoTeamSnapshot,
      nextRun.echoSourceLabel
    );
    expect(echoEnc.trainerTitle).toBe('ECHO CHAMPION');
    expect(echoEnc.enemies[0].speciesId).toBe(6);
    expect(echoEnc.enemies[0].heldItems.some((h) => h.itemId === 'leftovers')).toBe(true);
    expect(echoEnc.enemies[0].isBoss).toBe(true);
  });
});
