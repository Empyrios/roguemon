import {
  BattleAction,
  BattleEvent,
  BattleStatKey,
  MoveDef,
  MoveSlot,
  PokemonInstance,
  PrimaryStatus,
  RunState,
} from '../types/pokemon';
import { getSpecies, getBaseStarterId } from '../data/species';
import { getMove } from '../data/moves';
import { getTypeEffectiveness } from '../data/typesChart';
import { getItem, ITEMS } from '../data/items';
import { getCustomForm } from '../data/customForms';
import {
  applyPostBattleRelics,
  getRelicCount,
  getSoftCappedStacks,
  getTeamSynergySummary,
} from '../data/relics';
import { getActiveItemSets, getBiomeTypeModifier } from '../data/contentExpansion';
import {
  evaluateRunAwakening,
  FORGOTTEN_ABILITIES,
  getBranchingEvolutions,
  getCustomFormCombatPassive,
  getInheritedTraitIdForEnemy,
  INHERITED_TRAITS,
  inheritDefeatedTrait,
} from '../data/exceptionalCreatures';
import { ASYMMETRIC_COOP_ROLES } from './qolAndPresets';
import { DARK_BIOMES } from '../data/biomes';
import { revertTransformationOnFaint, tickBattleTransformation } from './transformationEngine';
import { SeededRng } from './prng';
import {
  applyStatStageDelta,
  createDefaultVolatiles,
  expForLevel,
  getAccuracyStageMultiplier,
  getEffectiveSpeed,
  getEffectiveTypes,
  getHeldItemCount,
  getStatStageMultiplier,
  hasAbility,
  removeHeldItem,
} from './stats';
import {
  getDisplayName,
  getNewMovesAtLevel,
  recalculatePokemonStats,
} from './pokemonFactory';

export interface TurnResolutionResult {
  events: BattleEvent[];
  battleEnded: 'victory' | 'defeat' | 'caught' | 'fled' | null;
  requiresForcedSwitch: boolean;
  caughtSpeciesId?: number;
  caughtShiny?: boolean;
  candiesAwarded?: number;
  goldEarned?: number;
  unlockedInheritedTraitId?: string;
}

const PUNCH_MOVES = new Set([
  'fire_punch',
  'ice_punch',
  'thunder_punch',
  'mach_punch',
  'drain_punch',
  'bullet_punch',
  'meteor_mash',
  'sucker_punch',
]);

export function triggerEntryAbilities(
  incoming: PokemonInstance,
  opponent: PokemonInstance,
  side: 'player' | 'enemy',
  events: BattleEvent[]
): void {
  if (incoming.hp <= 0 || opponent.hp <= 0) return;
  if (hasAbility(incoming, 'intimidate') && !hasAbility(opponent, 'clear_body')) {
    const { appliedDelta, newStage } = applyStatStageDelta(opponent, 'atk', -1);
    if (appliedDelta !== 0) {
      events.push({
        type: 'STAT_STAGE',
        targetSide: side === 'player' ? 'enemy' : 'player',
        targetUid: opponent.uid,
        stat: 'atk',
        delta: appliedDelta,
        newStage,
      });
      events.push({
        type: 'MESSAGE',
        text: `${getDisplayName(incoming)}'s Intimidate lowered ${getDisplayName(opponent)}'s Attack!`,
      });
    }
  }
}

export function triggerSwitchOutAbilities(mon: PokemonInstance): void {
  if (mon.hp <= 0) return;
  if (hasAbility(mon, 'natural_cure') && mon.status !== null) {
    mon.status = null;
    mon.sleepTurns = 0;
  }
  if (hasAbility(mon, 'regenerator')) {
    mon.hp = Math.min(mon.maxHp, mon.hp + Math.max(1, Math.floor(mon.maxHp / 3)));
  }
  mon.volatiles = createDefaultVolatiles();
}

export function checkHeldBerries(
  mon: PokemonInstance,
  side: 'player' | 'enemy',
  events: BattleEvent[]
): void {
  if (mon.hp <= 0) return;

  // Sitrus Berry: heal 25% when below 50% HP
  if (mon.hp <= Math.floor(mon.maxHp * 0.5) && getHeldItemCount(mon, 'sitrus_berry') > 0) {
    removeHeldItem(mon, 'sitrus_berry', 1);
    const heal = Math.max(1, Math.floor(mon.maxHp * 0.25));
    mon.hp = Math.min(mon.maxHp, mon.hp + heal);
    events.push({
      type: 'ITEM_TRIGGER',
      side,
      pokemonUid: mon.uid,
      itemName: 'Sitrus Berry',
      text: `${getDisplayName(mon)} ate its Sitrus Berry and restored HP!`,
    });
    events.push({
      type: 'HEAL',
      targetSide: side,
      targetUid: mon.uid,
      amount: heal,
      newHp: mon.hp,
      maxHp: mon.maxHp,
      reason: 'Sitrus Berry',
    });
  }

  // Lum Berry: cure primary status or confusion
  if ((mon.status !== null || mon.volatiles.confusionTurns > 0) && getHeldItemCount(mon, 'lum_berry') > 0) {
    removeHeldItem(mon, 'lum_berry', 1);
    mon.status = null;
    mon.sleepTurns = 0;
    mon.volatiles.confusionTurns = 0;
    events.push({
      type: 'ITEM_TRIGGER',
      side,
      pokemonUid: mon.uid,
      itemName: 'Lum Berry',
      text: `${getDisplayName(mon)} ate its Lum Berry and cured its status!`,
    });
    events.push({
      type: 'STATUS_CLEARED',
      targetSide: side,
      targetUid: mon.uid,
      reason: 'Lum Berry',
    });
  }
}

export function getTypeBoosterMultiplier(mon: PokemonInstance, moveType: string): number {
  let stacks = 0;
  for (const h of mon.heldItems) {
    const def = ITEMS[h.itemId];
    if (def?.category === 'held_type' && def.boostType === moveType) {
      stacks += h.count;
    }
  }
  return 1 + getSoftCappedStacks(stacks) * 0.2;
}

export function calculateDamage(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDef,
  rng: SeededRng,
  powerScale = 1.0
): { damage: number; effectiveness: number; isCrit: boolean; absorbed?: boolean } {
  const atkTypes = getEffectiveTypes(attacker);
  const defTypes = getEffectiveTypes(defender);
  const defSp = getSpecies(defender.speciesId);
  const ignoresDefAbilities = hasAbility(attacker, 'mold_breaker');

  // Immunity abilities
  if (!ignoresDefAbilities) {
    if (move.type === 'ground' && hasAbility(defender, 'levitate')) {
      return { damage: 0, effectiveness: 0, isCrit: false };
    }
    if (move.type === 'electric' && hasAbility(defender, 'volt_absorb')) {
      return { damage: 0, effectiveness: 0, isCrit: false, absorbed: true };
    }
    if (move.type === 'water' && hasAbility(defender, 'water_absorb')) {
      return { damage: 0, effectiveness: 0, isCrit: false, absorbed: true };
    }
    if (move.type === 'fire' && hasAbility(defender, 'flash_fire')) {
      return { damage: 0, effectiveness: 0, isCrit: false, absorbed: true };
    }
  }

  const effectiveness = getTypeEffectiveness(move.type, defTypes);
  if (effectiveness === 0) {
    return { damage: 0, effectiveness: 0, isCrit: false };
  }

  // Critical hit check (+ Scope Lens & Crit Prism enchant)
  let critStage =
    (move.critRatio ?? 1) -
    1 +
    getHeldItemCount(attacker, 'scope_lens') +
    getHeldItemCount(attacker, 'enchant_crit_prism');
  const critRates = [1 / 24, 1 / 8, 1 / 2, 1];
  const critProb = critRates[Math.min(critStage, critRates.length - 1)];
  const isCrit = rng.chance(critProb);

  // Move Power modifiers
  let power = move.power * powerScale;
  if (move.id === 'facade' && attacker.status !== null) {
    power *= 2;
  }
  if (hasAbility(attacker, 'technician') && power <= 60) {
    power *= 1.5;
  }
  if (hasAbility(attacker, 'iron_fist') && PUNCH_MOVES.has(move.id)) {
    power *= 1.2;
  }
  if (hasAbility(attacker, 'sheer_force') && move.secondary) {
    power *= 1.3;
  }

  // Pinched starter abilities
  const lowHp = attacker.hp <= Math.floor(attacker.maxHp / 3);
  if (lowHp) {
    if (move.type === 'grass' && hasAbility(attacker, 'overgrow')) power *= 1.5;
    if (move.type === 'fire' && hasAbility(attacker, 'blaze')) power *= 1.5;
    if (move.type === 'water' && hasAbility(attacker, 'torrent')) power *= 1.5;
    if (move.type === 'bug' && hasAbility(attacker, 'swarm')) power *= 1.5;
  }

  // Weather-like passive abilities
  if (move.type === 'fire' && hasAbility(attacker, 'drought')) power *= 1.25;
  if (move.type === 'water' && hasAbility(attacker, 'drizzle')) power *= 1.25;

  // Held Type Booster items
  power *= getTypeBoosterMultiplier(attacker, move.type);

  // Offensive & Defensive stats with stages (crits ignore unfavorable stages)
  const isPhysical = move.category === 'physical';
  const atkStage = isPhysical ? attacker.statStages.atk : attacker.statStages.spa;
  const defStage = isPhysical ? defender.statStages.def : defender.statStages.spd;

  const effAtkStage = isCrit ? Math.max(0, atkStage) : atkStage;
  const effDefStage = isCrit ? Math.min(0, defStage) : defStage;

  let A = (isPhysical ? attacker.stats.atk : attacker.stats.spa) * getStatStageMultiplier(effAtkStage);
  let D = (isPhysical ? defender.stats.def : defender.stats.spd) * getStatStageMultiplier(effDefStage);

  // Active Battle Transformation stat multipliers (Mega, Dynamax, G-Max, Tera, Z-Move, Primal, Ultra Burst, Battle Forms)
  if (attacker.activeTransform) {
    const m = isPhysical ? attacker.activeTransform.statMults.atk : attacker.activeTransform.statMults.spa;
    if (m) A *= m;
  }
  if (defender.activeTransform) {
    const m = isPhysical ? defender.activeTransform.statMults.def : defender.activeTransform.statMults.spd;
    if (m) D *= m;
  }

  if (isPhysical) {
    if (hasAbility(attacker, 'huge_power')) A *= 2;
    if (hasAbility(attacker, 'guts') && attacker.status !== null) {
      A *= 1.5;
    } else if (attacker.status === 'BRN' && move.id !== 'facade') {
      A *= 0.5;
    }
    if (!ignoresDefAbilities && hasAbility(defender, 'marvel_scale') && defender.status !== null) {
      D *= 1.5;
    }
  }

  // Eviolite Shard: +30% Def/SpD per stack if defender can still evolve
  const evioliteStacks = getHeldItemCount(defender, 'eviolite_shard');
  if (evioliteStacks > 0 && defSp.evolution) {
    D *= 1 + evioliteStacks * 0.3;
  }

  // Base Gen 6+ Damage Formula
  const baseDamage = Math.floor(
    (Math.floor((2 * attacker.level) / 5 + 2) * power * (A / Math.max(1, D))) / 50 + 2
  );

  let mod = 1.0;

  // STAB (using effective types including Custom Forms, Type-Shifter Cores & Terastallisation)
  if (atkTypes.includes(move.type)) {
    const isTeraBoost = attacker.activeTransform?.type === 'tera' && attacker.activeTransform.teraType === move.type;
    mod *= hasAbility(attacker, 'adaptability') || isTeraBoost ? 2.0 : 1.5;
  }

  // Effectiveness
  mod *= effectiveness;

  // Crit (+ Crit Prism enchant bonus damage)
  if (isCrit) {
    const critPrismStacks = getHeldItemCount(attacker, 'enchant_crit_prism');
    const baseCrit = hasAbility(attacker, 'sniper') ? 2.25 : 1.5;
    mod *= baseCrit + critPrismStacks * 0.2;
  }

  // Stackable Enchantment Offensive & Defensive Modifiers
  const solarStacks = getHeldItemCount(attacker, 'enchant_solar_ember');
  if (solarStacks > 0 && move.type === 'fire') mod *= 1 + solarStacks * 0.15;

  const frostStacks = getHeldItemCount(attacker, 'enchant_frostbite');
  if (frostStacks > 0 && move.type === 'ice') mod *= 1 + frostStacks * 0.15;

  const venomStacks = getHeldItemCount(attacker, 'enchant_venom_core');
  if (venomStacks > 0 && defender.status !== null) mod *= 1 + venomStacks * 0.15;

  const execStacks = getHeldItemCount(attacker, 'enchant_executioner');
  if (execStacks > 0 && defender.hp <= defender.maxHp * 0.4) {
    mod *= 1 + execStacks * 0.22;
  }

  const berserkStacks = getHeldItemCount(attacker, 'enchant_berserker');
  if (berserkStacks > 0) {
    const missingRatio = Math.max(0, 1 - attacker.hp / Math.max(1, attacker.maxHp));
    mod *= 1 + missingRatio * berserkStacks * 0.35;
  }

  const chaosStacks = getHeldItemCount(attacker, 'enchant_chaos_sigil');
  if (chaosStacks > 0) mod *= 1 + chaosStacks * 0.12;

  const aegisStacks = getHeldItemCount(defender, 'enchant_aegis');
  if (aegisStacks > 0) {
    mod *= Math.max(0.55, 1 - aegisStacks * 0.1);
  }

  // Defensive abilities
  if (!ignoresDefAbilities) {
    if (hasAbility(defender, 'thick_fat') && (move.type === 'fire' || move.type === 'ice')) {
      mod *= 0.5;
    }
    if (hasAbility(defender, 'multiscale') && defender.hp === defender.maxHp) {
      mod *= 0.5;
    }
  }

  // Random roll (0.85..1.00)
  const randFactor = 0.85 + rng.next() * 0.15;
  mod *= randFactor;

  const finalDamage = Math.max(1, Math.floor(baseDamage * mod));
  return { damage: finalDamage, effectiveness, isCrit };
}

function canApplyPrimaryStatus(target: PokemonInstance, status: Exclude<PrimaryStatus, null>): boolean {
  if (target.status !== null) return false;
  const types = getEffectiveTypes(target);
  if (status === 'BRN' && types.includes('fire')) return false;
  if ((status === 'PSN' || status === 'TOX') && (types.includes('poison') || types.includes('steel') || hasAbility(target, 'immunity'))) {
    return false;
  }
  if (status === 'PAR' && types.includes('electric')) return false;
  if (status === 'FRZ' && types.includes('ice')) return false;
  if (status === 'SLP' && hasAbility(target, 'insomnia')) return false;
  return true;
}

/** Smart Enemy AI move selector (wave-aware tactical scoring — HYP-162) */
export function chooseEnemyMoveIndex(
  enemy: PokemonInstance,
  player: PokemonInstance,
  rng: SeededRng,
  wave = 1
): number {
  const usable = enemy.moves
    .map((slot, idx) => ({ slot, idx, def: getMove(slot.moveId) }))
    .filter((m) => m.slot.pp > 0);

  if (usable.length === 0) return 0;

  const enemyTypes = getEffectiveTypes(enemy);
  const playerTypes = getEffectiveTypes(player);
  // Late-game enemies (Wave 30+) make sharper tactical decisions with less random noise
  const noiseScale = wave >= 80 ? 3 : wave >= 30 ? 5 : 8;

  let bestIdx = usable[0].idx;
  let bestScore = -999;

  for (const m of usable) {
    let score = 10 + rng.next() * noiseScale;
    const def = m.def;

    if (def.category === 'status') {
      if (def.healRatio && enemy.hp < enemy.maxHp * 0.48) {
        score += wave >= 40 ? 95 : 75;
      } else if (def.healRatio) {
        score -= 45;
      } else if (def.protect) {
        score += enemy.volatiles.protectStreak === 0 ? 15 : -50;
      } else if (def.statusEffect) {
        score += canApplyPrimaryStatus(player, def.statusEffect) ? (wave >= 40 ? 52 : 42) : -55;
      } else if (def.statChanges?.target === 'self') {
        const totalBoost = Object.values(def.statChanges.stages).reduce((a, b) => a + (b ?? 0), 0);
        const alreadyBoosted = enemy.statStages.atk >= 2 || enemy.statStages.spa >= 2;
        score += !alreadyBoosted && enemy.hp > enemy.maxHp * 0.6 ? 34 + totalBoost * 12 : -20;
      } else if (def.volatileEffect === 'leech_seed') {
        score += !player.volatiles.leechSeed && !playerTypes.includes('grass') ? 40 : -50;
      } else {
        score += 12;
      }
    } else {
      const eff = getTypeEffectiveness(def.type, playerTypes);
      if (eff === 0) {
        score -= 120;
      } else {
        const stab = enemyTypes.includes(def.type) ? 1.5 : 1.0;
        const hits = def.multiHit ? (def.multiHit[0] + def.multiHit[1]) / 2 : 1;
        const atkStat = def.category === 'physical' ? enemy.stats.atk : enemy.stats.spa;
        const defStat = def.category === 'physical' ? player.stats.def : player.stats.spd;
        const statRatio = Math.min(2.2, Math.max(0.5, atkStat / Math.max(1, defStat)));
        const expected = def.power * hits * stab * eff * ((def.accuracy || 100) / 100) * (wave >= 30 ? statRatio : 1);
        score += expected * 0.65;
        if (eff >= 2 && wave >= 30) {
          score += 18;
        }
        if (def.priority && def.priority > 0 && player.hp < player.maxHp * 0.3) {
          score += 45;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestIdx = m.idx;
    }
  }

  return bestIdx;
}

/** Calculate Boss Shield threshold HP for current remaining shields */
function getShieldThresholdHp(mon: PokemonInstance): number {
  if (!mon.isBoss || !mon.bossMaxShields || !mon.bossShields || mon.bossShields <= 0) return 0;
  // Example: 2 shields -> thresholds at 66% and 33% HP; 3 shields -> 75%, 50%, 25%
  const segments = mon.bossMaxShields + 1;
  return Math.max(1, Math.floor((mon.maxHp * mon.bossShields) / segments));
}

function executeSingleAttack(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  moveSlot: MoveSlot,
  attackerSide: 'player' | 'enemy',
  rng: SeededRng,
  events: BattleEvent[],
  state: RunState
): void {
  const defenderSide = attackerSide === 'player' ? 'enemy' : 'player';
  const move = getMove(moveSlot.moveId);
  const atkName = getDisplayName(attacker);
  const defName = getDisplayName(defender);

  // Pre-action status checks
  if (attacker.volatiles.flinched) {
    attacker.volatiles.flinched = false;
    events.push({ type: 'MESSAGE', text: `${atkName} flinched and couldn't move!` });
    return;
  }

  if (attacker.status === 'SLP') {
    if (attacker.sleepTurns > 0) {
      attacker.sleepTurns -= 1;
      events.push({ type: 'MESSAGE', text: `${atkName} is fast asleep!` });
      return;
    } else {
      attacker.status = null;
      events.push({ type: 'STATUS_CLEARED', targetSide: attackerSide, targetUid: attacker.uid, reason: 'woke up' });
      events.push({ type: 'MESSAGE', text: `${atkName} woke up!` });
    }
  }

  if (attacker.status === 'FRZ') {
    if (rng.chance(0.25) || move.type === 'fire') {
      attacker.status = null;
      events.push({ type: 'STATUS_CLEARED', targetSide: attackerSide, targetUid: attacker.uid, reason: 'thawed out' });
      events.push({ type: 'MESSAGE', text: `${atkName} thawed out!` });
    } else {
      events.push({ type: 'MESSAGE', text: `${atkName} is frozen solid!` });
      return;
    }
  }

  if (attacker.status === 'PAR' && rng.chance(0.25)) {
    events.push({ type: 'MESSAGE', text: `${atkName} is paralyzed! It can't move!` });
    return;
  }

  if (attacker.volatiles.confusionTurns > 0) {
    attacker.volatiles.confusionTurns -= 1;
    if (attacker.volatiles.confusionTurns === 0) {
      events.push({ type: 'MESSAGE', text: `${atkName} snapped out of its confusion!` });
    } else if (rng.chance(0.33)) {
      const selfDmg = Math.max(1, Math.floor(attacker.maxHp * 0.12));
      attacker.hp = Math.max(0, attacker.hp - selfDmg);
      events.push({ type: 'MESSAGE', text: `${atkName} hurt itself in its confusion!` });
      events.push({
        type: 'DAMAGE',
        targetSide: attackerSide,
        targetUid: attacker.uid,
        amount: selfDmg,
        newHp: attacker.hp,
        maxHp: attacker.maxHp,
        isCrit: false,
        effectiveness: 1,
      });
      return;
    }
  }

  // Deduct PP (Pressure costs +1 PP)
  const ppCost = hasAbility(defender, 'pressure') ? 2 : 1;
  moveSlot.pp = Math.max(0, moveSlot.pp - ppCost);

  // Leppa Berry check if PP hit 0
  if (moveSlot.pp === 0 && getHeldItemCount(attacker, 'leppa_berry') > 0) {
    removeHeldItem(attacker, 'leppa_berry', 1);
    moveSlot.pp = Math.min(moveSlot.maxPp, moveSlot.pp + 10);
    events.push({
      type: 'ITEM_TRIGGER',
      side: attackerSide,
      pokemonUid: attacker.uid,
      itemName: 'Leppa Berry',
      text: `${atkName} ate its Leppa Berry and restored 10 PP to ${move.name}!`,
    });
  }

  events.push({
    type: 'MOVE_USED',
    side: attackerSide,
    attackerUid: attacker.uid,
    moveId: move.id,
    moveName: move.name,
    moveType: move.type,
  });

  // Protect
  if (move.protect) {
    const successChance = 1 / Math.pow(2, attacker.volatiles.protectStreak);
    if (rng.chance(successChance)) {
      attacker.volatiles.protected = true;
      attacker.volatiles.protectStreak += 1;
      events.push({ type: 'MESSAGE', text: `${atkName} protected itself!` });
    } else {
      attacker.volatiles.protectStreak = 0;
      events.push({ type: 'MESSAGE', text: `But it failed!` });
    }
    return;
  } else {
    attacker.volatiles.protectStreak = 0;
  }

  // Self-targeting status moves (heal or self stat boost)
  if (move.category === 'status' && (move.healRatio || move.statChanges?.target === 'self')) {
    if (move.healRatio) {
      const heal = Math.max(1, Math.floor(attacker.maxHp * move.healRatio));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      events.push({
        type: 'HEAL',
        targetSide: attackerSide,
        targetUid: attacker.uid,
        amount: heal,
        newHp: attacker.hp,
        maxHp: attacker.maxHp,
        reason: move.name,
      });
      events.push({ type: 'MESSAGE', text: `${atkName} restored its HP!` });
    }
    if (move.statChanges?.target === 'self') {
      for (const [stat, delta] of Object.entries(move.statChanges.stages)) {
        if (!delta) continue;
        const { appliedDelta, newStage } = applyStatStageDelta(attacker, stat as BattleStatKey, delta);
        if (appliedDelta !== 0) {
          events.push({
            type: 'STAT_STAGE',
            targetSide: attackerSide,
            targetUid: attacker.uid,
            stat: stat as BattleStatKey,
            delta: appliedDelta,
            newStage,
          });
        }
      }
      events.push({ type: 'MESSAGE', text: `${atkName}'s stats changed!` });
    }
    return;
  }

  // Target Protected?
  if (defender.volatiles.protected) {
    events.push({ type: 'MESSAGE', text: `${defName} protected itself!` });
    return;
  }

  // Accuracy Check (Z-Power Surge bypasses accuracy checks!)
  if (move.accuracy > 0 && attacker.activeTransform?.type !== 'z_move') {
    let acc = move.accuracy;
    if (hasAbility(attacker, 'compound_eyes')) acc *= 1.3;
    const stageNet = attacker.statStages.acc - defender.statStages.eva;
    acc *= getAccuracyStageMultiplier(stageNet);
    if (hasAbility(defender, 'sand_veil')) acc *= 0.9;
    const chronoDef = getHeldItemCount(defender, 'enchant_chrono');
    if (chronoDef > 0) acc *= Math.max(0.65, 1 - chronoDef * 0.07);
    if (!rng.chance(Math.min(1, acc / 100))) {
      events.push({ type: 'MISS', side: attackerSide, moveName: move.name });
      events.push({ type: 'MESSAGE', text: `${atkName}'s ${move.name} missed!` });
      return;
    }
  }

  // Opponent-targeting status moves
  if (move.category === 'status') {
    if (move.statusEffect) {
      if (canApplyPrimaryStatus(defender, move.statusEffect)) {
        defender.status = move.statusEffect;
        if (move.statusEffect === 'SLP') defender.sleepTurns = rng.int(1, 3);
        if (move.statusEffect === 'TOX') defender.volatiles.toxicCounter = 1;
        events.push({
          type: 'STATUS_APPLIED',
          targetSide: defenderSide,
          targetUid: defender.uid,
          status: move.statusEffect,
        });
        events.push({ type: 'MESSAGE', text: `${defName} was afflicted with ${move.statusEffect}!` });
        if (hasAbility(defender, 'synchronise') && (move.statusEffect === 'BRN' || move.statusEffect === 'PAR' || move.statusEffect === 'PSN')) {
          if (canApplyPrimaryStatus(attacker, move.statusEffect)) {
            attacker.status = move.statusEffect;
            events.push({ type: 'STATUS_APPLIED', targetSide: attackerSide, targetUid: attacker.uid, status: move.statusEffect });
          }
        }
      } else {
        events.push({ type: 'MESSAGE', text: `It doesn't affect ${defName}...` });
      }
    }
    if (move.volatileEffect === 'confusion') {
      if (defender.volatiles.confusionTurns === 0) {
        defender.volatiles.confusionTurns = rng.int(2, 4);
        events.push({ type: 'STATUS_APPLIED', targetSide: defenderSide, targetUid: defender.uid, status: 'confusion' });
        events.push({ type: 'MESSAGE', text: `${defName} became confused!` });
      } else {
        events.push({ type: 'MESSAGE', text: `${defName} is already confused!` });
      }
    }
    if (move.volatileEffect === 'leech_seed') {
      const defSp = getSpecies(defender.speciesId);
      if (!defSp.types.includes('grass') && !defender.volatiles.leechSeed) {
        defender.volatiles.leechSeed = true;
        events.push({ type: 'STATUS_APPLIED', targetSide: defenderSide, targetUid: defender.uid, status: 'leech_seed' });
        events.push({ type: 'MESSAGE', text: `${defName} was seeded!` });
      } else {
        events.push({ type: 'MESSAGE', text: `It doesn't affect ${defName}...` });
      }
    }
    if (move.statChanges?.target === 'opponent') {
      if (hasAbility(defender, 'clear_body')) {
        events.push({ type: 'MESSAGE', text: `${defName}'s Clear Body prevents stat drops!` });
      } else {
        for (const [stat, delta] of Object.entries(move.statChanges.stages)) {
          if (!delta) continue;
          if (stat === 'acc' && delta < 0 && hasAbility(defender, 'keen_eye')) continue;
          const { appliedDelta, newStage } = applyStatStageDelta(defender, stat as BattleStatKey, delta);
          if (appliedDelta !== 0) {
            events.push({
              type: 'STAT_STAGE',
              targetSide: defenderSide,
              targetUid: defender.uid,
              stat: stat as BattleStatKey,
              delta: appliedDelta,
              newStage,
            });
          }
        }
        events.push({ type: 'MESSAGE', text: `${defName}'s stats fell!` });
      }
    }
    checkHeldBerries(defender, defenderSide, events);
    return;
  }

  // Damaging Move (supports Multi-Hit + Multi-Lens + Arcane Echo enchant!)
  const multiLensStacks = getHeldItemCount(attacker, 'multi_lens');
  const echoStacks = getHeldItemCount(attacker, 'enchant_arcane_echo');
  const triggeredEcho = echoStacks > 0 && rng.chance(Math.min(0.75, echoStacks * 0.18));
  const baseHits = move.multiHit ? rng.int(move.multiHit[0], move.multiHit[1]) : 1;
  const totalHits = baseHits + multiLensStacks + (triggeredEcho ? 1 : 0);
  if (multiLensStacks > 0) {
    events.push({
      type: 'ITEM_TRIGGER',
      side: attackerSide,
      pokemonUid: attacker.uid,
      itemName: 'Multi-Hit Lens',
      text: `${atkName}'s Multi-Hit Lens added +${multiLensStacks} bonus strike${multiLensStacks > 1 ? 's' : ''}!`,
    });
  }
  if (triggeredEcho) {
    events.push({
      type: 'ITEM_TRIGGER',
      side: attackerSide,
      pokemonUid: attacker.uid,
      itemName: 'Arcane Echo',
      text: `${atkName}'s Arcane Echo resonated for a bonus strike!`,
    });
  }
  let totalDamageDealt = 0;
  let hitsLanded = 0;
  let lastEffectiveness = 1;

  for (let hit = 0; hit < totalHits; hit++) {
    if (defender.hp <= 0) break;
    const isMultiLensBonusHit = hit >= baseHits;
    const powerScale = isMultiLensBonusHit ? 0.45 : 1.0;

    const res = calculateDamage(attacker, defender, move, rng, powerScale);
    lastEffectiveness = res.effectiveness;

    // Apply Team Cohesion, Team Relics, Meta Skill Tree, Challenge Modifiers, Biome Modifiers & Item Sets (v1.4.0)
    if (res.damage > 0) {
      const synergy = getTeamSynergySummary(state);
      const metaB = state.metaBonuses;
      const mods = state.runConfig?.modifiers ?? [];
      const glassMult = mods.includes('glass_cannon') ? 1.35 : 1.0;
      const biomeMult = getBiomeTypeModifier(state.biomeId, move.type);
      const atkSets = getActiveItemSets(attacker);
      const defSets = getActiveItemSets(defender);
      const atkSetMult = atkSets.reduce((m, s) => m * (s.offenseMult ?? 1), 1);
      const defSetMult = defSets.reduce((m, s) => m * (s.defenseMult ?? 1), 1);
      const atkFormPassive = getCustomFormCombatPassive(attacker.customFormId);
      const defFormPassive = getCustomFormCombatPassive(defender.customFormId);
      const formCombatMult = atkFormPassive.offenseMult * defFormPassive.defenseMult;

      // Forgotten Abilities (HYP-212), Awakened Passives (HYP-214), Inherited Traits (HYP-218), Asymmetric Role (HYP-228)
      const atkAncient = attacker.ancientAbilityId ? FORGOTTEN_ABILITIES[attacker.ancientAbilityId] : undefined;
      const defAncient = defender.ancientAbilityId ? FORGOTTEN_ABILITIES[defender.ancientAbilityId] : undefined;
      const ancientAtkMult = atkAncient?.offenseMult ?? 1;
      const ancientDefMult =
        defAncient && (defAncient.id !== 'fossil_carapace' || defender.hp / Math.max(1, defender.maxHp) > 0.5)
          ? defAncient.defenseMult
          : 1;
      const atkAwakenedMult =
        attacker.awakenedPassiveId === 'giant_slayer' && (defender.isBoss || state.encounter.type === 'trainer')
          ? 1.15
          : attacker.awakenedPassiveId === 'executioner_focus'
            ? 1.12
            : 1;
      const defAwakenedMult =
        defender.awakenedPassiveId === 'unbreakable_will' && defender.hp / Math.max(1, defender.maxHp) < 0.5
          ? 0.85
          : 1;
      const atkInherited = attacker.inheritedTraitId ? INHERITED_TRAITS[attacker.inheritedTraitId] : undefined;
      const defInherited = defender.inheritedTraitId ? INHERITED_TRAITS[defender.inheritedTraitId] : undefined;
      const traitMult =
        ancientAtkMult *
        ancientDefMult *
        atkAwakenedMult *
        defAwakenedMult *
        (atkInherited?.offenseMult ?? 1) *
        (defInherited?.defenseMult ?? 1);
      const asymRoleMult =
        attackerSide === 'player' && state.playerMode === 'coop' && state.asymmetricRole === 'vanguard'
          ? ASYMMETRIC_COOP_ROLES.vanguard.offenseMult
          : 1;

      if (attackerSide === 'player') {
        let mult =
          synergy.offenseMultiplier *
          (metaB?.offenseMult ?? 1) *
          glassMult *
          biomeMult *
          atkSetMult *
          defSetMult *
          formCombatMult *
          traitMult *
          asymRoleMult;
        if (defender.isBoss || state.encounter.type === 'trainer') {
          mult *= synergy.bossDamageMultiplier * (metaB?.bossMult ?? 1);
        }
        if (mods.includes('monotype')) {
          const leadTypes = getEffectiveTypes(state.party[0]);
          const sharesType = leadTypes.some((t) =>
            state.party.every((p) => getEffectiveTypes(p).includes(t))
          );
          if (sharesType) mult *= 1.15;
        }
        res.damage = Math.max(1, Math.round(res.damage * mult));
      } else {
        const defMult =
          synergy.damageTakenMultiplier *
          (metaB?.defenseMult ?? 1) *
          glassMult *
          biomeMult *
          atkSetMult *
          defSetMult *
          traitMult;
        res.damage = Math.max(1, Math.round(res.damage * defMult));
      }
    }

    if (res.absorbed) {
      const heal = Math.max(1, Math.floor(defender.maxHp * 0.25));
      defender.hp = Math.min(defender.maxHp, defender.hp + heal);
      events.push({
        type: 'HEAL',
        targetSide: defenderSide,
        targetUid: defender.uid,
        amount: heal,
        newHp: defender.hp,
        maxHp: defender.maxHp,
        reason: 'Absorb',
      });
      events.push({ type: 'MESSAGE', text: `${defName} absorbed the attack!` });
      return;
    }

    if (res.effectiveness === 0) {
      events.push({ type: 'EFFECTIVENESS', multiplier: 0 });
      events.push({ type: 'MESSAGE', text: `It doesn't affect ${defName}...` });
      return;
    }

    let dmg = res.damage;
    let shieldBroken = false;

    // Boss Multi-Segment Shield Gate
    if (defender.isBoss && defender.bossShields && defender.bossShields > 0) {
      const threshold = getShieldThresholdHp(defender);
      if (defender.hp - dmg <= threshold) {
        dmg = Math.max(1, defender.hp - threshold);
        defender.bossShields -= 1;
        shieldBroken = true;
      }
    }

    // Sturdy / Focus Band survival
    if (defender.hp - dmg <= 0) {
      const ignoresDefAbilities = hasAbility(attacker, 'mold_breaker');
      if (!ignoresDefAbilities && hasAbility(defender, 'sturdy') && defender.hp === defender.maxHp) {
        dmg = defender.hp - 1;
        events.push({ type: 'MESSAGE', text: `${defName} endured the hit with Sturdy!` });
      } else {
        const focusStacks = getHeldItemCount(defender, 'focus_band');
        if (focusStacks > 0 && rng.chance(Math.min(0.6, focusStacks * 0.15))) {
          dmg = defender.hp - 1;
          events.push({
            type: 'ITEM_TRIGGER',
            side: defenderSide,
            pokemonUid: defender.uid,
            itemName: 'Focus Band',
            text: `${defName} hung on using its Focus Band!`,
          });
        }
      }
    }

    defender.hp = Math.max(0, defender.hp - dmg);
    totalDamageDealt += dmg;
    hitsLanded += 1;

    events.push({
      type: 'DAMAGE',
      targetSide: defenderSide,
      targetUid: defender.uid,
      amount: dmg,
      newHp: defender.hp,
      maxHp: defender.maxHp,
      isCrit: res.isCrit,
      effectiveness: res.effectiveness,
      shieldBroken,
      remainingShields: defender.bossShields,
    });

    if (res.isCrit) {
      events.push({ type: 'MESSAGE', text: `A critical hit!` });
    }
    if (shieldBroken) {
      events.push({
        type: 'MESSAGE',
        text:
          defender.bossShields === 0
            ? `${defName}'s final Boss Shield shattered! It can now be caught!`
            : `${defName}'s Boss Shield broke! (${defender.bossShields} remaining)`,
      });
      // Multi-Phase Boss Mechanic (HYP-167): mid/late-game bosses (Wave 30+) enter Phase 2 Enrage at half shields!
      if (
        state.wave >= 30 &&
        defender.isBoss &&
        defender.bossMaxShields &&
        defender.bossMaxShields >= 2 &&
        defender.bossShields === Math.floor(defender.bossMaxShields / 2) &&
        defender.statStages.atk < 1 &&
        defender.statStages.spa < 1
      ) {
        const aRes = applyStatStageDelta(defender, 'atk', 1);
        const sRes = applyStatStageDelta(defender, 'spa', 1);
        if (aRes.appliedDelta > 0) {
          events.push({ type: 'STAT_STAGE', targetSide: defenderSide, targetUid: defender.uid, stat: 'atk', delta: aRes.appliedDelta, newStage: aRes.newStage });
        }
        if (sRes.appliedDelta > 0) {
          events.push({ type: 'STAT_STAGE', targetSide: defenderSide, targetUid: defender.uid, stat: 'spa', delta: sRes.appliedDelta, newStage: sRes.newStage });
        }
        events.push({
          type: 'MESSAGE',
          text: `${defName} entered PHASE 2 ENRAGE! Its offensive power surged!`,
        });
      }
    }

    checkHeldBerries(defender, defenderSide, events);

    // Track Low-HP Survival Awakening milestone for player Pokémon (HYP-214)
    if (defenderSide === 'player' && defender.hp > 0 && defender.hp / Math.max(1, defender.maxHp) <= 0.25) {
      defender.runMilestones = {
        kos: defender.runMilestones?.kos ?? 0,
        bossKos: defender.runMilestones?.bossKos ?? 0,
        superEffectiveKos: defender.runMilestones?.superEffectiveKos ?? 0,
        lowHpSurvivals: (defender.runMilestones?.lowHpSurvivals ?? 0) + 1,
      };
      const aw = evaluateRunAwakening(defender);
      if (aw) {
        events.push({ type: 'AWAKENED', pokemonUid: defender.uid, name: defName, passiveName: aw.name, description: aw.description });
        events.push({ type: 'MESSAGE', text: `⚡ ${defName} AWAKENED ${aw.name}! (${aw.description})` });
      }
    }
  }

  // Move Customisation Upgrades (HYP-208): Echo Strike (+1 hit), Vital Siphon (20% drain), Arc Cleave (shield/splash)
  if (totalDamageDealt > 0 && moveSlot.upgrade) {
    if (moveSlot.upgrade.kind === 'multi_strike' && defender.hp > 0) {
      const bonusDmg = Math.max(1, Math.round(totalDamageDealt * 0.35));
      defender.hp = Math.max(0, defender.hp - bonusDmg);
      totalDamageDealt += bonusDmg;
      hitsLanded += 1;
      events.push({
        type: 'DAMAGE',
        targetSide: defenderSide,
        targetUid: defender.uid,
        amount: bonusDmg,
        newHp: defender.hp,
        maxHp: defender.maxHp,
        isCrit: false,
        effectiveness: lastEffectiveness,
      });
      events.push({ type: 'MESSAGE', text: `${atkName}'s Echo Strike landed a bonus hit for ${bonusDmg}!` });
    } else if (moveSlot.upgrade.kind === 'siphon_heal' && attacker.hp > 0) {
      const siphonHeal = Math.max(1, Math.floor(totalDamageDealt * 0.2));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + siphonHeal);
      events.push({
        type: 'HEAL',
        targetSide: attackerSide,
        targetUid: attacker.uid,
        amount: siphonHeal,
        newHp: attacker.hp,
        maxHp: attacker.maxHp,
        reason: 'Vital Siphon',
      });
    } else if (moveSlot.upgrade.kind === 'spread_arc' && attackerSide === 'player') {
      if (defender.isBoss && defender.bossShields && defender.bossShields > 0) {
        defender.bossShields = Math.max(0, defender.bossShields - 1);
        events.push({ type: 'MESSAGE', text: `${atkName}'s Arc Cleave pierced an extra Boss Shield!` });
      } else {
        const nextFoe = state.encounter.enemies.find((e, idx) => idx !== state.encounter.activeEnemyIndex && e.hp > 0);
        if (nextFoe) {
          const splash = Math.max(1, Math.floor(totalDamageDealt * 0.35));
          nextFoe.hp = Math.max(1, nextFoe.hp - splash);
          events.push({ type: 'MESSAGE', text: `${atkName}'s Arc Cleave splashed ${splash} DMG to ${getDisplayName(nextFoe)}!` });
        }
      }
    }
  }

  // Ancient Forgotten Ability trade-off: Primordial Echo recoil on super-effective hits (HYP-212)
  if (
    totalDamageDealt > 0 &&
    lastEffectiveness >= 2 &&
    attacker.hp > 0 &&
    attacker.ancientAbilityId === 'primordial_echo'
  ) {
    const recoil = Math.max(1, Math.floor(totalDamageDealt * 0.08));
    attacker.hp = Math.max(1, attacker.hp - recoil);
    events.push({ type: 'MESSAGE', text: `${atkName} took ${recoil} recoil from Primordial Echo!` });
  }

  if (hitsLanded > 1) {
    events.push({ type: 'MESSAGE', text: `Hit ${hitsLanded} times!` });
  }
  if (lastEffectiveness !== 1) {
    events.push({ type: 'EFFECTIVENESS', multiplier: lastEffectiveness });
    if (lastEffectiveness >= 2) {
      events.push({ type: 'MESSAGE', text: `It's super effective!` });
    } else if (lastEffectiveness < 1) {
      events.push({ type: 'MESSAGE', text: `It's not very effective...` });
    }
  }

  // Drain / Shell Bell healing
  if (totalDamageDealt > 0 && attacker.hp > 0) {
    if (move.drainRatio) {
      const heal = Math.max(1, Math.floor(totalDamageDealt * move.drainRatio));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      events.push({
        type: 'HEAL',
        targetSide: attackerSide,
        targetUid: attacker.uid,
        amount: heal,
        newHp: attacker.hp,
        maxHp: attacker.maxHp,
        reason: move.name,
      });
    }
    const shellBellStacks = getHeldItemCount(attacker, 'shell_bell');
    const vampiricStacks = getHeldItemCount(attacker, 'vampiric_fang');
    const siphonStacks = getHeldItemCount(attacker, 'enchant_siphon_fang');
    if (shellBellStacks > 0 || vampiricStacks > 0 || siphonStacks > 0) {
      const ratio = shellBellStacks * 0.125 + vampiricStacks * 0.18 + siphonStacks * 0.15;
      const heal = Math.max(1, Math.floor(totalDamageDealt * ratio));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      events.push({
        type: 'HEAL',
        targetSide: attackerSide,
        targetUid: attacker.uid,
        amount: heal,
        newHp: attacker.hp,
        maxHp: attacker.maxHp,
        reason: siphonStacks > 0 ? 'Blood Siphon' : vampiricStacks > 0 ? 'Vampiric Fang' : 'Shell Bell',
      });
    }

    // Grip Claw & Midas Touch: player steals bonus gold on hit
    if (attackerSide === 'player') {
      const gripStacks = getHeldItemCount(attacker, 'grip_claw');
      const midasStacks = getHeldItemCount(attacker, 'enchant_midas_touch');
      const goldProcChance = Math.min(0.75, gripStacks * 0.1 + midasStacks * 0.12);
      if (goldProcChance > 0 && rng.chance(goldProcChance)) {
        const stolen = 40 + state.wave * 10;
        state.gold += stolen;
        events.push({
          type: 'ITEM_TRIGGER',
          side: 'player',
          pokemonUid: attacker.uid,
          itemName: midasStacks > 0 ? 'Midas Touch' : 'Grip Claw',
          text: `${atkName}'s ${midasStacks > 0 ? 'Midas Touch' : 'Grip Claw'} burst ${stolen}G!`,
        });
      }
    }

    // Thorns Mantle Enchantment: reflects physical damage back at attacker
    if (move.category === 'physical' && defender.hp > 0) {
      const thornsStacks = getHeldItemCount(defender, 'enchant_thorns');
      if (thornsStacks > 0) {
        const reflect = Math.max(1, Math.floor(totalDamageDealt * 0.15 * thornsStacks));
        attacker.hp = Math.max(0, attacker.hp - reflect);
        events.push({
          type: 'DAMAGE',
          targetSide: attackerSide,
          targetUid: attacker.uid,
          amount: reflect,
          newHp: attacker.hp,
          maxHp: attacker.maxHp,
          isCrit: false,
          effectiveness: 1,
        });
        events.push({ type: 'MESSAGE', text: `${defName}'s Thorns Mantle reflected ${reflect} damage!` });
      }
    }

    // Elemental On-Hit Enchantment Procs (Solar Ember, Frostbite Rune, Storm Coil, Venom Sigil)
    if (defender.hp > 0) {
      const solarProc = getHeldItemCount(attacker, 'enchant_solar_ember');
      if (solarProc > 0 && rng.chance(Math.min(0.6, solarProc * 0.12)) && canApplyPrimaryStatus(defender, 'BRN')) {
        defender.status = 'BRN';
        events.push({ type: 'STATUS_APPLIED', targetSide: defenderSide, targetUid: defender.uid, status: 'BRN' });
        events.push({ type: 'MESSAGE', text: `${atkName}'s Solar Ember ignited ${defName}!` });
      }
      const frostProc = getHeldItemCount(attacker, 'enchant_frostbite');
      if (frostProc > 0 && rng.chance(Math.min(0.5, frostProc * 0.1))) {
        if (canApplyPrimaryStatus(defender, 'FRZ') && rng.chance(0.45)) {
          defender.status = 'FRZ';
          events.push({ type: 'STATUS_APPLIED', targetSide: defenderSide, targetUid: defender.uid, status: 'FRZ' });
          events.push({ type: 'MESSAGE', text: `${atkName}'s Frostbite Rune froze ${defName}!` });
        } else {
          const { appliedDelta, newStage } = applyStatStageDelta(defender, 'spe', -1);
          if (appliedDelta !== 0) {
            events.push({ type: 'STAT_STAGE', targetSide: defenderSide, targetUid: defender.uid, stat: 'spe', delta: appliedDelta, newStage });
          }
        }
      }
      const stormProc = getHeldItemCount(attacker, 'enchant_storm_coil');
      if (stormProc > 0 && rng.chance(Math.min(0.6, stormProc * 0.12)) && canApplyPrimaryStatus(defender, 'PAR')) {
        defender.status = 'PAR';
        events.push({ type: 'STATUS_APPLIED', targetSide: defenderSide, targetUid: defender.uid, status: 'PAR' });
        events.push({ type: 'MESSAGE', text: `${atkName}'s Storm Coil paralyzed ${defName}!` });
      }
      const venomProc = getHeldItemCount(attacker, 'enchant_venom_core');
      if (venomProc > 0 && rng.chance(Math.min(0.65, venomProc * 0.15)) && canApplyPrimaryStatus(defender, 'PSN')) {
        defender.status = 'PSN';
        events.push({ type: 'STATUS_APPLIED', targetSide: defenderSide, targetUid: defender.uid, status: 'PSN' });
        events.push({ type: 'MESSAGE', text: `${atkName}'s Venom Sigil poisoned ${defName}!` });
      }
    }
  }

  // Recoil damage
  if (move.recoilRatio && totalDamageDealt > 0 && attacker.hp > 0 && !hasAbility(attacker, 'rock_head') && !hasAbility(attacker, 'magic_guard')) {
    const recoil = Math.max(1, Math.floor(totalDamageDealt * move.recoilRatio));
    attacker.hp = Math.max(0, attacker.hp - recoil);
    events.push({
      type: 'DAMAGE',
      targetSide: attackerSide,
      targetUid: attacker.uid,
      amount: recoil,
      newHp: attacker.hp,
      maxHp: attacker.maxHp,
      isCrit: false,
      effectiveness: 1,
    });
    events.push({ type: 'MESSAGE', text: `${atkName} was damaged by recoil!` });
  }

  // Contact abilities on defender
  if (move.category === 'physical' && attacker.hp > 0 && defender.hp > 0) {
    if (hasAbility(defender, 'static') && rng.chance(0.3) && canApplyPrimaryStatus(attacker, 'PAR')) {
      attacker.status = 'PAR';
      events.push({ type: 'STATUS_APPLIED', targetSide: attackerSide, targetUid: attacker.uid, status: 'PAR' });
      events.push({ type: 'MESSAGE', text: `${defName}'s Static paralyzed ${atkName}!` });
    } else if (hasAbility(defender, 'flame_body') && rng.chance(0.3) && canApplyPrimaryStatus(attacker, 'BRN')) {
      attacker.status = 'BRN';
      events.push({ type: 'STATUS_APPLIED', targetSide: attackerSide, targetUid: attacker.uid, status: 'BRN' });
      events.push({ type: 'MESSAGE', text: `${defName}'s Flame Body burned ${atkName}!` });
    } else if (hasAbility(defender, 'poison_point') && rng.chance(0.3) && canApplyPrimaryStatus(attacker, 'PSN')) {
      attacker.status = 'PSN';
      events.push({ type: 'STATUS_APPLIED', targetSide: attackerSide, targetUid: attacker.uid, status: 'PSN' });
      events.push({ type: 'MESSAGE', text: `${defName}'s Poison Point poisoned ${atkName}!` });
    }
  }

  // Secondary Move Effects (suppressed by Sheer Force)
  if (move.secondary && !hasAbility(attacker, 'sheer_force') && defender.hp > 0) {
    const chanceMult = hasAbility(attacker, 'serene_grace') ? 2 : 1;
    if (rng.chance(Math.min(1, (move.secondary.chance * chanceMult) / 100))) {
      if (move.secondary.status && canApplyPrimaryStatus(defender, move.secondary.status)) {
        defender.status = move.secondary.status;
        events.push({
          type: 'STATUS_APPLIED',
          targetSide: defenderSide,
          targetUid: defender.uid,
          status: move.secondary.status,
        });
        events.push({ type: 'MESSAGE', text: `${defName} was afflicted with ${move.secondary.status}!` });
      }
      if (move.secondary.volatile === 'flinch') {
        defender.volatiles.flinched = true;
      }
      if (move.secondary.volatile === 'confusion' && defender.volatiles.confusionTurns === 0) {
        defender.volatiles.confusionTurns = rng.int(2, 4);
        events.push({ type: 'STATUS_APPLIED', targetSide: defenderSide, targetUid: defender.uid, status: 'confusion' });
        events.push({ type: 'MESSAGE', text: `${defName} became confused!` });
      }
      if (move.secondary.statChanges) {
        const targetMon = move.secondary.target === 'self' ? attacker : defender;
        const tSide = move.secondary.target === 'self' ? attackerSide : defenderSide;
        if (tSide === defenderSide && hasAbility(defender, 'clear_body')) {
          // blocked
        } else {
          for (const [stat, delta] of Object.entries(move.secondary.statChanges)) {
            if (!delta) continue;
            const { appliedDelta, newStage } = applyStatStageDelta(targetMon, stat as BattleStatKey, delta);
            if (appliedDelta !== 0) {
              events.push({
                type: 'STAT_STAGE',
                targetSide: tSide,
                targetUid: targetMon.uid,
                stat: stat as BattleStatKey,
                delta: appliedDelta,
                newStage,
              });
            }
          }
        }
      }
    }
  }

  checkHeldBerries(attacker, attackerSide, events);
  checkHeldBerries(defender, defenderSide, events);
}

function awardExpOnEnemyFaint(
  state: RunState,
  defeatedEnemy: PokemonInstance,
  events: BattleEvent[]
): void {
  const enemySp = getSpecies(defeatedEnemy.speciesId);
  const baseExpYield = Math.max(
    25,
    Math.floor((enemySp.baseExp * defeatedEnemy.level) / 4.2) * (state.encounter.type === 'trainer' ? 1.35 : defeatedEnemy.isBoss ? 1.5 : 1)
  );

  // Total Exp. Share stacks across party + Team Relic EXP Share Core (HYP-160 & HYP-202)
  const synergy = getTeamSynergySummary(state);
  const expShareStacks = state.party.reduce((sum, p) => sum + getHeldItemCount(p, 'exp_share'), 0);
  // Generous baseline bench EXP (55%) so raising a full 6-mon team stays smooth and rewarding
  const inactiveShareRatio = Math.min(1.0, 0.55 + expShareStacks * 0.18);
  const participantBonus = (state.participantsThisBattle?.length ?? 1) >= 2 ? 1.15 : 1.0;

  state.party.forEach((mon, idx) => {
    if (mon.hp <= 0) return;
    if (mon.level >= state.levelCap) return; // Enforce PokéRogue level cap

    const isActive = idx === state.activePartyIndex;
    const luckyStacks = getHeldItemCount(mon, 'lucky_egg');
    const luckyMult = 1 + luckyStacks * 0.4;
    const gain = Math.max(
      1,
      Math.floor(
        baseExpYield *
          (isActive ? 1.0 : inactiveShareRatio) *
          luckyMult *
          synergy.expMultiplier *
          (state.metaBonuses?.expMult ?? 1) *
          participantBonus
      )
    );

    mon.exp += gain;
    events.push({
      type: 'EXP_GAIN',
      pokemonUid: mon.uid,
      name: getDisplayName(mon),
      amount: gain,
      newExp: mon.exp,
      nextLevelExp: mon.nextLevelExp,
    });

    while (mon.level < state.levelCap && mon.exp >= expForLevel(mon.level + 1)) {
      mon.level += 1;
      recalculatePokemonStats(mon);
      events.push({
        type: 'LEVEL_UP',
        pokemonUid: mon.uid,
        name: getDisplayName(mon),
        newLevel: mon.level,
        maxHp: mon.maxHp,
        hp: mon.hp,
      });
      events.push({
        type: 'MESSAGE',
        text: `${getDisplayName(mon)} grew to Lv. ${mon.level}!`,
      });

      // Learn new moves
      const newMoveIds = getNewMovesAtLevel(mon, mon.level);
      for (const moveId of newMoveIds) {
        if (mon.moves.length < 4) {
          const def = getMove(moveId);
          mon.moves.push({ moveId: def.id, pp: def.pp, maxPp: def.pp });
          events.push({
            type: 'MESSAGE',
            text: `${getDisplayName(mon)} learned ${def.name}!`,
          });
        } else {
          // Queue for Move Learn Modal
          if (!state.pendingMoveLearns.some((p) => p.pokemonUid === mon.uid && p.moveId === moveId)) {
            state.pendingMoveLearns.push({ pokemonUid: mon.uid, moveId });
          }
        }
      }

      // Check evolution threshold (with Branching Custom Evolutions — HYP-203)
      const sp = getSpecies(mon.speciesId);
      if (sp.evolution?.level && mon.level >= sp.evolution.level) {
        if (!state.pendingEvolutions.some((e) => e.pokemonUid === mon.uid)) {
          const branches = getBranchingEvolutions(mon, state.biomeId, state.bag);
          state.pendingEvolutions.push({
            pokemonUid: mon.uid,
            fromSpeciesId: mon.speciesId,
            toSpeciesId: branches[0]?.targetSpeciesId ?? sp.evolution.targetId,
            branches: branches.length > 1 ? branches : undefined,
          });
        }
      }
    }
  });
}

function applyEndOfTurnEffects(
  player: PokemonInstance,
  enemy: PokemonInstance,
  rng: SeededRng,
  events: BattleEvent[]
): void {
  const pair: Array<{ mon: PokemonInstance; other: PokemonInstance; side: 'player' | 'enemy' }> = [
    { mon: player, other: enemy, side: 'player' },
    { mon: enemy, other: player, side: 'enemy' },
  ];

  for (const { mon, other, side } of pair) {
    if (mon.hp <= 0) continue;
    const name = getDisplayName(mon);

    // Clear single-turn flags
    mon.volatiles.protected = false;
    mon.volatiles.flinched = false;

    // Leftovers & Titan Heart healing
    const leftoversStacks = getHeldItemCount(mon, 'leftovers');
    const titanStacks = getHeldItemCount(mon, 'enchant_titan_heart');
    if ((leftoversStacks > 0 || titanStacks > 0) && mon.hp < mon.maxHp) {
      const heal = Math.max(1, Math.floor(mon.maxHp * (leftoversStacks / 16 + titanStacks * 0.06)));
      mon.hp = Math.min(mon.maxHp, mon.hp + heal);
      events.push({
        type: 'HEAL',
        targetSide: side,
        targetUid: mon.uid,
        amount: heal,
        newHp: mon.hp,
        maxHp: mon.maxHp,
        reason: titanStacks > 0 ? 'Titan Heart' : 'Leftovers',
      });
    }

    // Chaos Sigil: random +1 stat boost every turn
    const chaosEndStacks = getHeldItemCount(mon, 'enchant_chaos_sigil');
    if (chaosEndStacks > 0) {
      const randomStat = rng.pick(['atk', 'def', 'spa', 'spd', 'spe'] as BattleStatKey[]);
      const { appliedDelta, newStage } = applyStatStageDelta(mon, randomStat, 1);
      if (appliedDelta !== 0) {
        events.push({ type: 'STAT_STAGE', targetSide: side, targetUid: mon.uid, stat: randomStat, delta: appliedDelta, newStage });
      }
    }

    // Speed Boost
    if (hasAbility(mon, 'speed_boost')) {
      const { appliedDelta, newStage } = applyStatStageDelta(mon, 'spe', 1);
      if (appliedDelta !== 0) {
        events.push({ type: 'STAT_STAGE', targetSide: side, targetUid: mon.uid, stat: 'spe', delta: appliedDelta, newStage });
      }
    }

    // Shed Skin
    if (hasAbility(mon, 'shed_skin') && mon.status !== null && rng.chance(0.33)) {
      mon.status = null;
      mon.sleepTurns = 0;
      events.push({ type: 'STATUS_CLEARED', targetSide: side, targetUid: mon.uid, reason: 'Shed Skin' });
      events.push({ type: 'MESSAGE', text: `${name}'s Shed Skin cured its status!` });
    }

    // Indirect status damage (blocked by Magic Guard)
    if (!hasAbility(mon, 'magic_guard')) {
      if (mon.status === 'BRN') {
        const dmg = Math.max(1, Math.floor(mon.maxHp / 16));
        mon.hp = Math.max(0, mon.hp - dmg);
        events.push({ type: 'DAMAGE', targetSide: side, targetUid: mon.uid, amount: dmg, newHp: mon.hp, maxHp: mon.maxHp, isCrit: false, effectiveness: 1 });
        events.push({ type: 'MESSAGE', text: `${name} was hurt by its burn!` });
      } else if (mon.status === 'PSN') {
        const dmg = Math.max(1, Math.floor(mon.maxHp / 8));
        mon.hp = Math.max(0, mon.hp - dmg);
        events.push({ type: 'DAMAGE', targetSide: side, targetUid: mon.uid, amount: dmg, newHp: mon.hp, maxHp: mon.maxHp, isCrit: false, effectiveness: 1 });
        events.push({ type: 'MESSAGE', text: `${name} was hurt by poison!` });
      } else if (mon.status === 'TOX') {
        mon.volatiles.toxicCounter = Math.min(15, (mon.volatiles.toxicCounter || 1) + 1);
        const dmg = Math.max(1, Math.floor((mon.maxHp * mon.volatiles.toxicCounter) / 16));
        mon.hp = Math.max(0, mon.hp - dmg);
        events.push({ type: 'DAMAGE', targetSide: side, targetUid: mon.uid, amount: dmg, newHp: mon.hp, maxHp: mon.maxHp, isCrit: false, effectiveness: 1 });
        events.push({ type: 'MESSAGE', text: `${name} was badly hurt by poison!` });
      }

      if (mon.hp > 0 && mon.volatiles.leechSeed && other.hp > 0) {
        const drain = Math.max(1, Math.floor(mon.maxHp / 8));
        mon.hp = Math.max(0, mon.hp - drain);
        other.hp = Math.min(other.maxHp, other.hp + drain);
        events.push({ type: 'DAMAGE', targetSide: side, targetUid: mon.uid, amount: drain, newHp: mon.hp, maxHp: mon.maxHp, isCrit: false, effectiveness: 1 });
        events.push({ type: 'HEAL', targetSide: side === 'player' ? 'enemy' : 'player', targetUid: other.uid, amount: drain, newHp: other.hp, maxHp: other.maxHp, reason: 'Leech Seed' });
        events.push({ type: 'MESSAGE', text: `${name}'s health was sapped by Leech Seed!` });
      }
    }

    checkHeldBerries(mon, side, events);
    tickBattleTransformation(mon, events);
  }
}

/** Resolve one full turn of battle (mutates a cloned RunState passed in, returns BattleEvent[]) */
/**
 * Deterministic Battle Damage Preview helper (HYP-193): estimates min-max non-crit damage for UI display.
 */
export function estimateMoveDamageRange(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDef,
  biomeId: RunState['biomeId']
): { min: number; max: number; effectiveness: number } | null {
  if (move.category === 'status' || move.power <= 0) return null;
  const rng = new SeededRng(12345);
  const sample = calculateDamage(attacker, defender, move, rng, 1.0);
  if (sample.effectiveness === 0 || sample.absorbed) {
    return { min: 0, max: 0, effectiveness: 0 };
  }
  const biomeMult = getBiomeTypeModifier(biomeId, move.type);
  const base = Math.max(1, Math.round((sample.isCrit ? sample.damage / 1.5 : sample.damage) * biomeMult));
  return {
    min: Math.max(1, Math.floor(base * 0.88)),
    max: Math.max(1, Math.ceil(base * 1.08)),
    effectiveness: sample.effectiveness,
  };
}

export function resolveBattleTurn(state: RunState, action: BattleAction): TurnResolutionResult {
  const rng = new SeededRng(state.rngState);
  const events: BattleEvent[] = [{ type: 'TURN_START', turn: state.wave }];

  const encounter = state.encounter;
  encounter.turnCount = (encounter.turnCount ?? 0) + 1;
  let player = state.party[state.activePartyIndex];
  let enemy = encounter.enemies[encounter.activeEnemyIndex];

  // === RUN ACTION ===
  if (action.type === 'RUN') {
    if (encounter.type === 'trainer') {
      events.push({ type: 'MESSAGE', text: `No! There's no running from a Trainer battle!` });
      state.rngState = rng.state;
      return { events, battleEnded: null, requiresForcedSwitch: false };
    }
    const playerSpe = getEffectiveSpeed(player);
    const enemySpe = getEffectiveSpeed(enemy);
    const escapeChance = playerSpe >= enemySpe ? 0.95 : Math.max(0.45, playerSpe / Math.max(1, enemySpe));
    if (rng.chance(escapeChance)) {
      events.push({ type: 'MESSAGE', text: `Got away safely!` });
      events.push({ type: 'FLED' });
      state.rngState = rng.state;
      return { events, battleEnded: 'fled', requiresForcedSwitch: false };
    } else {
      events.push({ type: 'MESSAGE', text: `Couldn't escape!` });
      // Enemy gets a free attack
      const enemyMoveIdx = chooseEnemyMoveIndex(enemy, player, rng);
      executeSingleAttack(enemy, player, enemy.moves[enemyMoveIdx], 'enemy', rng, events, state);
      return finalizeTurn(state, rng, events);
    }
  }

  // === BALL THROW ACTION ===
  if (action.type === 'BALL') {
    const ball = getItem(action.ballId);
    const count = state.bag[ball.id] ?? 0;
    if (count <= 0) {
      events.push({ type: 'MESSAGE', text: `You don't have any ${ball.name}s left!` });
      state.rngState = rng.state;
      return { events, battleEnded: null, requiresForcedSwitch: false };
    }
    if (!encounter.canCatch || encounter.type === 'trainer') {
      events.push({ type: 'MESSAGE', text: `You can't catch another Trainer's Pokémon!` });
      state.rngState = rng.state;
      return { events, battleEnded: null, requiresForcedSwitch: false };
    }
    if (enemy.isBoss && enemy.bossShields && enemy.bossShields > 0) {
      events.push({
        type: 'MESSAGE',
        text: `Break all ${enemy.bossShields} Boss Shield(s) before throwing a Pokéball!`,
      });
      state.rngState = rng.state;
      return { events, battleEnded: null, requiresForcedSwitch: false };
    }

    state.bag[ball.id] = count - 1;
    events.push({ type: 'BALL_THROW', ballId: ball.id, ballName: ball.name });
    events.push({ type: 'MESSAGE', text: `You threw a ${ball.name}!` });

    const sp = getSpecies(enemy.speciesId);
    const enemyTypes = getEffectiveTypes(enemy);
    let ballMult = ball.ballMultiplier ?? 1.0;
    if (ball.id === 'quick_ball') {
      ballMult = (encounter.turnCount ?? 1) <= 1 ? 4.0 : 1.0;
    } else if (ball.id === 'dusk_ball') {
      ballMult = DARK_BIOMES.has(state.biomeId) ? 3.2 : 1.2;
    } else if (ball.id === 'net_ball') {
      ballMult = enemyTypes.includes('water') || enemyTypes.includes('bug') ? 3.5 : 1.2;
    } else if (ball.id === 'timer_ball') {
      ballMult = Math.min(4.0, 1.0 + (encounter.turnCount ?? 1) * 0.4);
    }

    const statusBonus =
      enemy.status === 'SLP' || enemy.status === 'FRZ'
        ? 2.0
        : enemy.status !== null
          ? 1.5
          : 1.0;

    // Official-inspired catch probability (+ Capture Beacon relic boost)
    const synergy = getTeamSynergySummary(state);
    const captureBeaconStacks = getRelicCount(state, 'capture_beacon');
    const hpFactor = (3 * enemy.maxHp - 2 * enemy.hp) / (3 * enemy.maxHp);
    const catchScore = Math.min(
      255,
      Math.max(
        1,
        hpFactor *
          sp.catchRate *
          ballMult *
          statusBonus *
          synergy.catchRateMultiplier *
          (state.metaBonuses?.catchMult ?? 1)
      )
    );
    const caught = ballMult >= 255 || rng.chance(Math.min(0.98, Math.pow(catchScore / 255, 0.72)));

    const shakes = caught ? 3 : rng.int(1, 2);
    for (let s = 1; s <= shakes; s++) {
      events.push({ type: 'BALL_SHAKE', shakeNumber: s });
    }

    if (caught) {
      const ballCandyBonus = ball.id === 'luxury_ball' ? 2 : ball.id === 'premier_ball' ? 1 : 0;
      const candies = (enemy.shiny ? 5 : enemy.isBoss ? 3 : 2) + ballCandyBonus + captureBeaconStacks;
      events.push({
        type: 'CAUGHT',
        speciesId: enemy.speciesId,
        name: getDisplayName(enemy),
        shiny: enemy.shiny,
        shinyTier: enemy.shinyTier,
        customFormId: enemy.customFormId,
        candiesAwarded: candies,
      });
      events.push({
        type: 'MESSAGE',
        text: `Gotcha! ${getDisplayName(enemy)} was caught! (+${candies} ${getSpecies(getBaseStarterId(enemy.speciesId)).name} Candies)`,
      });

      // Add to party if room (< 6); otherwise queue for player replacement choice (HYP-148)
      const caughtMon: PokemonInstance = {
        ...structuredClone(enemy),
        isBoss: false,
        bossShields: undefined,
        bossMaxShields: undefined,
        volatiles: createDefaultVolatiles(),
      };
      if (state.party.length < 6) {
        state.party.push(caughtMon);
        events.push({ type: 'MESSAGE', text: `${getDisplayName(enemy)} joined your party!` });
      } else {
        state.pendingCatch = caughtMon;
        events.push({
          type: 'MESSAGE',
          text: `Party is full (6/6)! Choose a member to replace with ${getDisplayName(enemy)}.`,
        });
      }

      awardExpOnEnemyFaint(state, enemy, events);
      const goldEarned = Math.floor((80 + state.wave * 22) * synergy.goldMultiplier);
      state.gold += goldEarned;
      state.pokemonCaught += 1;
      applyPostBattleRelics(state);
      events.push({ type: 'VICTORY', goldEarned });
      state.rngState = rng.state;
      return {
        events,
        battleEnded: 'caught',
        requiresForcedSwitch: false,
        caughtSpeciesId: enemy.speciesId,
        caughtShiny: enemy.shiny,
        candiesAwarded: candies,
        goldEarned,
      };
    } else {
      events.push({ type: 'BALL_BROKE_FREE', name: getDisplayName(enemy) });
      events.push({ type: 'MESSAGE', text: `Oh no! ${getDisplayName(enemy)} broke free!` });
      const enemyMoveIdx = chooseEnemyMoveIndex(enemy, player, rng);
      executeSingleAttack(enemy, player, enemy.moves[enemyMoveIdx], 'enemy', rng, events, state);
      return finalizeTurn(state, rng, events);
    }
  }

  // === SWITCH ACTION ===
  if (action.type === 'SWITCH') {
    const targetIdx = action.partyIndex;
    if (targetIdx === state.activePartyIndex || !state.party[targetIdx] || state.party[targetIdx].hp <= 0) {
      state.rngState = rng.state;
      return { events, battleEnded: null, requiresForcedSwitch: false };
    }

    const wasForced = player.hp <= 0;
    if (!wasForced) {
      triggerSwitchOutAbilities(player);
    }

    state.activePartyIndex = targetIdx;
    player = state.party[targetIdx];
    state.switchCountThisBattle = (state.switchCountThisBattle ?? 0) + 1;
    if (!state.participantsThisBattle) state.participantsThisBattle = [];
    if (!state.participantsThisBattle.includes(player.uid)) {
      state.participantsThisBattle.push(player.uid);
    }
    events.push({ type: 'SWITCH_IN', side: 'player', pokemonUid: player.uid, name: getDisplayName(player) });
    events.push({ type: 'MESSAGE', text: `Go! ${getDisplayName(player)}!` });
    triggerEntryAbilities(player, enemy, 'player', events);

    // Voluntary tactical switch incentives (HYP-160 & HYP-202 Baton Amulet)
    if (!wasForced) {
      const batonStacks = getRelicCount(state, 'baton_amulet');
      if (batonStacks > 0) {
        const delta = Math.min(2, batonStacks);
        const speRes = applyStatStageDelta(player, 'spe', delta);
        const offKey = player.stats.atk >= player.stats.spa ? 'atk' : 'spa';
        const offRes = applyStatStageDelta(player, offKey, delta);
        if (speRes.appliedDelta > 0) {
          events.push({ type: 'STAT_STAGE', targetSide: 'player', targetUid: player.uid, stat: 'spe', delta: speRes.appliedDelta, newStage: speRes.newStage });
        }
        if (offRes.appliedDelta > 0) {
          events.push({ type: 'STAT_STAGE', targetSide: 'player', targetUid: player.uid, stat: offKey, delta: offRes.appliedDelta, newStage: offRes.newStage });
        }
        events.push({
          type: 'ITEM_TRIGGER',
          side: 'player',
          pokemonUid: player.uid,
          itemName: 'Baton Amulet',
          text: `Baton Amulet energized ${getDisplayName(player)} on switch-in!`,
        });
      }
    }

    // If voluntary mid-turn switch, enemy gets to attack
    if (!wasForced && enemy.hp > 0) {
      const enemyMoveIdx = chooseEnemyMoveIndex(enemy, player, rng, state.wave);
      executeSingleAttack(enemy, player, enemy.moves[enemyMoveIdx], 'enemy', rng, events, state);
      return finalizeTurn(state, rng, events);
    }

    state.rngState = rng.state;
    return { events, battleEnded: null, requiresForcedSwitch: false };
  }

  // === MOVE ACTION ===
  if (!state.participantsThisBattle) state.participantsThisBattle = [];
  if (!state.participantsThisBattle.includes(player.uid)) {
    state.participantsThisBattle.push(player.uid);
  }
  const playerMoveSlot = player.moves[action.moveIndex] ?? player.moves[0];
  const playerMoveDef = getMove(playerMoveSlot.moveId);
  const enemyMoveIdx = chooseEnemyMoveIndex(enemy, player, rng, state.wave);
  const enemyMoveSlot = enemy.moves[enemyMoveIdx] ?? enemy.moves[0];
  const enemyMoveDef = getMove(enemyMoveSlot.moveId);

  // Determine turn order (Priority -> Quick Claw -> Effective Speed -> Coin Flip)
  const pPriority = playerMoveDef.priority ?? 0;
  const ePriority = enemyMoveDef.priority ?? 0;
  let playerFirst = true;

  if (pPriority !== ePriority) {
    playerFirst = pPriority > ePriority;
  } else {
    const pQuick = getHeldItemCount(player, 'quick_claw') > 0 && rng.chance(Math.min(0.45, getHeldItemCount(player, 'quick_claw') * 0.15));
    const eQuick = getHeldItemCount(enemy, 'quick_claw') > 0 && rng.chance(Math.min(0.45, getHeldItemCount(enemy, 'quick_claw') * 0.15));
    if (pQuick && !eQuick) {
      playerFirst = true;
      events.push({ type: 'ITEM_TRIGGER', side: 'player', pokemonUid: player.uid, itemName: 'Quick Claw', text: `${getDisplayName(player)}'s Quick Claw let it move first!` });
    } else if (eQuick && !pQuick) {
      playerFirst = false;
    } else {
      const pSpe = getEffectiveSpeed(player);
      const eSpe = getEffectiveSpeed(enemy);
      playerFirst = pSpe === eSpe ? rng.chance(0.5) : pSpe > eSpe;
    }
  }

  if (playerFirst) {
    executeSingleAttack(player, enemy, playerMoveSlot, 'player', rng, events, state);
    if (enemy.hp > 0 && player.hp > 0) {
      executeSingleAttack(enemy, player, enemyMoveSlot, 'enemy', rng, events, state);
    }
  } else {
    executeSingleAttack(enemy, player, enemyMoveSlot, 'enemy', rng, events, state);
    if (player.hp > 0 && enemy.hp > 0) {
      executeSingleAttack(player, enemy, playerMoveSlot, 'player', rng, events, state);
    }
  }

  return finalizeTurn(state, rng, events);
}

function finalizeTurn(
  state: RunState,
  rng: SeededRng,
  events: BattleEvent[]
): TurnResolutionResult {
  const encounter = state.encounter;
  const player = state.party[state.activePartyIndex];
  const enemy = encounter.enemies[encounter.activeEnemyIndex];

  // Apply end-of-turn status/Leftovers/Leech Seed/Speed Boost if both alive
  if (player.hp > 0 && enemy.hp > 0) {
    applyEndOfTurnEffects(player, enemy, rng, events);
  }

  // Handle Enemy Faint
  if (enemy.hp <= 0) {
    revertTransformationOnFaint(enemy);
    events.push({ type: 'FAINT', side: 'enemy', pokemonUid: enemy.uid, name: getDisplayName(enemy) });
    events.push({ type: 'MESSAGE', text: `${getDisplayName(enemy)} fainted!` });

    // Moxie / Beast Boost / Soul Harvest Enchant on player KO
    if (player.hp > 0) {
      const soulStacks = getHeldItemCount(player, 'enchant_soul_harvest');
      if (soulStacks > 0) {
        const heal = Math.max(1, Math.floor(player.maxHp * 0.15 * soulStacks));
        player.hp = Math.min(player.maxHp, player.hp + heal);
        const bestOff = player.stats.atk >= player.stats.spa ? 'atk' : 'spa';
        const { appliedDelta, newStage } = applyStatStageDelta(player, bestOff, 1);
        events.push({ type: 'HEAL', targetSide: 'player', targetUid: player.uid, amount: heal, newHp: player.hp, maxHp: player.maxHp, reason: 'Soul Harvest' });
        if (appliedDelta !== 0) {
          events.push({ type: 'STAT_STAGE', targetSide: 'player', targetUid: player.uid, stat: bestOff, delta: appliedDelta, newStage });
        }
        events.push({ type: 'MESSAGE', text: `${getDisplayName(player)}'s Soul Harvest restored HP and surged power!` });
      }
      if (hasAbility(player, 'moxie')) {
        const { appliedDelta, newStage } = applyStatStageDelta(player, 'atk', 1);
        if (appliedDelta !== 0) {
          events.push({ type: 'STAT_STAGE', targetSide: 'player', targetUid: player.uid, stat: 'atk', delta: appliedDelta, newStage });
          events.push({ type: 'MESSAGE', text: `${getDisplayName(player)}'s Moxie boosted its Attack!` });
        }
      }
      if (hasAbility(player, 'beast_boost')) {
        const bestStat = player.stats.atk >= player.stats.spa ? 'atk' : 'spa';
        const { appliedDelta, newStage } = applyStatStageDelta(player, bestStat, 1);
        if (appliedDelta !== 0) {
          events.push({ type: 'STAT_STAGE', targetSide: 'player', targetUid: player.uid, stat: bestStat, delta: appliedDelta, newStage });
          events.push({ type: 'MESSAGE', text: `${getDisplayName(player)}'s Beast Boost raised its ${bestStat.toUpperCase()}!` });
        }
      }
    }

    awardExpOnEnemyFaint(state, enemy, events);

    // Individual Run Milestones, Awakening (HYP-214), Bond Surge (HYP-213) & Inherited Traits (HYP-218)
    let unlockedInheritedTraitId: string | undefined;
    if (player.hp > 0) {
      player.runMilestones = {
        kos: (player.runMilestones?.kos ?? 0) + 1,
        bossKos: (player.runMilestones?.bossKos ?? 0) + (enemy.isBoss ? 1 : 0),
        superEffectiveKos: player.runMilestones?.superEffectiveKos ?? 0,
        lowHpSurvivals: player.runMilestones?.lowHpSurvivals ?? 0,
      };
      const aw = evaluateRunAwakening(player);
      if (aw) {
        events.push({
          type: 'AWAKENED',
          pokemonUid: player.uid,
          name: getDisplayName(player),
          passiveName: aw.name,
          description: aw.description,
        });
        events.push({ type: 'MESSAGE', text: `⚡ ${getDisplayName(player)} AWAKENED ${aw.name}! (${aw.description})` });
      }
      // Individual within-run Bond progress (distinct from Co-op Partner Bond & Species Mastery)
      const prevBond = player.bondPoints ?? 0;
      const nextBond = Math.min(100, prevBond + (enemy.isBoss ? 25 : 15));
      player.bondPoints = nextBond;
      if (nextBond >= 100 && !player.bondTransformUnlocked) {
        player.bondTransformUnlocked = true;
        events.push({ type: 'BOND_UNLOCKED', pokemonUid: player.uid, name: getDisplayName(player) });
        events.push({
          type: 'MESSAGE',
          text: `💠 ${getDisplayName(player)} reached MAX Run Bond! Bond Surge transformation unlocked!`,
        });
      }
      // Defeating an exceptional enemy (Alpha / Ancient / Perfect / Arceus) grants in-run essence + unlocks permanent Inherited Trait
      const traitUnlock = getInheritedTraitIdForEnemy(enemy);
      if (traitUnlock) {
        unlockedInheritedTraitId = traitUnlock;
        const bestStat = player.stats.atk >= player.stats.spa ? 'atk' : 'spa';
        inheritDefeatedTrait(player, bestStat);
        events.push({
          type: 'MESSAGE',
          text: `✨ ${getDisplayName(player)} absorbed exceptional essence (+5% ${bestStat.toUpperCase()}) & unlocked Inherited Trait: ${traitUnlock.replace(/_/g, ' ').toUpperCase()}!`,
        });
      }
    }

    // Check if Trainer has another Pokémon
    const nextEnemyIdx = encounter.enemies.findIndex((e) => e.hp > 0);
    if (nextEnemyIdx !== -1) {
      encounter.activeEnemyIndex = nextEnemyIdx;
      const nextEnemy = encounter.enemies[nextEnemyIdx];
      events.push({ type: 'SWITCH_IN', side: 'enemy', pokemonUid: nextEnemy.uid, name: getDisplayName(nextEnemy) });
      events.push({
        type: 'MESSAGE',
        text: `${encounter.trainerTitle ?? 'Trainer'} ${encounter.trainerName ?? ''} sent out ${getDisplayName(nextEnemy)}!`,
      });
      if (player.hp > 0) {
        triggerEntryAbilities(nextEnemy, player, 'enemy', events);
      }
    } else {
      // Wave Cleared!
      const baseGold = encounter.type === 'trainer' ? 240 : encounter.type === 'boss' ? 210 : 95;
      const greedStacks = state.party.reduce((sum, p) => sum + getHeldItemCount(p, 'crown_of_greed'), 0);
      const midasStacks = state.party.reduce((sum, p) => sum + getHeldItemCount(p, 'enchant_midas_touch'), 0);
      const enemyForm = getCustomForm(enemy.customFormId);
      const formGoldMult = enemyForm?.goldMultiplier ?? 1;
      const alphaGoldMult = enemy.exceptionalTrait === 'alpha' ? 1.5 : 1;
      const inheritedGoldMult =
        player.inheritedTraitId && INHERITED_TRAITS[player.inheritedTraitId]
          ? INHERITED_TRAITS[player.inheritedTraitId].goldMult
          : 1;
      const synergy = getTeamSynergySummary(state);
      const goldEarned = Math.floor(
        (baseGold + state.wave * 24) *
          (1 + greedStacks * 0.4 + midasStacks * 0.35) *
          formGoldMult *
          alphaGoldMult *
          inheritedGoldMult *
          synergy.goldMultiplier *
          (state.metaBonuses?.goldMult ?? 1)
      );
      state.gold += goldEarned;
      applyPostBattleRelics(state);
      events.push({ type: 'VICTORY', goldEarned });
      state.rngState = rng.state;
      return { events, battleEnded: 'victory', requiresForcedSwitch: false, goldEarned, unlockedInheritedTraitId };
    }
  }

  // Handle Player Faint
  if (player.hp <= 0) {
    revertTransformationOnFaint(player);
    events.push({ type: 'FAINT', side: 'player', pokemonUid: player.uid, name: getDisplayName(player) });
    events.push({ type: 'MESSAGE', text: `${getDisplayName(player)} fainted!` });

    const anyAlive = state.party.some((p) => p.hp > 0);
    if (!anyAlive) {
      events.push({ type: 'DEFEAT' });
      events.push({ type: 'MESSAGE', text: `All of your Pokémon fainted! Your run has ended.` });
      state.rngState = rng.state;
      return { events, battleEnded: 'defeat', requiresForcedSwitch: false };
    }

    state.rngState = rng.state;
    return { events, battleEnded: null, requiresForcedSwitch: true };
  }

  state.rngState = rng.state;
  return { events, battleEnded: null, requiresForcedSwitch: false };
}
