import { ActiveEncounter, PersistentRivalState, PokemonInstance, PokemonType, RunState } from '../types/pokemon';
import { COUNTER_RECRUITS, getRivalProfile, RIVAL_PROFILES } from '../data/rivals';
import { getSpecies } from '../data/species';
import { SeededRng } from './prng';
import { createPokemonInstance, evolvePokemon, fullHealPokemon, recalculatePokemonStats } from './pokemonFactory';
import { addHeldItem, getEffectiveTypes, getEnemyLevelForWave } from './stats';

export function createInitialRival(seed: number): PersistentRivalState {
  const rng = new SeededRng((seed ^ 0x9e3779b9) >>> 0);
  const profile = rng.pick(RIVAL_PROFILES);
  const aceId = rng.pick(profile.acePool);
  const partnerId = rng.pick(profile.recruitPool);

  const team: PokemonInstance[] = [
    createPokemonInstance({ speciesId: aceId, level: 6, rng }),
    createPokemonInstance({ speciesId: partnerId, level: 5, rng }),
  ];

  return {
    rivalId: profile.id,
    name: profile.name,
    title: profile.title,
    archetype: profile.archetype,
    encountersCompleted: 0,
    winsAgainstPlayer: 0,
    lossesToPlayer: 0,
    observedPlayerTypes: [],
    team,
    dialogueIndex: 0,
  };
}

/**
 * Progressively develops the rival's persistent team before each checkpoint encounter:
 * - Scales levels cleanly to current wave
 * - Evolves eligible team members
 * - Catches a new counter-type or thematic Pokémon (up to 6)
 * - Equips preferred held items/enchantments
 */
export function prepareRivalEncounter(state: RunState): {
  encounter: ActiveEncounter;
  dialogue: string;
} {
  if (!state.rival) {
    state.rival = createInitialRival(state.seed);
  }
  const rival = state.rival;
  const profile = getRivalProfile(rival.rivalId);
  const rng = new SeededRng((state.rngState ^ (rival.encountersCompleted + 1) * 7919) >>> 0);
  const targetLevel = getEnemyLevelForWave(state.wave, false);

  // 1. Level up & evolve persistent team members
  for (let i = 0; i < rival.team.length; i++) {
    const mon = rival.team[i];
    mon.level = Math.max(mon.level, i === 0 ? targetLevel + 1 : Math.max(4, targetLevel - 1));
    recalculatePokemonStats(mon);

    // Evolve up to 2 stages if level threshold met
    for (let step = 0; step < 2; step++) {
      const sp = getSpecies(mon.speciesId);
      if (sp.evolution?.level && mon.level >= sp.evolution.level) {
        evolvePokemon(mon, sp.evolution.targetId);
      }
    }
    fullHealPokemon(mon);
  }

  // 2. Recruit a new Pokémon on subsequent checkpoints (up to 6), adapting to observedPlayerTypes!
  const desiredSize = Math.min(6, 2 + rival.encountersCompleted);
  if (rival.team.length < desiredSize) {
    const ownedBase = new Set(rival.team.map((m) => m.speciesId));
    let candidatePool = profile.recruitPool;
    if (rival.observedPlayerTypes.length > 0) {
      const obsType = rng.pick(rival.observedPlayerTypes);
      const counters = COUNTER_RECRUITS[obsType];
      if (counters && counters.length > 0) {
        candidatePool = counters;
      }
    }
    const fresh = candidatePool.filter((id) => !ownedBase.has(id));
    const newSpeciesId = rng.pick(fresh.length > 0 ? fresh : profile.recruitPool);
    const recruit = createPokemonInstance({
      speciesId: newSpeciesId,
      level: Math.max(5, targetLevel - 1),
      rng,
    });
    // Evolve recruit if wave is high enough
    for (let step = 0; step < 2; step++) {
      const sp = getSpecies(recruit.speciesId);
      if (sp.evolution?.level && recruit.level >= sp.evolution.level) {
        evolvePokemon(recruit, sp.evolution.targetId);
      }
    }
    rival.team.push(recruit);
  }

  // 3. Equip a preferred item on rival's ace as run progresses
  if (rival.encountersCompleted >= 1 && rival.team[0]) {
    const item = profile.preferredItems[rival.encountersCompleted % profile.preferredItems.length];
    addHeldItem(rival.team[0], item, 1, 2);
  }

  const isFinal = state.wave >= 180 || rival.encountersCompleted >= 5;
  const dialogue = isFinal
    ? profile.dialogues.finalShowdown
    : rival.encountersCompleted === 0
      ? profile.dialogues.firstMeet
      : profile.dialogues.midRun;

  // Record the player's currently visible active Pokémon types fairly for FUTURE checkpoints
  const activePlayer = state.party[state.activePartyIndex] ?? state.party[0];
  if (activePlayer) {
    const pTypes: PokemonType[] = getEffectiveTypes(activePlayer);
    for (const t of pTypes) {
      if (!rival.observedPlayerTypes.includes(t)) {
        rival.observedPlayerTypes.push(t);
      }
    }
  }

  rival.encountersCompleted += 1;
  state.rngState = rng.state;

  // Clone rival team for battle so battle mutations don't corrupt persistent roster
  const battleEnemies = rival.team.map((m) => structuredClone(m));

  return {
    dialogue,
    encounter: {
      type: 'trainer',
      trainerName: rival.name,
      trainerTitle: rival.title,
      enemies: battleEnemies,
      activeEnemyIndex: 0,
      canCatch: false,
      turnCount: 0,
    },
  };
}
