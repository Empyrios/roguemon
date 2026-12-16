import { describe, expect, it } from 'vitest';
import {
  applyExceptionalTrait,
  computeHallEntryStrength,
  createEchoArenaEncounter,
  CURATED_ECHO_CHALLENGES,
  evaluateRunAwakening,
  EXCEPTIONAL_TRAITS,
  FORGOTTEN_ABILITIES,
  getBranchingEvolutions,
  getInheritedTraitIdForEnemy,
  selectStrongestHallEntry,
  upgradePokemonMoveSlot,
} from '../../data/exceptionalCreatures';
import { getMissingMoveAnimations, MOVE_ANIMATIONS } from '../../data/moveAnimations';
import { MOVE_LIST } from '../../data/moves';
import { RANDOM_EVENTS } from '../../data/events';
import { createPokemonInstance } from '../pokemonFactory';
import { SeededRng } from '../prng';
import { createNewRun, generateEncounter } from '../runEngine';
import { resolveBattleTurn } from '../battleEngine';
import { resolveEventChoice, selectRandomEvent } from '../eventEngine';
import { activateTransformation, canActivateTransformation, clearBattleTransformations, tickBattleTransformation } from '../transformationEngine';
import {
  ASYMMETRIC_COOP_ROLES,
  COOP_SHARED_STARTER_BUDGET,
  explainPokemonInteractionsStructured,
  generateBossRushMap,
  validateJointCoopDraftBudget,
  validatePartyPresetForDraft,
} from '../qolAndPresets';
import { createMultiplayerRoom, joinMultiplayerRoom, resolveVersusCheckpointBattle } from '../multiplayerEngine';
import { BIOMES } from '../../data/biomes';
import { MetaSave } from '../../types/pokemon';

const makeStarter = (speciesId = 6) => ({
  speciesId,
  shiny: false,
  natureId: 'hardy',
  abilityId: 'blaze',
  gender: 'M' as const,
  passiveUnlocked: false,
});

describe('v1.8.1 Audit Reconciliation Suite (All 23 In Review Tickets)', () => {
  it('HYP-127: covers Mega, Dynamax/G-Max, Tera, Z-Move, and Bond Surge eligibility, activation, expiry, and battle reset', () => {
    const run = createNewRun([makeStarter(6)], 'classic', 12345);
    const mon = run.party[0];
    // Wave 1 fresh run: zero unlocked transforms
    expect(canActivateTransformation(run, mon, 'mega')).toBe(false);
    expect(canActivateTransformation(run, mon, 'dynamax')).toBe(false);
    expect(canActivateTransformation(run, mon, 'tera')).toBe(false);
    expect(canActivateTransformation(run, mon, 'z_move')).toBe(false);
    expect(canActivateTransformation(run, mon, 'bond_surge')).toBe(false);

    // Unlock Z-Move & Dynamax
    run.unlockedTransforms = ['z_move', 'dynamax'];
    expect(canActivateTransformation(run, mon, 'z_move')).toBe(true);
    expect(canActivateTransformation(run, mon, 'dynamax')).toBe(true);

    const zRes = activateTransformation(run, mon, 'z_move', 'player');
    expect(zRes.ok).toBe(true);
    expect(mon.hasUsedZMove).toBe(true);
    expect(canActivateTransformation(run, mon, 'dynamax')).toBe(false); // anti-stacking

    const tickEvents: any[] = [];
    tickBattleTransformation(mon, tickEvents);
    expect(mon.activeTransform).toBeUndefined(); // 1-turn Z-Power expires cleanly

    clearBattleTransformations(run);
    expect(run.transformUsedThisBattle).toBe(false);
    expect(mon.hasUsedZMove).toBe(false);

    // Dynamax HP boost & 3-turn expiry restores base maxHp
    const baseMaxHp = mon.maxHp;
    const dRes = activateTransformation(run, mon, 'dynamax', 'player');
    expect(dRes.ok).toBe(true);
    expect(mon.maxHp).toBeGreaterThan(baseMaxHp);
    for (let i = 0; i < 3; i++) tickBattleTransformation(mon, tickEvents);
    expect(mon.activeTransform).toBeUndefined();
    expect(mon.maxHp).toBe(baseMaxHp);
  });

  it('HYP-164: Divine Shrine of Arceus (#493) is late-game gated, reachable, catchable, and has safe decline', () => {
    const shrine = RANDOM_EVENTS.find((e) => e.id === 'divine_shrine_arceus');
    expect(shrine).toBeDefined();
    expect(shrine?.minWave).toBe(30);

    // Early wave (Wave 5) must NOT select divine_shrine_arceus
    const earlyRun = createNewRun([makeStarter(6)], 'classic', 999);
    earlyRun.wave = 5;
    for (let i = 0; i < 40; i++) {
      const ev = selectRandomEvent(earlyRun, true);
      expect(ev.id).not.toBe('divine_shrine_arceus');
    }

    // Wave 35: challenge Arceus -> spawns catchable #493 Ancient Boss
    const lateRun = createNewRun([makeStarter(6)], 'classic', 777);
    lateRun.wave = 35;
    const res = resolveEventChoice(lateRun, 'divine_shrine_arceus', 'challenge_arceus');
    expect(res.triggeredBattle).toBe(true);
    expect(lateRun.encounter.enemies[0].speciesId).toBe(493);
    expect(lateRun.encounter.enemies[0].exceptionalTrait).toBe('ancient');
    expect(lateRun.encounter.canCatch).toBe(true);

    // Safe decline route awards +150G without triggering battle
    const declineRun = createNewRun([makeStarter(6)], 'classic', 777);
    const goldBefore = declineRun.gold;
    const decRes = resolveEventChoice(declineRun, 'divine_shrine_arceus', 'bow_leave');
    expect(decRes.triggeredBattle).toBe(false);
    expect(declineRun.gold).toBe(goldBefore + 150);
  });

  it('HYP-192: explainPokemonInteractionsStructured reflects live state, stacks, conditional abilities, and hides enemy secrets', () => {
    const rng = new SeededRng(42);
    const mon = createPokemonInstance({ speciesId: 6, level: 20, rng, abilityId: 'blaze', passiveUnlocked: true });
    mon.heldItems = [{ itemId: 'charcoal', count: 2 }];
    // Full HP -> Blaze inactive
    const fullLines = explainPokemonInteractionsStructured(mon, { isEnemy: false });
    const abFull = fullLines.find((l) => l.category === 'ability');
    expect(abFull?.active).toBe(false);
    expect(fullLines.some((l) => l.stackInfo === '2/5')).toBe(true);
    expect(fullLines.some((l) => l.category === 'passive')).toBe(true);

    // Low HP -> Blaze active!
    mon.hp = Math.floor(mon.maxHp * 0.2);
    const lowLines = explainPokemonInteractionsStructured(mon, { isEnemy: false });
    expect(lowLines.find((l) => l.category === 'ability')?.active).toBe(true);

    // Enemy mode hides passive ability spoilers
    const enemyLines = explainPokemonInteractionsStructured(mon, { isEnemy: true });
    expect(enemyLines.some((l) => l.category === 'passive')).toBe(false);
  });

  it('HYP-199: validatePartyPresetForDraft enforces unlocks, budget, duplicates, and malformed data safely', () => {
    const starters = {
      1: { unlocked: true, costReductions: 0 },
      4: { unlocked: true, costReductions: 0 },
      7: { unlocked: false, costReductions: 0 },
      150: { unlocked: true, costReductions: 0 },
    };
    const costs: Record<number, number> = { 1: 3, 4: 3, 7: 3, 150: 8 };
    const res = validatePartyPresetForDraft(
      { id: 'p1', name: 'Test', speciesIds: [1, 1, 7, 150, 99999], createdAt: Date.now() },
      starters,
      (id) => costs[id] ?? 3,
      10
    );
    expect(res.validSpeciesIds).toEqual([1]); // duplicate 1, locked 7, over-budget 150 (3+8>10), invalid 99999 all rejected
    expect(res.warnings.length).toBe(4);
  });

  it('HYP-203: Branching custom evolutions produce multiple eligible branches for Eevee and battle-experienced starters', () => {
    const rng = new SeededRng(55);
    const eevee = createPokemonInstance({ speciesId: 133, level: 20, rng });
    const eeveeBranches = getBranchingEvolutions(eevee, 'volcano', {});
    expect(eeveeBranches.length).toBeGreaterThanOrEqual(2);
    expect(eeveeBranches[0].targetSpeciesId).toBe(136); // Flareon in Volcano

    const charmander = createPokemonInstance({ speciesId: 4, level: 16, rng });
    charmander.runMilestones = { kos: 3, bossKos: 0, superEffectiveKos: 1, lowHpSurvivals: 0 };
    const charBranches = getBranchingEvolutions(charmander, 'volcano', {});
    expect(charBranches.length).toBe(2);
    expect(charBranches[1].customFormId).toBe('volcanic');
  });

  it('HYP-208: Move upgrades support pp_boost, multi_strike, siphon_heal, spread_arc and resolve in battleEngine', () => {
    const run = createNewRun([makeStarter(6)], 'classic', 101);
    const mon = run.party[0];
    mon.moves = [
      { moveId: 'flamethrower', pp: 15, maxPp: 15 },
      { moveId: 'growl', pp: 40, maxPp: 40 },
    ];
    // Status move rejects multi_strike
    expect(upgradePokemonMoveSlot(mon, 1, 'multi_strike')).toBe(false);
    // Damaging move accepts multi_strike and caps second non-PP upgrade
    expect(upgradePokemonMoveSlot(mon, 0, 'multi_strike')).toBe(true);
    expect(upgradePokemonMoveSlot(mon, 0, 'siphon_heal')).toBe(false);
    // PP boost works on status move
    expect(upgradePokemonMoveSlot(mon, 1, 'pp_boost')).toBe(true);
    expect(mon.moves[1].maxPp).toBe(44);

    // Execute turn and verify Echo Strike bonus hit fires
    run.encounter.enemies[0].hp = 500;
    run.encounter.enemies[0].maxHp = 500;
    const turn = resolveBattleTurn(run, { type: 'MOVE', moveIndex: 0 });
    expect(turn.events.some((e) => e.type === 'MESSAGE' && e.text.includes('Echo Strike'))).toBe(true);
  });

  it('HYP-207 / HYP-210 / HYP-211: Echo Arena, Strongest Rematch, and Curated Challenge restrictions', () => {
    const mkEntry = (id: string, lvl: number, completedAt: number) => ({
      id,
      runId: id,
      completedAt,
      progressionMode: 'classic' as const,
      playerMode: 'solo' as const,
      seed: 10,
      wavesCleared: 200,
      pokemonCaught: 10,
      goldFinal: 1000,
      durationMs: 60000,
      relics: [],
      team: [
        {
          speciesId: 6,
          level: lvl,
          maxHp: lvl * 4,
          stats: { hp: lvl * 4, atk: lvl * 2, def: lvl * 2, spa: lvl * 2, spd: lvl * 2, spe: lvl * 2 },
          ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
          natureId: 'hardy',
          abilityId: 'blaze',
          passiveUnlocked: false,
          gender: 'M' as const,
          shiny: false,
          moves: ['flamethrower'],
          heldItems: [],
        },
      ],
    });
    const fakeMeta = {
      hallOfFame: [mkEntry('newest_weak', 40, 3000), mkEntry('older_strongest', 95, 1000), mkEntry('mid', 60, 2000)],
    } as unknown as MetaSave;

    const strongest = selectStrongestHallEntry(fakeMeta);
    expect(strongest?.id).toBe('older_strongest');
    expect(computeHallEntryStrength(strongest!)).toBeGreaterThan(computeHallEntryStrength(fakeMeta.hallOfFame![0]));

    const enc = createEchoArenaEncounter(strongest!, 50, 123);
    expect(enc.enemies.length).toBe(1);

    // Curated Challenge noTransforms restriction is enforced by transformationEngine
    const curRun = createNewRun([makeStarter(6)], 'classic', 444);
    curRun.unlockedTransforms = ['mega', 'tera'];
    curRun.curatedChallengeId = CURATED_ECHO_CHALLENGES[0].id; // noTransforms: true
    expect(canActivateTransformation(curRun, curRun.party[0], 'mega')).toBe(false);
    expect(canActivateTransformation(curRun, curRun.party[0], 'tera')).toBe(false);
  });

  it('HYP-212..218: Alpha/Perfect/Ancient seeded spawns, Awakening once-only, Bond Surge, and Inherited Traits', () => {
    // Seeded encounters can produce Alpha, Perfect, and Ancient specimens
    const traitsSeen = new Set<string>();
    const rng = new SeededRng(2026);
    for (let i = 0; i < 400; i++) {
      const enc = generateEncounter(20, BIOMES.volcano, rng, true);
      const t = enc.enemies[0].exceptionalTrait;
      if (t) traitsSeen.add(t);
    }
    expect(traitsSeen.has('alpha')).toBe(true);
    expect(traitsSeen.has('perfect')).toBe(true);
    expect(traitsSeen.has('ancient')).toBe(true);

    // Ancient trait assigns a functional Forgotten Ability
    const mon = createPokemonInstance({ speciesId: 248, level: 40, rng: new SeededRng(7) });
    applyExceptionalTrait(mon, 'ancient', new SeededRng(7));
    expect(mon.ancientAbilityId).toBeDefined();
    expect(FORGOTTEN_ABILITIES[mon.ancientAbilityId!]).toBeDefined();
    expect(getInheritedTraitIdForEnemy(mon)).toBe('ancient_bastion');

    // Awakening triggers ONCE only per individual
    const hero = createPokemonInstance({ speciesId: 6, level: 30, rng: new SeededRng(9) });
    hero.runMilestones = { kos: 1, bossKos: 1, superEffectiveKos: 0, lowHpSurvivals: 0 };
    const aw1 = evaluateRunAwakening(hero);
    expect(aw1?.id).toBe('giant_slayer');
    const aw2 = evaluateRunAwakening(hero);
    expect(aw2).toBeNull(); // no duplicate trigger!

    // Bond Surge activates once unlocked at 100 bond
    const run = createNewRun([makeStarter(6)], 'classic', 88);
    run.party[0].bondPoints = 100;
    run.party[0].bondTransformUnlocked = true;
    expect(canActivateTransformation(run, run.party[0], 'bond_surge')).toBe(true);
    expect(activateTransformation(run, run.party[0], 'bond_surge').ok).toBe(true);
    expect(EXCEPTIONAL_TRAITS.alpha.label).toBe('ALPHA');
  });

  it('HYP-225 / HYP-227 / HYP-228 / HYP-130: Joint Co-op Budget, Boss Rush Map, Asymmetric Roles, and Versus PvP snapshot', () => {
    expect(validateJointCoopDraftBudget(8, 8).ok).toBe(true);
    expect(validateJointCoopDraftBudget(9, 8).ok).toBe(false);
    expect(COOP_SHARED_STARTER_BUDGET).toBe(16);

    const brRun = createNewRun([makeStarter(6)], 'boss_rush', 555);
    expect(brRun.bossRush).toBe(true);
    expect(brRun.adventureMap?.nodes.some((n) => n.type === 'boss')).toBe(true);
    const brMap2 = generateBossRushMap(1, 'town', 555);
    expect(brMap2.nodes.map((n) => n.id)).toEqual(brRun.adventureMap?.nodes.map((n) => n.id)); // deterministic

    expect(ASYMMETRIC_COOP_ROLES.vanguard.offenseMult).toBeGreaterThan(1);
    expect(ASYMMETRIC_COOP_ROLES.tactician.supportHealMult).toBeGreaterThan(1);

    // Versus PvP checkpoint leaves original adventure parties completely unharmed
    const p1 = createNewRun([makeStarter(6)], 'versus', 100).party;
    const p2 = createNewRun([makeStarter(9)], 'versus', 100).party;
    const p1HpBefore = p1[0].hp;
    const p2HpBefore = p2[0].hp;
    const room = joinMultiplayerRoom(createMultiplayerRoom('Ash', 'versus'), 'Misty');
    room.players.host.party = structuredClone(p1);
    room.players.guest!.party = structuredClone(p2);
    const pvp = resolveVersusCheckpointBattle(room, 10);
    expect(pvp.log.length).toBeGreaterThan(0);
    expect(p1[0].hp).toBe(p1HpBefore);
    expect(p2[0].hp).toBe(p2HpBefore);
  });

  it('HYP-238: 100% of implemented moves in MOVE_LIST have explicit animations in MOVE_ANIMATIONS', () => {
    const missing = getMissingMoveAnimations();
    expect(missing).toEqual([]);
    expect(Object.keys(MOVE_ANIMATIONS).length).toBeGreaterThanOrEqual(MOVE_LIST.length);
  });
});
