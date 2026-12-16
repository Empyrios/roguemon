import { describe, it, expect } from 'vitest';
import { BIOMES, BIOME_ORDER } from '../../data/biomes';
import {
  GMAX_SPECIES,
  MEGA_SPECIES,
  PRIMAL_SPECIES,
  SPECIES_BATTLE_FORMS,
  ULTRA_BURST_SPECIES,
} from '../../data/transformations';
import { getBattleSpriteChain, getPartyIconChain, getTransformFormSlug } from '../../data/sprites';
import { TYPE_COLORS, getTypeEffectiveness } from '../../data/typesChart';
import { getMove } from '../../data/moves';
import { resolveBattleTurn } from '../battleEngine';
import { createCoopEncounter, resolveCoopBattleTurn } from '../multiplayerEngine';
import { resolveEventChoice } from '../eventEngine';
import { createPokemonInstance } from '../pokemonFactory';
import { SeededRng } from '../prng';
import {
  advanceToNextWave,
  buyShopItem,
  createNewRun,
  ensureValidActivePartyIndex,
  generateEncounter,
  selectLeadPokemon,
  transferHeldItem,
} from '../runEngine';
import { addHeldItem, getEffectiveTypes, getEnemyLevelForWave, getLevelCapForWave } from '../stats';
import {
  activateTransformation,
  canActivateTransformation,
  clearBattleTransformations,
  getAvailableTransformations,
  revertTransformationOnFaint,
  tickBattleTransformation,
} from '../transformationEngine';
import { createDefaultMetaSave, exportSaveJson, parseSaveJson } from '../../services/storage';

describe('HYP-125: Lead Pokémon selection between battles', () => {
  it('reproduces Heracross/Mimikyu scenario: revive Heracross, select as lead, enters next wave first', () => {
    const run = createNewRun(
      [
        { speciesId: 214, shiny: false, natureId: 'adamant', abilityId: 'guts', gender: 'M', passiveUnlocked: false }, // Heracross
        { speciesId: 778, shiny: false, natureId: 'jolly', abilityId: 'disguise', gender: 'F', passiveUnlocked: false }, // Mimikyu
      ],
      'classic',
      12501
    );
    run.gold = 1000;

    // Step 2: Heracross faints, Mimikyu becomes active lead
    run.party[0].hp = 0;
    run.activePartyIndex = 1;
    expect(run.party[run.activePartyIndex].speciesId).toBe(778);

    // Selecting fainted Heracross as lead is rejected without mutating party/HP/bag
    const bagBefore = { ...run.bag };
    expect(selectLeadPokemon(run, 0)).toBe(false);
    expect(run.activePartyIndex).toBe(1);
    expect(run.bag).toEqual(bagBefore);

    // Step 3: Revive Heracross between battles (revival alone must NOT override explicit lead)
    const reviveRes = buyShopItem(run, 'revive', 0);
    expect(reviveRes.ok).toBe(true);
    expect(run.party[0].hp).toBeGreaterThan(0);
    expect(run.activePartyIndex).toBe(1);

    // Step 4: Click healthy Heracross to designate it as lead, then start next wave
    expect(selectLeadPokemon(run, 0)).toBe(true);
    expect(run.activePartyIndex).toBe(0);

    advanceToNextWave(run);
    expect(run.activePartyIndex).toBe(0);
    expect(run.party[run.activePartyIndex].speciesId).toBe(214);
  });

  it('handles switching among multiple conscious members, fallbacks, item transfer, and save/resume', () => {
    const run = createNewRun(
      [
        { speciesId: 1, shiny: false, natureId: 'modest', abilityId: 'overgrow', gender: 'M', passiveUnlocked: false },
        { speciesId: 4, shiny: false, natureId: 'timid', abilityId: 'blaze', gender: 'M', passiveUnlocked: false },
        { speciesId: 7, shiny: false, natureId: 'bold', abilityId: 'torrent', gender: 'F', passiveUnlocked: false },
      ],
      'adventure',
      12502
    );

    // Latest valid conscious selection wins
    expect(selectLeadPokemon(run, 2)).toBe(true);
    expect(selectLeadPokemon(run, 1)).toBe(true);
    expect(run.activePartyIndex).toBe(1);

    // Item transfer does not change lead
    addHeldItem(run.party[0], 'charcoal', 1, 5);
    expect(transferHeldItem(run, 0, 2, 'charcoal')).toBe(true);
    expect(run.activePartyIndex).toBe(1);

    // Save/resume preserves chosen lead
    const saved = exportSaveJson(createDefaultMetaSave(), run);
    const parsed = parseSaveJson(saved);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.bundle.activeRun?.activePartyIndex).toBe(1);
    }

    // Fallback when chosen lead faints before encounter start
    run.party[1].hp = 0;
    expect(ensureValidActivePartyIndex(run)).toBe(0);
    expect(run.activePartyIndex).toBe(0);

    // Single survivor fallback
    run.party[0].hp = 0;
    expect(ensureValidActivePartyIndex(run)).toBe(2);

    // All-fainted fallback
    run.party[2].hp = 0;
    expect(ensureValidActivePartyIndex(run)).toBe(0);

    // Out-of-bounds rejected
    expect(selectLeadPokemon(run, -1)).toBe(false);
    expect(selectLeadPokemon(run, 99)).toBe(false);
  });
});

describe('HYP-126: Final boss level rebalancing across all biomes', () => {
  it('keeps Adventure and Classic/Endless boss levels aligned with attainable player caps across all 16 biomes', () => {
    // Audit every biome in Adventure mode (Acts 1..16, ~7 waves per Act)
    for (let act = 1; act <= BIOME_ORDER.length; act++) {
      const biome = BIOMES[BIOME_ORDER[act - 1]];
      const approxWave = (act - 1) * 7 + 7;
      const cap = getLevelCapForWave(approxWave);
      const bossEnc = generateEncounter(approxWave, biome, new SeededRng(1000 + act), true, 0, 'boss');
      expect(bossEnc.type).toBe('boss');
      const boss = bossEnc.enemies[0];
      expect(boss.isBoss).toBe(true);
      // Boss must never exceed cap + 1 (eliminates the old +9..+17 level gap!)
      expect(boss.level).toBeLessThanOrEqual(cap + (approxWave >= 50 ? 1 : 0));
      expect(boss.level).toBeGreaterThanOrEqual(getEnemyLevelForWave(approxWave, false));
    }

    // Explicit Biome 1 (cap 12) and Biome 3 (wave ~20-21) checks from player report
    const biome1Boss = generateEncounter(7, BIOMES.town, new SeededRng(42), true, 0, 'boss').enemies[0];
    expect(biome1Boss.level).toBeLessThanOrEqual(12);
    expect(biome1Boss.level).toBeGreaterThanOrEqual(10);

    const biome3Boss = generateEncounter(21, BIOMES.forest, new SeededRng(42), true, 0, 'boss').enemies[0];
    expect(biome3Boss.level).toBeLessThanOrEqual(24);
    expect(biome3Boss.level).toBeGreaterThanOrEqual(20);

    // Classic & Endless boss waves (20, 40, 60, ..., 220)
    for (let w = 20; w <= 220; w += 20) {
      const cap = getLevelCapForWave(w);
      const bossLv = getEnemyLevelForWave(w, true);
      expect(bossLv).toBeGreaterThanOrEqual(cap);
      expect(bossLv).toBeLessThanOrEqual(cap + (w >= 50 ? 1 : 0));
    }

    // Determinism check
    const b1 = generateEncounter(21, BIOMES.forest, new SeededRng(999), true, 0, 'boss');
    const b2 = generateEncounter(21, BIOMES.forest, new SeededRng(999), true, 0, 'boss');
    expect(b1.enemies[0].speciesId).toBe(b2.enemies[0].speciesId);
    expect(b1.enemies[0].level).toBe(b2.enemies[0].level);
  });

  it('seeded playtest: realistic Biome 1 (Lv.11) and Biome 3 (Lv.21) parties can defeat rebalanced biome bosses', () => {
    const runBossSim = (wave: number, partyLevel: number, biomeId: 'town' | 'forest', seeds: number[]) => {
      let wins = 0;
      for (const seed of seeds) {
        const rng = new SeededRng(seed);
        const run = createNewRun(
          [
            { speciesId: 4, shiny: false, natureId: 'modest', abilityId: 'blaze', gender: 'M', passiveUnlocked: false },
            { speciesId: 7, shiny: false, natureId: 'bold', abilityId: 'torrent', gender: 'F', passiveUnlocked: false },
            { speciesId: 1, shiny: false, natureId: 'modest', abilityId: 'overgrow', gender: 'M', passiveUnlocked: false },
          ],
          'adventure',
          seed
        );
        run.wave = wave;
        run.levelCap = getLevelCapForWave(wave);
        run.party = [
          createPokemonInstance({ speciesId: partyLevel >= 20 ? 5 : 4, level: partyLevel, rng }),
          createPokemonInstance({ speciesId: partyLevel >= 20 ? 8 : 7, level: partyLevel, rng }),
          createPokemonInstance({ speciesId: partyLevel >= 20 ? 2 : 1, level: partyLevel, rng }),
        ];
        run.activePartyIndex = 0;
        run.encounter = generateEncounter(wave, BIOMES[biomeId], rng, true, 0, 'boss');
        run.phase = 'battle';

        let ended: string | null = null;
        for (let turn = 0; turn < 40 && !ended; turn++) {
          const active = run.party[run.activePartyIndex];
          if (active.hp <= 0) {
            const nextAlive = run.party.findIndex((p) => p.hp > 0);
            if (nextAlive === -1) {
              ended = 'defeat';
              break;
            }
            resolveBattleTurn(run, { type: 'SWITCH', partyIndex: nextAlive });
            continue;
          }
          // Pick highest expected-damage move (power * type effectiveness * STAB)
          const enemy = run.encounter.enemies[run.encounter.activeEnemyIndex];
          const enemyTypes = getEffectiveTypes(enemy);
          const myTypes = getEffectiveTypes(active);
          let bestMoveIdx = 0;
          let bestScore = -1;
          for (let i = 0; i < active.moves.length; i++) {
            const slot = active.moves[i];
            if (slot.pp <= 0) continue;
            const mv = getMove(slot.moveId);
            const stab = myTypes.includes(mv.type) ? 1.5 : 1;
            const eff = mv.category === 'status' ? 0 : getTypeEffectiveness(mv.type, enemyTypes);
            const score = mv.power * stab * eff;
            if (score > bestScore) {
              bestScore = score;
              bestMoveIdx = i;
            }
          }
          const res = resolveBattleTurn(run, { type: 'MOVE', moveIndex: bestMoveIdx });
          ended = res.battleEnded;
        }
        if (ended === 'victory') wins++;
      }
      return wins;
    };

    const seeds = [101, 202, 303, 404, 505, 606, 707, 808];
    const b1Wins = runBossSim(7, 11, 'town', seeds);
    const b3Wins = runBossSim(21, 21, 'forest', seeds);
    expect(b1Wins).toBeGreaterThanOrEqual(5);
    expect(b3Wins).toBeGreaterThanOrEqual(5);
  });
});

describe('HYP-127: Hide unavailable transformation buttons & enforce authoritative eligibility', () => {
  it('starts new runs with no unlocked transformations and rejects unowned transforms in engine', () => {
    const run = createNewRun(
      [
        { speciesId: 6, shiny: false, natureId: 'timid', abilityId: 'blaze', gender: 'M', passiveUnlocked: false }, // Charizard (Mega + G-Max capable)
        { speciesId: 25, shiny: false, natureId: 'timid', abilityId: 'static', gender: 'F', passiveUnlocked: false }, // Pikachu (G-Max only, no Mega)
      ],
      'adventure',
      12701
    );
    const charizard = run.party[0];
    const pikachu = run.party[1];

    // Before unlocks: Mega, G-Max, Dynamax, Tera, Z-Move are all unavailable
    expect(run.unlockedTransforms).toEqual([]);
    expect(getAvailableTransformations(run, charizard)).toEqual([]);
    expect(canActivateTransformation(run, charizard, 'mega')).toBe(false);
    expect(canActivateTransformation(run, charizard, 'gigantamax')).toBe(false);
    expect(canActivateTransformation(run, charizard, 'tera')).toBe(false);

    // Engine rejects direct invocation outside UI
    expect(activateTransformation(run, charizard, 'mega', 'player').ok).toBe(false);
    expect(activateTransformation(run, charizard, 'tera', 'player').ok).toBe(false);

    // Unlock Mega Bracelet via existing event -> Charizard eligible, Pikachu NOT eligible
    resolveEventChoice(run, 'mega_research_cache', 'claim_mega');
    expect(getAvailableTransformations(run, charizard)).toEqual(['mega']);
    expect(getAvailableTransformations(run, pikachu)).toEqual([]);

    // Unlock Dynamax Band + Tera Orb via existing events
    resolveEventChoice(run, 'dynamax_power_spot', 'attune_band');
    resolveEventChoice(run, 'tera_crystal_cavern', 'take_orb');
    expect(getAvailableTransformations(run, charizard)).toEqual(['mega', 'gigantamax', 'tera']);
    expect(getAvailableTransformations(run, pikachu)).toEqual(['gigantamax', 'tera']);

    // Activating Mega immediately hides all remaining transformation actions for this battle
    const res = activateTransformation(run, charizard, 'mega', 'player');
    expect(res.ok).toBe(true);
    expect(getAvailableTransformations(run, charizard)).toEqual([]);
    expect(getAvailableTransformations(run, pikachu)).toEqual([]);
    expect(activateTransformation(run, pikachu, 'tera', 'player').ok).toBe(false);

    // Next battle restores eligibility
    clearBattleTransformations(run);
    expect(getAvailableTransformations(run, charizard)).toEqual(['mega', 'gigantamax', 'tera']);

    // Defeated enemy or fainted player hides all transformations
    run.encounter.enemies[0].hp = 0;
    expect(getAvailableTransformations(run, charizard)).toEqual([]);
    run.encounter.enemies[0].hp = 10;
    charizard.hp = 0;
    expect(getAvailableTransformations(run, charizard)).toEqual([]);
  });
});

describe('HYP-128: Transformation-specific battle sprites and form state', () => {
  it('maps every Mega, Gigantamax, Primal, Ultra Burst, and Species Battle Form to a Showdown form sprite chain', () => {
    for (const idStr of Object.keys(MEGA_SPECIES)) {
      const id = Number(idStr);
      const slug = getTransformFormSlug(id, {
        type: 'mega',
        formName: MEGA_SPECIES[id].formName,
        statMults: {},
        auraColor: MEGA_SPECIES[id].auraColor,
      });
      expect(slug, `Missing Mega slug for species ${id}`).toBeTruthy();
      expect(slug).toContain('mega');
    }

    for (const idStr of Object.keys(GMAX_SPECIES)) {
      const id = Number(idStr);
      const slug = getTransformFormSlug(id, {
        type: 'gigantamax',
        formName: GMAX_SPECIES[id],
        statMults: {},
        auraColor: '#f43f5e',
      });
      expect(slug, `Missing G-Max slug for species ${id}`).toBeTruthy();
      expect(slug).toContain('gmax');
    }

    for (const idStr of Object.keys(PRIMAL_SPECIES)) {
      const id = Number(idStr);
      expect(
        getTransformFormSlug(id, { type: 'primal', formName: PRIMAL_SPECIES[id].formName, statMults: {}, auraColor: '#000' })
      ).toContain('primal');
    }

    for (const idStr of Object.keys(ULTRA_BURST_SPECIES)) {
      const id = Number(idStr);
      expect(
        getTransformFormSlug(id, { type: 'ultra_burst', formName: ULTRA_BURST_SPECIES[id].formName, statMults: {}, auraColor: '#000' })
      ).toContain('ultra');
    }

    for (const idStr of Object.keys(SPECIES_BATTLE_FORMS)) {
      const id = Number(idStr);
      expect(
        getTransformFormSlug(id, { type: 'species_form', formName: SPECIES_BATTLE_FORMS[id].formName, statMults: {}, auraColor: '#000' })
      ).toBeTruthy();
    }
  });

  it('resolves shiny/back form sprites, Tera type aura/typing, and reverts cleanly on expiry, faint, or battle end', () => {
    const run = createNewRun(
      [{ speciesId: 6, shiny: true, natureId: 'timid', abilityId: 'blaze', gender: 'M', passiveUnlocked: false }],
      'classic',
      12801
    );
    run.unlockedTransforms = ['mega', 'gigantamax', 'dynamax', 'tera'];
    const charizard = run.party[0];

    // Base sprite chain before transformation
    const baseBack = getBattleSpriteChain(6, 'charizard', 'back', true, charizard.activeTransform);
    expect(baseBack.primary).not.toContain('charizard-megax');

    // Mega Evolution -> form-specific shiny back sprite + icon + Fire/Dragon typing
    expect(activateTransformation(run, charizard, 'mega', 'player').ok).toBe(true);
    const megaBack = getBattleSpriteChain(6, 'charizard', 'back', true, charizard.activeTransform);
    expect(megaBack.primary).toBe('https://play.pokemonshowdown.com/sprites/gen5-back-shiny/charizard-megax.png');
    expect(megaBack.fallbacks.length).toBeGreaterThanOrEqual(3);
    const megaIcon = getPartyIconChain(6, 'charizard', true, charizard.activeTransform);
    expect(megaIcon.primary).toBe('https://play.pokemonshowdown.com/sprites/gen5-shiny/charizard-megax.png');
    expect(getEffectiveTypes(charizard)).toEqual(['fire', 'dragon']);

    // Battle end reverts cleanly
    clearBattleTransformations(run);
    expect(charizard.activeTransform).toBeUndefined();
    expect(getEffectiveTypes(charizard)).toEqual(['fire', 'flying']);

    // Gigantamax -> G-Max form sprite + 3-turn expiry + clean faint revert
    const normalMaxHp = charizard.maxHp;
    expect(activateTransformation(run, charizard, 'gigantamax', 'player').ok).toBe(true);
    const gmaxFront = getBattleSpriteChain(6, 'charizard', 'front', false, charizard.activeTransform);
    expect(gmaxFront.primary).toBe('https://play.pokemonshowdown.com/sprites/gen5/charizard-gmax.png');
    expect(charizard.maxHp).toBeGreaterThan(normalMaxHp);

    // Fainting reverts transformation and restores base maxHp
    charizard.hp = 0;
    revertTransformationOnFaint(charizard);
    expect(charizard.activeTransform).toBeUndefined();
    expect(charizard.maxHp).toBe(normalMaxHp);

    // Revive and test Terastallisation type-matched aura
    charizard.hp = charizard.maxHp;
    clearBattleTransformations(run);
    charizard.teraType = 'water';
    expect(activateTransformation(run, charizard, 'tera', 'player').ok).toBe(true);
    expect(charizard.activeTransform?.teraType).toBe('water');
    expect(charizard.activeTransform?.auraColor).toBe(TYPE_COLORS.water.hex);
    expect(getEffectiveTypes(charizard)).toEqual(['water']);

    // Expiry tick for temporary forms
    clearBattleTransformations(run);
    expect(activateTransformation(run, charizard, 'gigantamax', 'player').ok).toBe(true);
    const events: never[] = [];
    tickBattleTransformation(charizard, events);
    tickBattleTransformation(charizard, events);
    expect(charizard.activeTransform).toBeDefined();
    tickBattleTransformation(charizard, events);
    expect(charizard.activeTransform).toBeUndefined();
  });
});

describe('HYP-131 & HYP-132: 2v2/2v1 Co-op Double Battles & Gen 6-9 Animated Sprites', () => {
  it('generates 2v2 wild encounters and a mix of stronger 2v1 Raid Bosses & 2v2 Twin Bosses', () => {
    const rng = new SeededRng(13101);
    const hostParty = [createPokemonInstance({ speciesId: 4, level: 10, rng })];
    const guestParty = [createPokemonInstance({ speciesId: 7, level: 10, rng })];

    // Wild Co-op encounter is ALWAYS 2v2
    const wildBattle = createCoopEncounter({
      wave: 3,
      biome: BIOMES.town,
      encounterType: 'wild',
      seed: 13101,
      hostName: 'Ash',
      guestName: 'Misty',
      hostParty,
      guestParty,
      hostActiveIndex: 0,
      guestActiveIndex: 0,
    });
    expect(wildBattle.format).toBe('2v2_wild');
    expect(wildBattle.enemies.length).toBe(2);
    expect(wildBattle.activeEnemyIndices).toEqual([0, 1]);

    // Boss Co-op encounters produce a mix of 2v1 Raid Boss (stronger) and 2v2 Twin Bosses across seeds
    let raidCount = 0;
    let twinCount = 0;
    for (let s = 1; s <= 20; s++) {
      const b = createCoopEncounter({
        wave: 10,
        biome: BIOMES.town,
        encounterType: 'boss',
        seed: s * 997,
        hostName: 'Ash',
        guestName: 'Misty',
        hostParty,
        guestParty,
        hostActiveIndex: 0,
        guestActiveIndex: 0,
      });
      if (b.format === '2v1_raid_boss') {
        raidCount++;
        expect(b.enemies.length).toBe(1);
        expect(b.enemies[0].bossMaxShields).toBeGreaterThanOrEqual(3); // +1 extra shield
      } else {
        twinCount++;
        expect(b.format).toBe('2v2_twin_boss');
        expect(b.enemies.length).toBe(2);
      }
    }
    expect(raidCount).toBeGreaterThan(0);
    expect(twinCount).toBeGreaterThan(0);

    // Resolving a 2v2 turn advances turn, deals damage, and produces log entries
    const afterTurn = resolveCoopBattleTurn(
      wildBattle,
      { type: 'MOVE', moveIndex: 0, targetEnemyIndex: 0 },
      { type: 'MOVE', moveIndex: 0, targetEnemyIndex: 1 }
    );
    expect(afterTurn.turn).toBe(2);
    expect(afterTurn.log.length).toBeGreaterThanOrEqual(2);
  });

  it('uses cohesive 2D Gen 5 pixel-art sprites for Gen 6-9 with animated Showdown GIF fallbacks (HYP-159)', () => {
    const scorbunnyFront = getBattleSpriteChain(813, 'scorbunny', 'front', false);
    expect(scorbunnyFront.primary).toBe('https://play.pokemonshowdown.com/sprites/gen5/scorbunny.png');
    expect(scorbunnyFront.fallbacks).toContain('https://play.pokemonshowdown.com/sprites/ani/scorbunny.gif');
    expect(scorbunnyFront.fallbacks).toContain(
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/813.gif'
    );

    const sprigatitoBackShiny = getBattleSpriteChain(906, 'sprigatito', 'back', true);
    expect(sprigatitoBackShiny.primary).toBe('https://play.pokemonshowdown.com/sprites/gen5-back-shiny/sprigatito.png');
    expect(sprigatitoBackShiny.fallbacks).toContain('https://play.pokemonshowdown.com/sprites/ani-back-shiny/sprigatito.gif');
  });
});
