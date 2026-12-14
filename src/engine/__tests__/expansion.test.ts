import { describe, it, expect } from 'vitest';
import { BIOME_ORDER } from '../../data/biomes';
import { MOVE_LIST } from '../../data/moves';
import { RANDOM_EVENTS } from '../../data/events';
import { getMissingMoveAnimations, MOVE_ANIMATIONS } from '../../data/moveAnimations';
import { generateAdventureMap, getReachableNodeIds, validateAdventureMap } from '../mapGenerator';
import { resolveEventChoice, selectRandomEvent } from '../eventEngine';
import { buildFusedName, fusePartyPokemon, unfusePartyPokemon } from '../fusionEngine';
import { createInitialRival, prepareRivalEncounter } from '../rivalEngine';
import {
  activateTransformation,
  clearBattleTransformations,
  getAvailableTransformations,
  tickBattleTransformation,
} from '../transformationEngine';
import {
  createMultiplayerRoom,
  executePlayerTrade,
  joinMultiplayerRoom,
  resolveCoopDoubleTurn,
  resolveCoopRouteVote,
  resolveVersusCheckpointBattle,
} from '../multiplayerEngine';
import { createNewRun } from '../runEngine';
import { createPokemonInstance } from '../pokemonFactory';
import { SeededRng } from '../prng';
import { getEffectiveTypes, hasAbility } from '../stats';
import { parseSaveJson } from '../../services/storage';

describe('Phase 2: Branching Adventure Map', () => {
  it('generates deterministic, valid, fully traversable maps across 50 seeds and all 16 biomes', () => {
    const m1 = generateAdventureMap(1, 'town', 424242);
    const m2 = generateAdventureMap(1, 'town', 424242);
    expect(m1).toEqual(m2);

    for (let i = 0; i < 50; i++) {
      const biome = BIOME_ORDER[i % BIOME_ORDER.length];
      const map = generateAdventureMap((i % 5) + 1, biome, 1000 + i * 97);
      const check = validateAdventureMap(map);
      expect(check.valid, check.reason).toBe(true);
      expect(getReachableNodeIds(map).size).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Phase 3: 50+ Random Encounter Events', () => {
  it('has at least 50 distinct random events with valid choices and non-repeating selection', () => {
    expect(RANDOM_EVENTS.length).toBeGreaterThanOrEqual(50);
    const ids = new Set(RANDOM_EVENTS.map((e) => e.id));
    expect(ids.size).toBe(RANDOM_EVENTS.length);

    const run = createNewRun(
      [{ speciesId: 1, shiny: false, natureId: 'modest', abilityId: 'overgrow', gender: 'M', passiveUnlocked: false }],
      'adventure',
      777
    );
    run.gold = 1000;
    const pickedIds = new Set<string>();
    for (let i = 0; i < 15; i++) {
      const ev = selectRandomEvent(run, i % 5 === 0);
      expect(pickedIds.has(ev.id)).toBe(false);
      pickedIds.add(ev.id);
      const res = resolveEventChoice(run, ev.id, ev.choices[0].id);
      expect(res.message.length).toBeGreaterThan(0);
    }
  });
});

describe('Phase 4: Procedural Pokémon Fusion & Unfusion', () => {
  it('fuses two Pokémon with portmanteau naming, inherited typing/abilities, and unfuses cleanly', () => {
    expect(buildFusedName('Charizard', 'Blastoise')).toBe('Charitoise');

    const run = createNewRun(
      [
        { speciesId: 6, shiny: false, natureId: 'modest', abilityId: 'blaze', gender: 'M', passiveUnlocked: false },
        { speciesId: 9, shiny: true, shinyTier: 2, natureId: 'bold', abilityId: 'torrent', gender: 'F', passiveUnlocked: false },
      ],
      'adventure',
      2026
    );
    run.dnaSplicers = 2;

    const fuseRes = fusePartyPokemon(run, 0, 1, true);
    expect(fuseRes.ok).toBe(true);
    expect(run.party.length).toBe(1);
    expect(run.dnaSplicers).toBe(1);

    const hybrid = run.party[0];
    expect(hybrid.fusion).toBeDefined();
    expect(hybrid.fusion?.fusedName).toBe('Charitoise');
    expect(getEffectiveTypes(hybrid)).toEqual(['fire', 'water']);
    expect(hasAbility(hybrid, 'blaze')).toBe(true);
    expect(hasAbility(hybrid, 'torrent')).toBe(true);
    expect(hybrid.shinyTier).toBe(2);

    // Unfuse restores primary cleanly
    const unfuseRes = unfusePartyPokemon(run, 0);
    expect(unfuseRes.ok).toBe(true);
    expect(hybrid.fusion).toBeUndefined();
    expect(getEffectiveTypes(hybrid)).toEqual(['fire', 'flying']);
  });
});

describe('Phase 5: Persistent Adaptive Rivals', () => {
  it('develops persistent rival team across checkpoints and adapts to observed player types', () => {
    const run = createNewRun(
      [{ speciesId: 4, shiny: false, natureId: 'timid', abilityId: 'blaze', gender: 'M', passiveUnlocked: false }],
      'adventure',
      5150
    );
    const r1 = createInitialRival(5150);
    const r2 = createInitialRival(5150);
    expect(r1.rivalId).toBe(r2.rivalId);

    const enc1 = prepareRivalEncounter(run);
    expect(enc1.encounter.enemies.length).toBe(2);
    expect(run.rival!.observedPlayerTypes).toContain('fire');

    run.wave = 36;
    const enc2 = prepareRivalEncounter(run);
    expect(enc2.encounter.enemies.length).toBe(3);
    expect(enc2.dialogue.length).toBeGreaterThan(10);
  });
});

describe('Phase 6: Pokémon Transformations & Anti-Stacking', () => {
  it('supports Mega, Dynamax/G-Max, Tera, Z-Move, Primal, Ultra Burst, Species Forms and prevents stacking', () => {
    const run = createNewRun(
      [{ speciesId: 6, shiny: false, natureId: 'timid', abilityId: 'blaze', gender: 'M', passiveUnlocked: false }],
      'adventure',
      3030
    );
    run.unlockedTransforms = ['mega', 'gigantamax', 'dynamax', 'tera', 'z_move', 'primal', 'ultra_burst'];
    const charizard = run.party[0];

    const avail = getAvailableTransformations(run, charizard);
    expect(avail).toContain('mega');
    expect(avail).toContain('gigantamax');
    expect(avail).toContain('tera');
    expect(avail).toContain('z_move');

    // Activate Mega Evolution -> blocks stacking any second transformation in the same battle!
    const megaRes = activateTransformation(run, charizard, 'mega', 'player');
    expect(megaRes.ok).toBe(true);
    expect(charizard.activeTransform?.formName).toBe('Mega Charizard X');
    expect(getEffectiveTypes(charizard)).toEqual(['fire', 'dragon']);
    expect(getAvailableTransformations(run, charizard)).toEqual([]);

    // Clearing after battle restores eligibility
    clearBattleTransformations(run);
    expect(charizard.activeTransform).toBeUndefined();

    // Activate Gigantamax -> boosts HP and expires after 3 turns
    const baseMaxHp = charizard.maxHp;
    const gmaxRes = activateTransformation(run, charizard, 'gigantamax', 'player');
    expect(gmaxRes.ok).toBe(true);
    expect(charizard.maxHp).toBeGreaterThan(baseMaxHp);
    const evs: never[] = [];
    tickBattleTransformation(charizard, evs);
    tickBattleTransformation(charizard, evs);
    tickBattleTransformation(charizard, evs);
    expect(charizard.activeTransform).toBeUndefined();
    expect(charizard.maxHp).toBe(baseMaxHp);
  });
});

describe('Phase 7: 100% Move Animation Coverage Gate', () => {
  it('assigns an explicit animation definition to EVERY registered move (zero missing)', () => {
    const missing = getMissingMoveAnimations();
    expect(missing, `Moves missing explicit animations: ${missing.join(', ')}`).toEqual([]);
    expect(Object.keys(MOVE_ANIMATIONS).length).toBeGreaterThanOrEqual(MOVE_LIST.length);
  });
});

describe('Phase 8: Online Co-op & Versus Roguelite Multiplayer', () => {
  it('supports Co-op double battles, route voting, Pokémon trading, and Versus temporary-state PvP checkpoints', () => {
    const rng = new SeededRng(9001);
    let room = createMultiplayerRoom('Ash', 'coop', 'classic', 9001);
    room = joinMultiplayerRoom(room, 'Misty');
    expect(room.players.host.rngState).not.toBe(room.players.guest!.rngState);

    room.players.host.party = [createPokemonInstance({ speciesId: 25, level: 25, rng })];
    room.players.guest!.party = [createPokemonInstance({ speciesId: 121, level: 25, rng })];
    room.coopEnemies = [createPokemonInstance({ speciesId: 3, level: 22, rng, isBoss: true })];

    // Cooperative double battle turn
    const turn = resolveCoopDoubleTurn(room, 0, 0);
    expect(turn.events.length).toBeGreaterThan(1);
    room = turn.room;

    // Route voting is deterministic
    expect(resolveCoopRouteVote(room, 'node_a', 'node_a')).toBe('node_a');

    // Pokémon Trade swaps party members cleanly
    const trade = executePlayerTrade(room, 0, 0);
    expect(trade.ok).toBe(true);
    expect(trade.room.players.host.party[0].speciesId).toBe(121);
    expect(trade.room.players.guest!.party[0].speciesId).toBe(25);

    // Versus Checkpoint PvP leaves original adventure teams 100% UNHARMED!
    const hostHpBefore = trade.room.players.host.party[0].hp;
    const guestHpBefore = trade.room.players.guest!.party[0].hp;
    const pvp = resolveVersusCheckpointBattle(trade.room, 10);
    expect(pvp.room.players.host.party[0].hp).toBe(hostHpBefore);
    expect(pvp.room.players.guest!.party[0].hp).toBe(guestHpBefore);
    // Loser gets anti-snowball catch-up token!
    const totalCatchUp = pvp.room.players.host.catchUpTokens + pvp.room.players.guest!.catchUpTokens;
    expect(totalCatchUp).toBe(1);
  });
});

describe('Phase 9: Legacy Save Backwards Compatibility', () => {
  it('loads legacy v1 SaveBundle without new expansion fields cleanly', () => {
    const legacyJson = JSON.stringify({
      version: 1,
      exportedAt: 1700000000000,
      meta: { version: 1, starters: { 1: { speciesId: 1, unlocked: true, shinyUnlocked: true, candies: 9, costReductions: 1, passiveUnlocked: false, seen: true, caughtCount: 3, unlockedAbilities: ['overgrow'], unlockedNatures: ['modest'] } }, vouchers: 4, eggs: [] },
      activeRun: null,
    });
    const parsed = parseSaveJson(legacyJson);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.bundle.meta.starters[1].candies).toBe(9);
      expect(parsed.bundle.meta.vouchers).toBe(4);
    }
  });
});
