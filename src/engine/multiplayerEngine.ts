import { BattleAction, BattleEvent, BiomeDef, BiomeId, EncounterType, PokemonInstance } from '../types/pokemon';
import { SeededRng } from './prng';
import { calculateDamage, chooseEnemyMoveIndex } from './battleEngine';
import { getMove } from '../data/moves';
import { getItem } from '../data/items';
import { getSpecies } from '../data/species';
import { getDisplayName, recalculatePokemonStats } from './pokemonFactory';
import { expForLevel, getEffectiveSpeed, getHeldItemCount, getLevelCapForWave, removeHeldItem } from './stats';
import { generateEncounter } from './runEngine';

export type MultiplayerMode = 'coop' | 'versus';

export type CoopTurnAction =
  | { type: 'MOVE'; moveIndex: number; targetEnemyIndex: number }
  | { type: 'SWITCH'; partyIndex: number }
  | { type: 'BALL'; ballId: string; targetEnemyIndex: number }
  | { type: 'RESCUE' }
  | { type: 'PASS' };

export type CoopBattleFormat = '2v2_wild' | '2v1_raid_boss' | '2v2_twin_boss' | '2v2_trainer';

export interface CoopBattleState {
  battleId: string;
  wave: number;
  biomeId: BiomeId;
  encounterType: EncounterType;
  format: CoopBattleFormat;
  label: string;
  canCatch: boolean;
  turn: number;
  seed: number;
  hostName: string;
  guestName: string;
  hostParty: PokemonInstance[];
  hostActiveIndex: number;
  guestParty: PokemonInstance[];
  guestActiveIndex: number;
  enemies: PokemonInstance[]; // 1 enemy for 2v1 raid boss, 2+ enemies for 2v2 wild/twin-boss/trainer
  activeEnemyIndices: number[]; // indices into `enemies` currently on the field (length 1 or 2)
  log: string[];
  outcome: 'victory' | 'defeat' | null;
  goldEarned?: number;
  caughtByHost?: PokemonInstance[];
  caughtByGuest?: PokemonInstance[];
  // v1.5.0 Co-op Expansion: Combo Strikes, Bonds & Coordinated Objectives
  comboCount?: number;
  objectiveLabel?: string;
  objectiveCompleted?: boolean;
  partnerBondLevel?: number;
}

export interface MultiplayerPlayerState {
  playerId: string;
  name: string;
  role: 'host' | 'guest';
  ready: boolean;
  connected: boolean;
  wave: number;
  gold: number;
  rngState: number;
  party: PokemonInstance[];
  activeIndex: number;
  pvpWins: number;
  pvpLosses: number;
  catchUpTokens: number; // anti-snowball catch-up rewards for Versus mode
  selectedAction?: BattleAction;
  routeVoteNodeId?: string;
}

export interface MultiplayerRoomState {
  version: number; // snapshot version for authoritative sync & reconnect
  roomCode: string;
  mode: MultiplayerMode;
  coopSubMode: 'classic' | 'endless';
  sharedSeed: number;
  status: 'lobby' | 'active' | 'pvp_checkpoint' | 'finished';
  winnerPlayerId?: string;
  players: {
    host: MultiplayerPlayerState;
    guest: MultiplayerPlayerState | null;
  };
  coopEnemies: PokemonInstance[];
  partnerBondXp?: number;
  partnerBondLevel?: number;
  updatedAt: number;
}

const MP_SAVE_KEY = 'roguemon_multiplayer_room_v1';

export function generateInviteCode(seed = Date.now()): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rng = new SeededRng(seed >>> 0);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[rng.int(0, chars.length - 1)];
  }
  return code;
}

export function createMultiplayerRoom(
  hostName: string,
  mode: MultiplayerMode,
  coopSubMode: 'classic' | 'endless' = 'classic',
  seed = Math.floor(Math.random() * 0xffffffff)
): MultiplayerRoomState {
  const roomCode = generateInviteCode(seed);
  return {
    version: 1,
    roomCode,
    mode,
    coopSubMode,
    sharedSeed: seed >>> 0,
    status: 'lobby',
    players: {
      host: {
        playerId: `host_${roomCode}`,
        name: hostName.trim() || 'Player 1',
        role: 'host',
        ready: false,
        connected: true,
        wave: 1,
        gold: 250,
        rngState: (seed ^ 0x11111111) >>> 0,
        party: [],
        activeIndex: 0,
        pvpWins: 0,
        pvpLosses: 0,
        catchUpTokens: 0,
      },
      guest: null,
    },
    coopEnemies: [],
    updatedAt: Date.now(),
  };
}

export function joinMultiplayerRoom(
  room: MultiplayerRoomState,
  guestName: string
): MultiplayerRoomState {
  const next = structuredClone(room);
  next.version += 1;
  next.players.guest = {
    playerId: `guest_${room.roomCode}`,
    name: guestName.trim() || 'Player 2',
    role: 'guest',
    ready: false,
    connected: true,
    wave: 1,
    gold: 250,
    rngState: (room.sharedSeed ^ 0x22222222) >>> 0, // Independent deterministic RNG stream!
    party: [],
    activeIndex: 0,
    pvpWins: 0,
    pvpLosses: 0,
    catchUpTokens: 0,
  };
  next.updatedAt = Date.now();
  return next;
}

/** Cooperative Route Vote: if both players vote, ties break deterministically via sharedSeed */
export function resolveCoopRouteVote(
  room: MultiplayerRoomState,
  hostNodeId: string,
  guestNodeId: string
): string {
  if (hostNodeId === guestNodeId) return hostNodeId;
  const rng = new SeededRng((room.sharedSeed ^ room.version) >>> 0);
  return rng.chance(0.5) ? hostNodeId : guestNodeId;
}

/** Cooperative Pokémon Trade between Host and Guest (authoritative swap) */
export function executePlayerTrade(
  room: MultiplayerRoomState,
  hostPartyIdx: number,
  guestPartyIdx: number
): { ok: boolean; room: MultiplayerRoomState; message: string } {
  const guest = room.players.guest;
  if (!guest) return { ok: false, room, message: 'No partner connected.' };
  const hMon = room.players.host.party[hostPartyIdx];
  const gMon = guest.party[guestPartyIdx];
  if (!hMon || !gMon) return { ok: false, room, message: 'Invalid party slot for trade.' };

  const next = structuredClone(room);
  const nextHostMon = next.players.host.party[hostPartyIdx];
  const nextGuestMon = next.players.guest!.party[guestPartyIdx];
  next.players.host.party[hostPartyIdx] = nextGuestMon;
  next.players.guest!.party[guestPartyIdx] = nextHostMon;
  next.version += 1;
  next.updatedAt = Date.now();
  return {
    ok: true,
    room: next,
    message: `Traded ${getDisplayName(hMon)} ⇄ ${getDisplayName(gMon)}!`,
  };
}

/**
 * Generate a true 2P Co-op encounter:
 * - Wild rounds: ALWAYS 2v2 double battles (2 wild Pokémon on the field)
 * - Boss rounds: Deterministic mix of 2v1 Raid Boss (stronger: 1.85x HP, +18% stats, +1 shield)
 *   and 2v2 Twin Bosses (2 bosses side-by-side at 1.25x HP each)
 * - Trainer rounds: 2v2 double battle against the trainer's team (2 active at once)
 */
export function createCoopEncounter(params: {
  wave: number;
  biome: BiomeDef;
  encounterType: EncounterType;
  seed: number;
  hostName: string;
  guestName: string;
  hostParty: PokemonInstance[];
  guestParty: PokemonInstance[];
  hostActiveIndex: number;
  guestActiveIndex: number;
}): CoopBattleState {
  const rng = new SeededRng((params.seed ^ (params.wave * 2654435761)) >>> 0);
  let enemies: PokemonInstance[] = [];
  let format: CoopBattleFormat = '2v2_wild';
  let label = '2v2 Wild Double Battle';
  let canCatch = true;

  if (params.encounterType === 'boss') {
    const isSingleRaidBoss = rng.chance(0.5);
    if (isSingleRaidBoss) {
      const enc = generateEncounter(params.wave, params.biome, rng, true, 0, 'boss');
      const boss = enc.enemies[0];
      // Boost single raid boss to be competitive against 2 players!
      boss.statMultipliers = {
        ...(boss.statMultipliers ?? {}),
        atk: (boss.statMultipliers?.atk ?? 1) * 1.18,
        def: (boss.statMultipliers?.def ?? 1) * 1.15,
        spa: (boss.statMultipliers?.spa ?? 1) * 1.18,
        spd: (boss.statMultipliers?.spd ?? 1) * 1.15,
      };
      recalculatePokemonStats(boss);
      boss.maxHp = Math.round(boss.maxHp * 1.85);
      boss.hp = boss.maxHp;
      boss.bossMaxShields = (boss.bossMaxShields ?? 2) + 1;
      boss.bossShields = boss.bossMaxShields;
      enemies = [boss];
      format = '2v1_raid_boss';
      label = `RAID BOSS (2v1) · ${getDisplayName(boss)}`;
      canCatch = true;
    } else {
      const enc1 = generateEncounter(params.wave, params.biome, rng, true, 0, 'boss');
      const enc2 = generateEncounter(params.wave, params.biome, rng, true, 0, 'boss');
      const b1 = enc1.enemies[0];
      const b2 = enc2.enemies[0];
      for (const b of [b1, b2]) {
        b.maxHp = Math.round(b.maxHp * 1.25);
        b.hp = b.maxHp;
      }
      enemies = [b1, b2];
      format = '2v2_twin_boss';
      label = 'TWIN BOSSES (2v2)';
      canCatch = true;
    }
  } else if (params.encounterType === 'trainer') {
    const enc = generateEncounter(params.wave, params.biome, rng, false, 0, 'trainer');
    enemies = enc.enemies;
    if (enemies.length < 2) {
      const extra = generateEncounter(params.wave, params.biome, rng, false);
      enemies.push(extra.enemies[0]);
    }
    format = '2v2_trainer';
    label = `2v2 Trainer · ${enc.trainerTitle ?? 'Trainer'} ${enc.trainerName ?? ''}`.trim();
    canCatch = false;
  } else {
    // Standard wild wave: ALWAYS 2v2 double battle!
    const w1 = generateEncounter(params.wave, params.biome, rng, false).enemies[0];
    const w2 = generateEncounter(params.wave, params.biome, rng, false).enemies[0];
    enemies = [w1, w2];
    format = '2v2_wild';
    label = '2v2 Wild Double Battle';
    canCatch = true;
  }

  const activeEnemyIndices = enemies.length >= 2 ? [0, 1] : [0];
  const hostStartIdx =
    params.hostParty[params.hostActiveIndex]?.hp > 0
      ? params.hostActiveIndex
      : Math.max(0, params.hostParty.findIndex((p) => p.hp > 0));
  const guestStartIdx =
    params.guestParty[params.guestActiveIndex]?.hp > 0
      ? params.guestActiveIndex
      : Math.max(0, params.guestParty.findIndex((p) => p.hp > 0));

  return {
    battleId: `coop_${params.wave}_${Date.now().toString(36)}`,
    wave: params.wave,
    biomeId: params.biome.id,
    encounterType: params.encounterType,
    format,
    label,
    canCatch,
    turn: 1,
    seed: rng.state,
    hostName: params.hostName,
    guestName: params.guestName,
    hostParty: structuredClone(params.hostParty),
    hostActiveIndex: hostStartIdx,
    guestParty: structuredClone(params.guestParty),
    guestActiveIndex: guestStartIdx,
    enemies,
    activeEnemyIndices,
    log: [`${label} started! Both trainers sent out their leads!`],
    outcome: null,
    comboCount: 0,
    objectiveLabel:
      format === '2v1_raid_boss' || format === '2v2_twin_boss'
        ? 'Co-op Objective: Land a Dual Combo Strike on the Boss (+250G Bonus!)'
        : 'Co-op Objective: Coordinate a Combo Strike on the same target (+250G Bonus!)',
    objectiveCompleted: false,
    partnerBondLevel: 1,
  };
}

/**
 * Share Gold between Host and Guest in Co-op (HYP-184).
 */
export function shareGoldWithPartner(
  room: MultiplayerRoomState,
  fromRole: 'host' | 'guest',
  amount: number
): { ok: boolean; room: MultiplayerRoomState; message: string } {
  const cleanAmt = Math.floor(amount);
  if (!room.players.guest || cleanAmt <= 0) return { ok: false, room, message: 'Invalid transfer.' };
  const sender = fromRole === 'host' ? room.players.host : room.players.guest;
  if (sender.gold < cleanAmt) return { ok: false, room, message: 'Not enough Gold to share!' };

  const next = structuredClone(room);
  const nextSender = fromRole === 'host' ? next.players.host : next.players.guest!;
  const nextReceiver = fromRole === 'host' ? next.players.guest! : next.players.host;
  nextSender.gold -= cleanAmt;
  nextReceiver.gold += cleanAmt;
  next.partnerBondXp = (next.partnerBondXp ?? 0) + 15;
  next.partnerBondLevel = Math.min(5, 1 + Math.floor(next.partnerBondXp / 100));
  next.version += 1;
  next.updatedAt = Date.now();
  return { ok: true, room: next, message: `Shared ${cleanAmt}G with ${nextReceiver.name}!` };
}

/**
 * Emergency Co-op Pokémon Lending (HYP-230): lend a healthy reserve Pokémon to a partner.
 */
export function lendEmergencyPokemon(
  room: MultiplayerRoomState,
  lenderRole: 'host' | 'guest',
  lenderPartyIdx: number
): { ok: boolean; room: MultiplayerRoomState; message: string } {
  if (!room.players.guest) return { ok: false, room, message: 'No partner connected.' };
  const lender = lenderRole === 'host' ? room.players.host : room.players.guest;
  const receiver = lenderRole === 'host' ? room.players.guest : room.players.host;
  if (lender.party.filter((p) => p.hp > 0).length <= 1) {
    return { ok: false, room, message: 'Must keep at least 1 conscious Pokémon!' };
  }
  if (receiver.party.length >= 6) {
    return { ok: false, room, message: `${receiver.name}'s party is already full (6/6)!` };
  }
  const mon = lender.party[lenderPartyIdx];
  if (!mon || mon.hp <= 0) return { ok: false, room, message: 'Select a healthy Pokémon to lend.' };

  const next = structuredClone(room);
  const nextLender = lenderRole === 'host' ? next.players.host : next.players.guest!;
  const nextReceiver = lenderRole === 'host' ? next.players.guest! : next.players.host;
  const [lent] = nextLender.party.splice(lenderPartyIdx, 1);
  nextReceiver.party.push(lent);
  if (nextLender.activeIndex >= nextLender.party.length) nextLender.activeIndex = 0;
  next.partnerBondXp = (next.partnerBondXp ?? 0) + 30;
  next.partnerBondLevel = Math.min(5, 1 + Math.floor(next.partnerBondXp / 100));
  next.version += 1;
  next.updatedAt = Date.now();
  return { ok: true, room: next, message: `Lent ${getDisplayName(lent)} to ${nextReceiver.name}!` };
}

/**
 * Authoritative 2v2 / 2v1 Co-op Battle Turn Resolver:
 * Processes switches, Pokéball throws, speed-ordered moves with target selection,
 * boss shield gating, replacements, EXP/Gold sharing, and victory/defeat.
 */
export function resolveCoopBattleTurn(
  battle: CoopBattleState,
  hostAction: CoopTurnAction,
  guestAction: CoopTurnAction
): CoopBattleState {
  const next = structuredClone(battle);
  const rng = new SeededRng((next.seed ^ (next.turn * 7919)) >>> 0);
  const log: string[] = [];

  // 1. Handle switches first
  const applySwitch = (role: 'host' | 'guest', action: CoopTurnAction) => {
    if (action.type !== 'SWITCH') return;
    const party = role === 'host' ? next.hostParty : next.guestParty;
    const target = party[action.partyIndex];
    if (target && target.hp > 0) {
      if (role === 'host') next.hostActiveIndex = action.partyIndex;
      else next.guestActiveIndex = action.partyIndex;
      log.push(`${role === 'host' ? next.hostName : next.guestName} sent out ${getDisplayName(target)}!`);
    }
  };
  applySwitch('host', hostAction);
  applySwitch('guest', guestAction);

  // 1b. Handle Co-op Partner Rescue (HYP-180): revive downed partner's lead at 40% HP!
  const applyRescue = (role: 'host' | 'guest', action: CoopTurnAction) => {
    if (action.type !== 'RESCUE') return;
    const partnerParty = role === 'host' ? next.guestParty : next.hostParty;
    const rescuerName = role === 'host' ? next.hostName : next.guestName;
    const partnerName = role === 'host' ? next.guestName : next.hostName;
    if (partnerParty.some((p) => p.hp > 0)) {
      log.push(`${rescuerName} checked on ${partnerName}, who still has conscious Pokémon!`);
      return;
    }
    const target = partnerParty[0];
    if (target) {
      target.hp = Math.max(1, Math.floor(target.maxHp * 0.4));
      target.status = null;
      if (role === 'host') next.guestActiveIndex = 0;
      else next.hostActiveIndex = 0;
      log.push(`💖 ${rescuerName} rescued ${partnerName}! ${getDisplayName(target)} rejoined at 40% HP!`);
    }
  };
  applyRescue('host', hostAction);
  applyRescue('guest', guestAction);

  // 2. Handle Pokéball throws
  const applyBall = (role: 'host' | 'guest', action: CoopTurnAction) => {
    if (action.type !== 'BALL') return;
    const targetIdx = next.activeEnemyIndices.includes(action.targetEnemyIndex)
      ? action.targetEnemyIndex
      : next.activeEnemyIndices.find((idx) => next.enemies[idx]?.hp > 0);
    if (targetIdx === undefined) return;
    const enemy = next.enemies[targetIdx];
    if (!enemy || enemy.hp <= 0) return;

    const throwerName = role === 'host' ? next.hostName : next.guestName;
    if (!next.canCatch) {
      log.push(`${throwerName} can't catch a Trainer's Pokémon!`);
      return;
    }
    if (enemy.isBoss && (enemy.bossShields ?? 0) > 0) {
      log.push(`Break ${getDisplayName(enemy)}'s ${enemy.bossShields} Boss Shield(s) before throwing a Pokéball!`);
      return;
    }

    const ball = getItem(action.ballId);
    const sp = getSpecies(enemy.speciesId);
    const hpFactor = (3 * enemy.maxHp - 2 * enemy.hp) / (3 * enemy.maxHp);
    const catchScore = Math.min(255, Math.max(1, hpFactor * sp.catchRate * (ball.ballMultiplier ?? 1)));
    const caught = (ball.ballMultiplier ?? 1) >= 255 || rng.chance(Math.min(0.98, Math.pow(catchScore / 255, 0.72)));

    if (caught) {
      enemy.hp = 0;
      const caughtCopy: PokemonInstance = {
        ...structuredClone(enemy),
        hp: Math.max(1, Math.floor(enemy.maxHp * 0.5)),
        isBoss: false,
        bossShields: undefined,
        bossMaxShields: undefined,
      };
      if (role === 'host') {
        next.caughtByHost = [...(next.caughtByHost ?? []), caughtCopy];
      } else {
        next.caughtByGuest = [...(next.caughtByGuest ?? []), caughtCopy];
      }
      log.push(`${throwerName} threw a ${ball.name} and caught ${getDisplayName(enemy)}!`);
    } else {
      log.push(`${throwerName} threw a ${ball.name}, but ${getDisplayName(enemy)} broke free!`);
    }
  };
  applyBall('host', hostAction);
  applyBall('guest', guestAction);

  // 3. Build speed-ordered move queue (Host + Guest + up to 2 active enemies)
  type Actor = {
    side: 'host' | 'guest' | 'enemy';
    mon: PokemonInstance;
    moveIdx: number;
    targetEnemyIndex?: number;
    ownerLabel: string;
  };
  const actors: Actor[] = [];

  const hostMon = next.hostParty[next.hostActiveIndex];
  const guestMon = next.guestParty[next.guestActiveIndex];

  if (hostAction.type === 'MOVE' && hostMon && hostMon.hp > 0) {
    actors.push({
      side: 'host',
      mon: hostMon,
      moveIdx: hostAction.moveIndex,
      targetEnemyIndex: hostAction.targetEnemyIndex,
      ownerLabel: next.hostName,
    });
  }
  if (guestAction.type === 'MOVE' && guestMon && guestMon.hp > 0) {
    actors.push({
      side: 'guest',
      mon: guestMon,
      moveIdx: guestAction.moveIndex,
      targetEnemyIndex: guestAction.targetEnemyIndex,
      ownerLabel: next.guestName,
    });
  }

  for (const eIdx of next.activeEnemyIndices) {
    const foe = next.enemies[eIdx];
    if (!foe || foe.hp <= 0) continue;
    const livingAllies = [hostMon, guestMon].filter((m): m is PokemonInstance => Boolean(m && m.hp > 0));
    if (livingAllies.length === 0) break;
    const sampleTarget = rng.pick(livingAllies);
    actors.push({
      side: 'enemy',
      mon: foe,
      moveIdx: chooseEnemyMoveIndex(foe, sampleTarget, rng),
      ownerLabel: 'Foe',
    });
  }

  actors.sort((a, b) => {
    const pA = getMove(a.mon.moves[a.moveIdx]?.moveId ?? a.mon.moves[0]?.moveId ?? 'tackle').priority ?? 0;
    const pB = getMove(b.mon.moves[b.moveIdx]?.moveId ?? b.mon.moves[0]?.moveId ?? 'tackle').priority ?? 0;
    if (pA !== pB) return pB - pA;
    return getEffectiveSpeed(b.mon) - getEffectiveSpeed(a.mon);
  });

  // Detect Co-op Combination Attack (HYP-181 & HYP-224): both players targeting the same enemy with moves!
  const isComboStrike =
    hostAction.type === 'MOVE' &&
    guestAction.type === 'MOVE' &&
    hostAction.targetEnemyIndex === guestAction.targetEnemyIndex &&
    Boolean(hostMon && hostMon.hp > 0 && guestMon && guestMon.hp > 0);
  const comboDamageMult = isComboStrike
    ? 1.18 + Math.max(0, (next.partnerBondLevel ?? 1) - 1) * 0.04
    : 1.0;
  if (isComboStrike) {
    next.comboCount = (next.comboCount ?? 0) + 1;
    next.objectiveCompleted = true;
    log.push(`⚡ CO-OP COMBO STRIKE! ${next.hostName} & ${next.guestName} synchronized their assault (+${Math.round((comboDamageMult - 1) * 100)}% DMG)!`);
  }
  for (const act of actors) {
    if (act.mon.hp <= 0) continue;
    const moveSlot = act.mon.moves[act.moveIdx] ?? act.mon.moves[0];
    if (!moveSlot) continue;
    const moveDef = getMove(moveSlot.moveId);
    if (moveSlot.pp > 0) moveSlot.pp -= 1;

    let target: PokemonInstance | undefined;
    if (act.side === 'enemy') {
      const livingAllies = [next.hostParty[next.hostActiveIndex], next.guestParty[next.guestActiveIndex]].filter(
        (m): m is PokemonInstance => Boolean(m && m.hp > 0)
      );
      if (livingAllies.length === 0) break;
      target = rng.pick(livingAllies);
    } else {
      const preferred =
        act.targetEnemyIndex !== undefined ? next.enemies[act.targetEnemyIndex] : undefined;
      if (preferred && preferred.hp > 0 && next.activeEnemyIndices.includes(act.targetEnemyIndex!)) {
        target = preferred;
      } else {
        const fallbackIdx = next.activeEnemyIndices.find((idx) => next.enemies[idx]?.hp > 0);
        target = fallbackIdx !== undefined ? next.enemies[fallbackIdx] : undefined;
      }
    }
    if (!target) break;

    if (moveDef.category === 'status') {
      if (moveDef.healRatio) {
        const heal = Math.max(1, Math.floor(act.mon.maxHp * moveDef.healRatio));
        act.mon.hp = Math.min(act.mon.maxHp, act.mon.hp + heal);
        log.push(`${act.ownerLabel}'s ${getDisplayName(act.mon)} used ${moveDef.name} (+${heal} HP)!`);
        // Co-op Support Build Synergy (HYP-183): healing moves also share 20% restoration with partner's active Pokémon!
        if (act.side === 'host' || act.side === 'guest') {
          const allyMon =
            act.side === 'host'
              ? next.guestParty[next.guestActiveIndex]
              : next.hostParty[next.hostActiveIndex];
          if (allyMon && allyMon.hp > 0 && allyMon.hp < allyMon.maxHp) {
            const allyHeal = Math.max(1, Math.floor(allyMon.maxHp * 0.2));
            allyMon.hp = Math.min(allyMon.maxHp, allyMon.hp + allyHeal);
            log.push(`💚 Support Aura restored +${allyHeal} HP to partner's ${getDisplayName(allyMon)}!`);
          }
        }
      } else {
        log.push(`${act.ownerLabel}'s ${getDisplayName(act.mon)} used ${moveDef.name}!`);
      }
      continue;
    }

    const multiLensStacks = getHeldItemCount(act.mon, 'multi_lens');
    const echoStacks = getHeldItemCount(act.mon, 'enchant_arcane_echo');
    const triggeredEcho = echoStacks > 0 && rng.chance(Math.min(0.75, echoStacks * 0.18));
    const baseHits = moveDef.multiHit ? rng.int(moveDef.multiHit[0], moveDef.multiHit[1]) : 1;
    const totalHits = baseHits + multiLensStacks + (triggeredEcho ? 1 : 0);

    if (multiLensStacks > 0) {
      log.push(`${act.ownerLabel}'s ${getDisplayName(act.mon)}'s Multi-Hit Lens added +${multiLensStacks} hit(s)!`);
    }
    if (triggeredEcho) {
      log.push(`${act.ownerLabel}'s ${getDisplayName(act.mon)}'s Arcane Echo resonated for a bonus strike!`);
    }

    let totalDmg = 0;
    let hitsLanded = 0;
    let lastEff = 1;
    let anyShieldBroken = false;

    for (let hit = 0; hit < totalHits; hit++) {
      if (target.hp <= 0) break;
      const powerScale = hit >= baseHits ? 0.45 : 1.0;
      const res = calculateDamage(act.mon, target, moveDef, rng, powerScale);
      lastEff = res.effectiveness;
      if (res.effectiveness === 0) {
        log.push(`${act.ownerLabel}'s ${getDisplayName(act.mon)} used ${moveDef.name} — no effect on ${getDisplayName(target)}!`);
        hitsLanded = -1;
        break;
      }

      let dmg = Math.max(
        1,
        Math.round(res.damage * (act.side !== 'enemy' ? comboDamageMult : 1.0))
      );
      if (target.isBoss && target.bossShields && target.bossShields > 0 && target.bossMaxShields) {
        const segSize = Math.max(1, Math.floor(target.maxHp / (target.bossMaxShields + 1)));
        const nextGateHp = segSize * target.bossShields;
        if (target.hp - dmg <= nextGateHp) {
          dmg = Math.max(1, target.hp - nextGateHp);
          target.bossShields -= 1;
          anyShieldBroken = true;
        }
      }

      // Focus Band endurance check (works for both allies and item-holding enemies!)
      if (target.hp - dmg <= 0) {
        const focusStacks = getHeldItemCount(target, 'focus_band');
        if (focusStacks > 0 && rng.chance(Math.min(0.6, focusStacks * 0.15))) {
          dmg = target.hp - 1;
          log.push(`${getDisplayName(target)} hung on with its Focus Band!`);
        }
      }

      target.hp = Math.max(0, target.hp - dmg);
      totalDmg += dmg;
      hitsLanded += 1;

      // Held healing berries (Sitrus / Oran) trigger at <= 50% HP for both allies and enemies
      if (target.hp > 0 && target.hp <= Math.floor(target.maxHp * 0.5)) {
        if (removeHeldItem(target, 'sitrus_berry', 1)) {
          const heal = Math.max(1, Math.floor(target.maxHp * 0.25));
          target.hp = Math.min(target.maxHp, target.hp + heal);
          log.push(`${getDisplayName(target)} ate its Sitrus Berry (+${heal} HP)!`);
        } else if (removeHeldItem(target, 'oran_berry', 1)) {
          const heal = Math.min(20, target.maxHp - target.hp);
          target.hp += heal;
          log.push(`${getDisplayName(target)} ate its Oran Berry (+${heal} HP)!`);
        }
      }
    }

    if (hitsLanded > 0) {
      const effTag =
        lastEff >= 2 ? ' (Super effective!)' : lastEff < 1 ? ' (Not very effective)' : '';
      const hitTag = hitsLanded > 1 ? ` [${hitsLanded} hits]` : '';
      const shieldTag = anyShieldBroken ? ' [SHIELD BROKEN!]' : '';
      log.push(
        `${act.ownerLabel}'s ${getDisplayName(act.mon)} used ${moveDef.name} on ${getDisplayName(target)} for ${totalDmg} dmg!${hitTag}${effTag}${shieldTag}`
      );
      if (target.hp <= 0) {
        log.push(`${getDisplayName(target)} fainted!`);
      }
    }
  }

  // 5. Bring in reserve trainer enemies if any active enemy slot fainted
  for (let slotPos = 0; slotPos < next.activeEnemyIndices.length; slotPos++) {
    const eIdx = next.activeEnemyIndices[slotPos];
    if (next.enemies[eIdx] && next.enemies[eIdx].hp <= 0) {
      const reserveIdx = next.enemies.findIndex(
        (e, i) => e.hp > 0 && !next.activeEnemyIndices.includes(i)
      );
      if (reserveIdx !== -1) {
        next.activeEnemyIndices[slotPos] = reserveIdx;
        log.push(`Foe sent out ${getDisplayName(next.enemies[reserveIdx])}!`);
      }
    }
  }

  // Auto-advance fainted allied lead to next living member if available
  if (next.hostParty[next.hostActiveIndex]?.hp <= 0) {
    const nextAlive = next.hostParty.findIndex((p) => p.hp > 0);
    if (nextAlive !== -1) {
      next.hostActiveIndex = nextAlive;
      log.push(`${next.hostName} sent out ${getDisplayName(next.hostParty[nextAlive])}!`);
    }
  }
  if (next.guestParty[next.guestActiveIndex]?.hp <= 0) {
    const nextAlive = next.guestParty.findIndex((p) => p.hp > 0);
    if (nextAlive !== -1) {
      next.guestActiveIndex = nextAlive;
      log.push(`${next.guestName} sent out ${getDisplayName(next.guestParty[nextAlive])}!`);
    }
  }

  // 6. Check victory / defeat
  const allEnemiesDown = next.enemies.every((e) => e.hp <= 0);
  const hostAlive = next.hostParty.some((p) => p.hp > 0);
  const guestAlive = next.guestParty.some((p) => p.hp > 0);

  if (allEnemiesDown) {
    const baseGold =
      next.format === '2v1_raid_boss' || next.format === '2v2_twin_boss'
        ? 260
        : next.format === '2v2_trainer'
          ? 240
          : 120;
    const objectiveBonus = next.objectiveCompleted ? 250 : 0;
    const goldEarned = baseGold + next.wave * 26 + objectiveBonus;
    next.outcome = 'victory';
    next.goldEarned = goldEarned;

    // Award shared EXP to both players' conscious Pokémon (respecting level cap)
    const cap = getLevelCapForWave(next.wave);
    const totalExp = next.enemies.reduce((sum, e) => sum + Math.floor((getSpecies(e.speciesId).baseExp * e.level) / 4.2), 0);
    for (const party of [next.hostParty, next.guestParty]) {
      for (const mon of party) {
        if (mon.hp <= 0 || mon.level >= cap) continue;
        mon.exp += Math.max(12, Math.floor(totalExp * 0.65));
        while (mon.level < cap && mon.exp >= expForLevel(mon.level + 1)) {
          mon.level += 1;
          recalculatePokemonStats(mon);
          log.push(`${getDisplayName(mon)} grew to Lv. ${mon.level}!`);
        }
        mon.nextLevelExp = expForLevel(mon.level + 1);
      }
    }
    log.push(`Victory! Both trainers earned +${goldEarned}G!`);
  } else if (!hostAlive && !guestAlive) {
    next.outcome = 'defeat';
    log.push('Both trainers ran out of conscious Pokémon!');
  }

  next.turn += 1;
  next.seed = rng.state;
  next.log = log.length > 0 ? log : ['Both sides held their ground!'];
  return next;
}

/**
 * Cooperative 2v2 Double Battle Turn Resolver:
 * Both Host and Guest act independently against Co-op scaled enemies (1.65x HP bosses/foes).
 */
export function resolveCoopDoubleTurn(
  room: MultiplayerRoomState,
  hostMoveIdx: number,
  guestMoveIdx: number
): { room: MultiplayerRoomState; events: BattleEvent[]; waveCleared: boolean } {
  const next = structuredClone(room);
  const events: BattleEvent[] = [{ type: 'TURN_START', turn: next.players.host.wave }];
  const rng = new SeededRng((next.sharedSeed ^ (next.version * 7919)) >>> 0);

  const hostMon = next.players.host.party[next.players.host.activeIndex];
  const guestMon = next.players.guest?.party[next.players.guest.activeIndex];
  const aliveEnemies = next.coopEnemies.filter((e) => e.hp > 0);

  const actors: Array<{
    side: 'player' | 'enemy';
    mon: PokemonInstance;
    moveIdx: number;
  }> = [];

  if (hostMon && hostMon.hp > 0) actors.push({ side: 'player', mon: hostMon, moveIdx: hostMoveIdx });
  if (guestMon && guestMon.hp > 0) actors.push({ side: 'player', mon: guestMon, moveIdx: guestMoveIdx });
  for (const foe of aliveEnemies) {
    const target = hostMon && hostMon.hp > 0 ? hostMon : guestMon;
    if (target) {
      actors.push({ side: 'enemy', mon: foe, moveIdx: chooseEnemyMoveIndex(foe, target, rng) });
    }
  }

  // Sort by effective speed descending
  actors.sort((a, b) => getEffectiveSpeed(b.mon) - getEffectiveSpeed(a.mon));

  for (const act of actors) {
    if (act.mon.hp <= 0) continue;
    const moveSlot = act.mon.moves[act.moveIdx] ?? act.mon.moves[0];
    if (!moveSlot) continue;
    const moveDef = getMove(moveSlot.moveId);

    const targets =
      act.side === 'player'
        ? next.coopEnemies.filter((e) => e.hp > 0)
        : [hostMon, guestMon].filter((m): m is PokemonInstance => Boolean(m && m.hp > 0));

    if (targets.length === 0) break;
    const target = rng.pick(targets);

    events.push({
      type: 'MOVE_USED',
      side: act.side,
      attackerUid: act.mon.uid,
      moveId: moveDef.id,
      moveName: moveDef.name,
      moveType: moveDef.type,
    });

    if (moveDef.category !== 'status') {
      const res = calculateDamage(act.mon, target, moveDef, rng);
      target.hp = Math.max(0, target.hp - res.damage);
      events.push({
        type: 'DAMAGE',
        targetSide: act.side === 'player' ? 'enemy' : 'player',
        targetUid: target.uid,
        amount: res.damage,
        newHp: target.hp,
        maxHp: target.maxHp,
        isCrit: res.isCrit,
        effectiveness: res.effectiveness,
      });
    }
  }

  const waveCleared = next.coopEnemies.every((e) => e.hp <= 0);
  if (waveCleared) {
    const rewardGold = 150 + next.players.host.wave * 28;
    next.players.host.gold += rewardGold;
    if (next.players.guest) next.players.guest.gold += rewardGold;
    events.push({ type: 'VICTORY', goldEarned: rewardGold });
  }

  next.version += 1;
  next.updatedAt = Date.now();
  return { room: next, events, waveCleared };
}

/**
 * Versus Roguelite Every-10-Wave PvP Checkpoint Resolver:
 * - Clones BOTH teams so HP damage, PP loss, and status effects are 100% TEMPORARY!
 * - Resolves deterministic PvP simulation using sharedSeed + wave.
 * - Awards balanced reward to winner AND Anti-Snowball Catch-Up Bonus to loser!
 */
export function resolveVersusCheckpointBattle(
  room: MultiplayerRoomState,
  checkpointWave: number
): {
  room: MultiplayerRoomState;
  winnerRole: 'host' | 'guest';
  log: string[];
} {
  const next = structuredClone(room);
  const guest = next.players.guest;
  if (!guest) {
    return { room: next, winnerRole: 'host', log: ['Opponent disconnected — Host wins checkpoint!'] };
  }

  // Deep-clone both parties so PvP damage/PP/status NEVER mutates adventure teams!
  const teamA = next.players.host.party.map((m) => structuredClone(m));
  const teamB = guest.party.map((m) => structuredClone(m));
  const rng = new SeededRng((next.sharedSeed ^ (checkpointWave * 31337)) >>> 0);
  const log: string[] = [`=== VERSUS CHECKPOINT (WAVE ${checkpointWave}) ===`];

  let idxA = 0;
  let idxB = 0;
  let turns = 0;

  while (idxA < teamA.length && idxB < teamB.length && turns < 60) {
    turns += 1;
    const monA = teamA[idxA];
    const monB = teamB[idxB];
    const aFirst = getEffectiveSpeed(monA) >= getEffectiveSpeed(monB);

    const strike = (atk: PokemonInstance, def: PokemonInstance, label: string) => {
      if (atk.hp <= 0 || def.hp <= 0) return;
      const mIdx = chooseEnemyMoveIndex(atk, def, rng);
      const mDef = getMove(atk.moves[mIdx]?.moveId ?? 'tackle');
      if (mDef.category === 'status') return;
      const res = calculateDamage(atk, def, mDef, rng);
      def.hp = Math.max(0, def.hp - res.damage);
      if (def.hp <= 0) {
        log.push(`${label}'s ${getDisplayName(atk)} KO'd ${getDisplayName(def)} with ${mDef.name}!`);
      }
    };

    if (aFirst) {
      strike(monA, monB, next.players.host.name);
      strike(monB, monA, guest.name);
    } else {
      strike(monB, monA, guest.name);
      strike(monA, monB, next.players.host.name);
    }

    if (monA.hp <= 0) idxA += 1;
    if (monB.hp <= 0) idxB += 1;
  }

  const winnerRole: 'host' | 'guest' = idxA < teamA.length ? 'host' : 'guest';
  const winner = winnerRole === 'host' ? next.players.host : guest;
  const loser = winnerRole === 'host' ? guest : next.players.host;

  winner.pvpWins += 1;
  winner.gold += 350;
  loser.pvpLosses += 1;
  // Anti-snowball catch-up bonus so losing a checkpoint doesn't ruin the run!
  loser.gold += 250;
  loser.catchUpTokens += 1;

  log.push(`Winner: ${winner.name} (+350G) · Catch-up Bonus for ${loser.name}: +250G & +1 Free Reroll Token!`);
  next.version += 1;
  next.updatedAt = Date.now();

  return { room: next, winnerRole, log };
}

export function saveMultiplayerRoom(room: MultiplayerRoomState | null): void {
  try {
    if (!room) localStorage.removeItem(MP_SAVE_KEY);
    else localStorage.setItem(MP_SAVE_KEY, JSON.stringify(room));
  } catch {
    // ignore
  }
}

export function loadMultiplayerRoom(): MultiplayerRoomState | null {
  try {
    const raw = localStorage.getItem(MP_SAVE_KEY);
    return raw ? (JSON.parse(raw) as MultiplayerRoomState) : null;
  } catch {
    return null;
  }
}
