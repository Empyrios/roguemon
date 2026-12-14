import { BattleAction, BattleEvent, PokemonInstance } from '../types/pokemon';
import { SeededRng } from './prng';
import { calculateDamage, chooseEnemyMoveIndex } from './battleEngine';
import { getMove } from '../data/moves';
import { getDisplayName } from './pokemonFactory';
import { getEffectiveSpeed } from './stats';

export type MultiplayerMode = 'coop' | 'versus';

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
