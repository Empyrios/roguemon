import React, { useEffect, useRef, useState } from 'react';
import { Trophy, Skull, RotateCcw, Home, Sparkles } from 'lucide-react';
import {
  AdventureMapNode,
  BattleAction,
  BattleEvent,
  MetaSave,
  RunMode,
  RunState,
  SaveBundle,
  TransformationType,
} from './types/pokemon';
import { getMove } from './data/moves';
import { getSpecies } from './data/species';
import { BIOMES } from './data/biomes';
import { evolvePokemon, fullHealPokemon } from './engine/pokemonFactory';
import { resolveBattleTurn, TurnResolutionResult } from './engine/battleEngine';
import {
  advanceToNextWave,
  buyShopItem,
  claimLootReward,
  createNewRun,
  ensureValidActivePartyIndex,
  generateEncounter,
  rerollShopLoot,
  rollPostWaveLoot,
  selectLeadPokemon,
  StarterDraftSelection,
  transferHeldItem,
} from './engine/runEngine';
import { generateAdventureMap } from './engine/mapGenerator';
import { resolveEventChoice, selectRandomEvent } from './engine/eventEngine';
import { fusePartyPokemon, unfusePartyPokemon } from './engine/fusionEngine';
import { prepareRivalEncounter } from './engine/rivalEngine';
import { activateTransformation, clearBattleTransformations } from './engine/transformationEngine';
import {
  CoopBattleState,
  CoopTurnAction,
  createCoopEncounter,
  createMultiplayerRoom,
  joinMultiplayerRoom,
  MultiplayerMode,
  MultiplayerRoomState,
  resolveCoopBattleTurn,
  resolveVersusCheckpointBattle,
  saveMultiplayerRoom,
} from './engine/multiplayerEngine';
import {
  ConnectionStatus,
  PvpResultPayload,
  RoguemonTransport,
  TradeOfferPayload,
  TransportPacket,
} from './services/multiplayerTransport';
import { SeededRng } from './engine/prng';
import { getLevelCapForWave } from './engine/stats';
import {
  loadActiveRun,
  loadMetaSave,
  recordSpeciesCaught,
  recordSpeciesSeen,
  saveActiveRun,
  saveMetaSave,
  tickEggIncubators,
} from './services/storage';
import { audio } from './services/audio';
import { setHapticsEnabled } from './services/haptics';
import { TitleScreen } from './components/TitleScreen';
import { StarterDraft } from './components/StarterDraft';
import { BattleScreen } from './components/BattleScreen';
import { ShopScreen } from './components/ShopScreen';
import { AdventureMapScreen } from './components/AdventureMapScreen';
import { EventScreen } from './components/EventScreen';
import { FusionLabModal } from './components/FusionLabModal';
import { AnimationGalleryModal } from './components/AnimationGalleryModal';
import { MultiplayerLobbyModal } from './components/MultiplayerLobbyModal';
import { MultiplayerHud } from './components/MultiplayerHud';
import { CoopBattleScreen } from './components/CoopBattleScreen';
import { EvolutionModal, MoveLearnModal } from './components/ProgressionModals';
import { EggGachaModal } from './components/EggGachaModal';
import { PokedexModal } from './components/PokedexModal';
import { SaveBackupModal } from './components/SaveBackupModal';
import { GuideModal } from './components/GuideModal';
import { SpriteImage } from './components/SpriteImage';

type Screen = 'title' | 'draft' | 'run';

export const App: React.FC = () => {
  const [meta, setMeta] = useState<MetaSave>(() => loadMetaSave());
  const [activeRun, setActiveRun] = useState<RunState | null>(() => loadActiveRun());
  const [screen, setScreen] = useState<Screen>('title');

  // Modals
  const [showGacha, setShowGacha] = useState(false);
  const [showPokedex, setShowPokedex] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showFusionLab, setShowFusionLab] = useState(false);
  const [showAnimations, setShowAnimations] = useState(false);
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [draftInitialMode, setDraftInitialMode] = useState<RunMode>('adventure');
  const [pendingMpSeed, setPendingMpSeed] = useState<{ seed: number; roomCode: string } | null>(null);

  // Persistent 2P Multiplayer session state (survives Lobby -> Draft -> Run!)
  const [mpRoom, setMpRoom] = useState<MultiplayerRoomState | null>(null);
  const [mpRole, setMpRole] = useState<'host' | 'guest'>('host');
  const [mpConnStatus, setMpConnStatus] = useState<ConnectionStatus>('disconnected');
  const [mpStatusNote, setMpStatusNote] = useState<string | null>(null);
  const [mpPendingGuest, setMpPendingGuest] = useState<string | null>(null);
  const [mpPartnerLastSeen, setMpPartnerLastSeen] = useState<number>(0);
  const [mpPendingTrade, setMpPendingTrade] = useState<TradeOfferPayload | null>(null);
  const [mpPvpResult, setMpPvpResult] = useState<PvpResultPayload | null>(null);
  const [mpPartnerVoteNodeId, setMpPartnerVoteNodeId] = useState<string | null>(null);
  const [mpToast, setMpToast] = useState<string | null>(null);
  const [coopBattle, setCoopBattle] = useState<CoopBattleState | null>(null);
  const [coopMySubmitted, setCoopMySubmitted] = useState(false);
  const [coopPartnerSubmitted, setCoopPartnerSubmitted] = useState(false);
  const coopBattleRef = useRef<CoopBattleState | null>(null);
  const coopHostActionRef = useRef<CoopTurnAction | null>(null);
  const coopGuestActionRef = useRef<CoopTurnAction | null>(null);
  const mpTransportRef = useRef<RoguemonTransport | null>(null);
  const mpRoomRef = useRef<MultiplayerRoomState | null>(null);
  const mpRoleRef = useRef<'host' | 'guest'>('host');
  const activeRunRef = useRef<RunState | null>(activeRun);

  useEffect(() => {
    coopBattleRef.current = coopBattle;
  }, [coopBattle]);

  useEffect(() => {
    mpRoomRef.current = mpRoom;
  }, [mpRoom]);
  useEffect(() => {
    mpRoleRef.current = mpRole;
  }, [mpRole]);
  useEffect(() => {
    activeRunRef.current = activeRun;
  }, [activeRun]);

  useEffect(() => {
    return () => {
      mpTransportRef.current?.close();
    };
  }, []);

  const flashMpToast = (msg: string) => {
    setMpToast(msg);
    setTimeout(() => {
      setMpToast((cur) => (cur === msg ? null : cur));
    }, 3400);
  };

  // Broadcast local run state to partner ONLY when actively playing this multiplayer room's run
  useEffect(() => {
    const tr = mpTransportRef.current;
    const room = mpRoomRef.current;
    if (!tr || !room || screen !== 'run' || !activeRun) return;
    if (activeRun.multiplayerRoomId && activeRun.multiplayerRoomId !== room.roomCode) return;
    const myRole = tr.role;
    const myName = myRole === 'host' ? room.players.host.name : room.players.guest?.name ?? 'Player 2';
    tr.send({
      kind: 'PLAYER_STATE',
      payload: {
        role: myRole,
        name: myName,
        wave: activeRun.wave,
        phase: activeRun.phase,
        gold: activeRun.gold,
        biomeId: activeRun.biomeId,
        party: activeRun.party,
        activeIndex: activeRun.activePartyIndex,
      },
    });
    // Also mirror local party into mpRoom so Trade/PvP helpers always have both teams
    setMpRoom((cur) => {
      if (!cur) return cur;
      const next = structuredClone(cur);
      const slot = myRole === 'host' ? next.players.host : next.players.guest;
      if (slot) {
        slot.wave = activeRun.wave;
        slot.gold = activeRun.gold;
        slot.party = structuredClone(activeRun.party);
        slot.activeIndex = activeRun.activePartyIndex;
      }
      return next;
    });
  }, [screen, activeRun?.wave, activeRun?.phase, activeRun?.gold, activeRun?.updatedAt]);

  const executeLocalTradeSwap = (hostIdx: number, guestIdx: number) => {
    const room = mpRoomRef.current;
    const curRun = activeRunRef.current;
    const tr = mpTransportRef.current;
    if (!room || !room.players.guest || !curRun || !tr) return;
    const myRole = tr.role;
    const partnerParty = myRole === 'host' ? room.players.guest.party : room.players.host.party;
    const myIdx = myRole === 'host' ? hostIdx : guestIdx;
    const theirIdx = myRole === 'host' ? guestIdx : hostIdx;
    const incomingMon = partnerParty[theirIdx];
    if (!incomingMon || !curRun.party[myIdx]) return;

    const cloned = structuredClone(curRun);
    cloned.party[myIdx] = structuredClone(incomingMon);
    cloned.updatedAt = Date.now();
    setActiveRun(cloned);
    audio.playLevelUp();
    const monName = incomingMon.nickname ?? getSpecies(incomingMon.speciesId).name;
    flashMpToast(`Trade complete! Received ${monName}!`);
  };

  const handleIncomingMpPacket = (pkt: TransportPacket, myRole: 'host' | 'guest', tr: RoguemonTransport) => {
    setMpPartnerLastSeen(Date.now());

    switch (pkt.kind) {
      case 'SNAPSHOT': {
        setMpRoom(pkt.room);
        saveMultiplayerRoom(pkt.room);
        if (pkt.room.players.guest) {
          setMpPendingGuest(null);
        }
        setMpStatusNote(
          pkt.room.players.guest
            ? `Connected! ${pkt.room.players.host.name} & ${pkt.room.players.guest.name} are synced!`
            : `Connected to room ${pkt.room.roomCode}!`
        );
        break;
      }
      case 'RESYNC_REQUEST': {
        if (myRole === 'host' && mpRoomRef.current) {
          tr.send({ kind: 'SNAPSHOT', room: mpRoomRef.current });
        }
        const curRun = activeRunRef.current;
        const curRoom = mpRoomRef.current;
        if (curRun && curRoom) {
          const myName = myRole === 'host' ? curRoom.players.host.name : curRoom.players.guest?.name ?? 'Player 2';
          tr.send({
            kind: 'PLAYER_STATE',
            payload: {
              role: myRole,
              name: myName,
              wave: curRun.wave,
              phase: curRun.phase,
              gold: curRun.gold,
              biomeId: curRun.biomeId,
              party: curRun.party,
              activeIndex: curRun.activePartyIndex,
            },
          });
        }
        break;
      }
      case 'JOIN_REQUEST': {
        if (myRole !== 'host') break;
        const curRoom = mpRoomRef.current;
        if (curRoom?.players.guest) {
          // Guest already accepted — re-send snapshot cleanly instead of re-prompting!
          tr.send({ kind: 'SNAPSHOT', room: curRoom });
          break;
        }
        audio.playLevelUp();
        setMpPendingGuest(pkt.guestName);
        setMpStatusNote(`${pkt.guestName} wants to join your room! Click Accept below.`);
        break;
      }
      case 'JOIN_DECLINED': {
        if (myRole === 'guest') {
          audio.playCancel();
          setMpStatusNote(`Host declined your join request: ${pkt.reason}`);
        }
        break;
      }
      case 'READY_TOGGLE': {
        if (myRole === 'host') {
          setMpRoom((cur) => {
            if (!cur || !cur.players.guest) return cur;
            const updated = structuredClone(cur);
            if (pkt.role === 'guest') updated.players.guest!.ready = pkt.ready;
            updated.version += 1;
            tr.send({ kind: 'SNAPSHOT', room: updated });
            return updated;
          });
        }
        break;
      }
      case 'LAUNCH_RUN': {
        audio.playConfirm();
        setShowMultiplayer(false);
        setPendingMpSeed({ seed: pkt.sharedSeed, roomCode: pkt.roomCode });
        setDraftInitialMode(pkt.mode);
        setScreen('draft');
        flashMpToast(`Launched 2P ${pkt.mode.toUpperCase()} (Room ${pkt.roomCode})!`);
        break;
      }
      case 'PLAYER_STATE': {
        const p = pkt.payload;
        if (p.role === myRole) break; // Never overwrite own slot from a remote packet
        setMpRoom((cur) => {
          if (!cur) return cur;
          const updated = structuredClone(cur);
          const slot = p.role === 'host' ? updated.players.host : updated.players.guest;
          if (slot) {
            slot.wave = p.wave;
            slot.gold = p.gold;
            slot.party = p.party;
            slot.activeIndex = p.activeIndex;
            slot.connected = true;
          }
          return updated;
        });
        break;
      }
      case 'ROUTE_VOTE': {
        setMpPartnerVoteNodeId(pkt.nodeId);
        flashMpToast(`🗺️ Partner chose: ${pkt.nodeLabel}`);
        break;
      }
      case 'TRADE_OFFER': {
        audio.playLevelUp();
        setMpPendingTrade(pkt.offer);
        flashMpToast(`🔄 ${pkt.offer.fromName} sent a Pokémon trade offer!`);
        break;
      }
      case 'TRADE_RESPONSE': {
        setMpPendingTrade(null);
        if (pkt.accepted) {
          executeLocalTradeSwap(pkt.hostPartyIndex, pkt.guestPartyIndex);
        } else {
          audio.playCancel();
          flashMpToast('Partner declined the trade offer.');
        }
        break;
      }
      case 'PVP_CHALLENGE': {
        if (myRole === 'host' && mpRoomRef.current) {
          const { room: nextRoom, winnerRole, log } = resolveVersusCheckpointBattle(
            mpRoomRef.current,
            pkt.checkpointWave
          );
          const winnerName =
            winnerRole === 'host' ? nextRoom.players.host.name : nextRoom.players.guest?.name ?? 'Player 2';
          const loserName =
            winnerRole === 'host' ? nextRoom.players.guest?.name ?? 'Player 2' : nextRoom.players.host.name;
          const resultPayload: PvpResultPayload = {
            checkpointWave: pkt.checkpointWave,
            winnerRole,
            winnerName,
            loserName,
            log,
            hostWins: nextRoom.players.host.pvpWins,
            guestWins: nextRoom.players.guest?.pvpWins ?? 0,
          };
          setMpRoom(nextRoom);
          tr.send({ kind: 'SNAPSHOT', room: nextRoom });
          tr.send({ kind: 'PVP_RESULT', result: resultPayload });
          setMpPvpResult(resultPayload);
          setActiveRun((cur) => {
            if (!cur) return cur;
            const cloned = structuredClone(cur);
            cloned.gold += winnerRole === 'host' ? 350 : 250;
            cloned.updatedAt = Date.now();
            return cloned;
          });
        }
        break;
      }
      case 'PVP_RESULT': {
        audio.playVictory();
        setMpPvpResult(pkt.result);
        setActiveRun((cur) => {
          if (!cur) return cur;
          const cloned = structuredClone(cur);
          cloned.gold += pkt.result.winnerRole === myRole ? 350 : 250;
          cloned.updatedAt = Date.now();
          return cloned;
        });
        break;
      }
      case 'COOP_BATTLE_START': {
        coopHostActionRef.current = null;
        coopGuestActionRef.current = null;
        setCoopMySubmitted(false);
        setCoopPartnerSubmitted(false);
        setCoopBattle(pkt.battle);
        setActiveRun((cur) => {
          if (!cur) return cur;
          const cloned = structuredClone(cur);
          cloned.phase = 'battle';
          return cloned;
        });
        audio.playConfirm();
        flashMpToast(`⚔️ ${pkt.battle.label}!`);
        break;
      }
      case 'COOP_ACTION_SUBMIT': {
        const curBattle = coopBattleRef.current;
        if (!curBattle || pkt.turn !== curBattle.turn) break;
        if (myRole === 'host' && pkt.role === 'guest') {
          coopGuestActionRef.current = pkt.action;
          setCoopPartnerSubmitted(true);
          if (coopHostActionRef.current) {
            const resolved = resolveCoopBattleTurn(
              curBattle,
              coopHostActionRef.current,
              coopGuestActionRef.current
            );
            coopHostActionRef.current = null;
            coopGuestActionRef.current = null;
            setCoopMySubmitted(false);
            setCoopPartnerSubmitted(false);
            setCoopBattle(resolved);
            tr.send({ kind: 'COOP_TURN_RESULT', battle: resolved });
            if (resolved.outcome === 'victory') audio.playVictory();
            else audio.playHit();
          }
        } else if (myRole === 'guest' && pkt.role === 'host') {
          setCoopPartnerSubmitted(true);
        }
        break;
      }
      case 'COOP_TURN_RESULT': {
        coopHostActionRef.current = null;
        coopGuestActionRef.current = null;
        setCoopMySubmitted(false);
        setCoopPartnerSubmitted(false);
        setCoopBattle(pkt.battle);
        if (pkt.battle.outcome === 'victory') audio.playVictory();
        else audio.playHit();
        break;
      }
      case 'CHAT_PING': {
        audio.playBlip();
        flashMpToast(`💬 ${pkt.fromName}: ${pkt.text}`);
        break;
      }
      case 'HEARTBEAT': {
        const curRoom = mpRoomRef.current;
        const partnerSlot = myRole === 'host' ? curRoom?.players.guest : curRoom?.players.host;
        if (curRoom && activeRunRef.current && partnerSlot && partnerSlot.party.length === 0) {
          tr.send({ kind: 'RESYNC_REQUEST', role: myRole });
        }
        break;
      }
      default:
        break;
    }
  };

  const attachMpTransport = (code: string, myRole: 'host' | 'guest', guestDisplayName?: string) => {
    mpTransportRef.current?.close();
    const tr = new RoguemonTransport(
      code,
      myRole,
      (pkt) => handleIncomingMpPacket(pkt, myRole, tr),
      (status, detail) => {
        setMpConnStatus(status);
        if (detail) setMpStatusNote(detail);
      },
      guestDisplayName
    );
    mpTransportRef.current = tr;
    return tr;
  };

  const handleCreateMpRoom = (hostName: string, mpMode: MultiplayerMode) => {
    const newRoom = createMultiplayerRoom(hostName, mpMode);
    mpRoleRef.current = 'host';
    mpRoomRef.current = newRoom;
    setMpRoom(newRoom);
    setMpRole('host');
    setMpPendingGuest(null);
    saveMultiplayerRoom(newRoom);
    attachMpTransport(newRoom.roomCode, 'host');
  };

  const handleJoinMpRoom = (code: string, guestName: string) => {
    mpRoleRef.current = 'guest';
    mpRoomRef.current = null;
    setMpRole('guest');
    setMpRoom(null);
    setMpPendingGuest(null);
    attachMpTransport(code, 'guest', guestName);
  };

  const handleAcceptMpGuest = () => {
    const cur = mpRoomRef.current;
    if (!cur || !mpPendingGuest) return;
    const updated = joinMultiplayerRoom(cur, mpPendingGuest);
    setMpRoom(updated);
    setMpPendingGuest(null);
    saveMultiplayerRoom(updated);
    mpTransportRef.current?.send({ kind: 'SNAPSHOT', room: updated });
    // Send a second snapshot shortly after in case Guest subscription just settled
    setTimeout(() => {
      if (mpRoomRef.current) {
        mpTransportRef.current?.send({ kind: 'SNAPSHOT', room: mpRoomRef.current });
      }
    }, 450);
    setMpStatusNote(`${mpPendingGuest} joined the room! You can launch whenever ready.`);
  };

  const handleDeclineMpGuest = () => {
    mpTransportRef.current?.send({ kind: 'JOIN_DECLINED', reason: 'Room full or declined by host.' });
    setMpPendingGuest(null);
    setMpStatusNote('Declined join request.');
  };

  const handleToggleMpGuestReady = () => {
    const cur = mpRoomRef.current;
    if (!cur || !cur.players.guest) return;
    const nextReady = !cur.players.guest.ready;
    // Optimistic local update
    const opt = structuredClone(cur);
    opt.players.guest!.ready = nextReady;
    setMpRoom(opt);
    mpTransportRef.current?.send({ kind: 'READY_TOGGLE', role: 'guest', ready: nextReady });
  };

  const handleHostMpLaunch = () => {
    const cur = mpRoomRef.current;
    if (!cur) return;
    const activeRoom = structuredClone(cur);
    activeRoom.status = 'active';
    activeRoom.version += 1;
    setMpRoom(activeRoom);
    saveMultiplayerRoom(activeRoom);
    mpTransportRef.current?.send({ kind: 'SNAPSHOT', room: activeRoom });
    mpTransportRef.current?.send({
      kind: 'LAUNCH_RUN',
      mode: activeRoom.mode,
      sharedSeed: activeRoom.sharedSeed,
      roomCode: activeRoom.roomCode,
    });
    setShowMultiplayer(false);
    setPendingMpSeed({ seed: activeRoom.sharedSeed, roomCode: activeRoom.roomCode });
    setDraftInitialMode(activeRoom.mode);
    setScreen('draft');
  };

  const handleLeaveMpRoom = () => {
    mpTransportRef.current?.close();
    mpTransportRef.current = null;
    setMpRoom(null);
    setMpConnStatus('disconnected');
    setMpStatusNote(null);
    setMpPendingGuest(null);
    setMpPendingTrade(null);
    setMpPvpResult(null);
    setMpPartnerVoteNodeId(null);
    setCoopBattle(null);
    coopHostActionRef.current = null;
    coopGuestActionRef.current = null;
    setCoopMySubmitted(false);
    setCoopPartnerSubmitted(false);
    saveMultiplayerRoom(null);
  };

  const tryStartSyncedCoopBattle = (
    cloned: RunState,
    encType: 'wild' | 'boss' | 'trainer'
  ): boolean => {
    const tr = mpTransportRef.current;
    const room = mpRoomRef.current;
    if (!tr || !room || room.mode !== 'coop' || !room.players.guest) return false;
    const hostParty = tr.role === 'host' ? cloned.party : room.players.host.party;
    const guestParty = tr.role === 'guest' ? cloned.party : room.players.guest.party;
    if (hostParty.length === 0 || guestParty.length === 0) return false;

    const battle = createCoopEncounter({
      wave: cloned.wave,
      biome: BIOMES[cloned.biomeId],
      encounterType: encType,
      seed: room.sharedSeed ^ cloned.rngState,
      hostName: room.players.host.name,
      guestName: room.players.guest.name,
      hostParty,
      guestParty,
      hostActiveIndex: tr.role === 'host' ? cloned.activePartyIndex : room.players.host.activeIndex,
      guestActiveIndex: tr.role === 'guest' ? cloned.activePartyIndex : room.players.guest.activeIndex,
    });
    coopHostActionRef.current = null;
    coopGuestActionRef.current = null;
    setCoopMySubmitted(false);
    setCoopPartnerSubmitted(false);
    setCoopBattle(battle);
    cloned.phase = 'battle';
    tr.send({ kind: 'COOP_BATTLE_START', battle });
    return true;
  };

  const handleSubmitCoopAction = (action: CoopTurnAction) => {
    const curBattle = coopBattleRef.current;
    const tr = mpTransportRef.current;
    if (!curBattle || !tr || curBattle.outcome) return;

    // Deduct Pokéball from local bag immediately if throwing one
    if (action.type === 'BALL') {
      setActiveRun((cur) => {
        if (!cur) return cur;
        const cloned = structuredClone(cur);
        cloned.bag[action.ballId] = Math.max(0, (cloned.bag[action.ballId] ?? 0) - 1);
        return cloned;
      });
    }

    const myRole = tr.role;
    setCoopMySubmitted(true);
    tr.send({ kind: 'COOP_ACTION_SUBMIT', role: myRole, turn: curBattle.turn, action });

    if (myRole === 'host') {
      coopHostActionRef.current = action;
      if (coopGuestActionRef.current) {
        const resolved = resolveCoopBattleTurn(
          curBattle,
          coopHostActionRef.current,
          coopGuestActionRef.current
        );
        coopHostActionRef.current = null;
        coopGuestActionRef.current = null;
        setCoopMySubmitted(false);
        setCoopPartnerSubmitted(false);
        setCoopBattle(resolved);
        tr.send({ kind: 'COOP_TURN_RESULT', battle: resolved });
        if (resolved.outcome === 'victory') audio.playVictory();
        else audio.playHit();
      }
    }
  };

  const handleFinishCoopBattle = () => {
    const finished = coopBattleRef.current;
    const tr = mpTransportRef.current;
    if (!finished || !activeRun) return;
    const myRole = tr?.role ?? mpRoleRef.current;
    const cloned = structuredClone(activeRun);
    cloned.party = structuredClone(myRole === 'host' ? finished.hostParty : finished.guestParty);
    cloned.activePartyIndex = myRole === 'host' ? finished.hostActiveIndex : finished.guestActiveIndex;
    const caught = myRole === 'host' ? finished.caughtByHost ?? [] : finished.caughtByGuest ?? [];
    for (const mon of caught) {
      if (cloned.party.length < 6) {
        cloned.party.push(structuredClone(mon));
        cloned.pokemonCaught += 1;
      }
    }
    if (finished.goldEarned) {
      cloned.gold += finished.goldEarned;
    }
    cloned.updatedAt = Date.now();
    setCoopBattle(null);
    if (finished.outcome === 'defeat') {
      cloned.phase = 'gameover';
      setActiveRun(cloned);
    } else {
      proceedAfterWaveCleared(cloned);
    }
  };

  const handleSendMpPing = (text: string) => {
    const room = mpRoomRef.current;
    const tr = mpTransportRef.current;
    if (!room || !tr) return;
    const myRole = tr.role;
    const fromName = myRole === 'host' ? room.players.host.name : room.players.guest?.name ?? 'Player 2';
    tr.send({ kind: 'CHAT_PING', fromRole: myRole, fromName, text });
    flashMpToast(`Sent ping: "${text}"`);
  };

  const handleProposeMpTrade = (myPartyIdx: number, partnerPartyIdx: number) => {
    const room = mpRoomRef.current;
    const tr = mpTransportRef.current;
    if (!room || !tr) return;
    const myRole = tr.role;
    const fromName = myRole === 'host' ? room.players.host.name : room.players.guest?.name ?? 'Player 2';
    const offer: TradeOfferPayload = {
      offerId: `tr_${Date.now().toString(36)}`,
      fromRole: myRole,
      fromName,
      offerPartyIndex: myPartyIdx,
      requestPartyIndex: partnerPartyIdx,
    };
    tr.send({ kind: 'TRADE_OFFER', offer });
    flashMpToast(`Sent trade offer to partner!`);
  };

  const handleRespondMpTrade = (accepted: boolean) => {
    if (!mpPendingTrade || !mpTransportRef.current) return;
    const hostIdx =
      mpPendingTrade.fromRole === 'host'
        ? mpPendingTrade.offerPartyIndex
        : mpPendingTrade.requestPartyIndex;
    const guestIdx =
      mpPendingTrade.fromRole === 'guest'
        ? mpPendingTrade.offerPartyIndex
        : mpPendingTrade.requestPartyIndex;

    mpTransportRef.current.send({
      kind: 'TRADE_RESPONSE',
      offerId: mpPendingTrade.offerId,
      accepted,
      hostPartyIndex: hostIdx,
      guestPartyIndex: guestIdx,
    });
    setMpPendingTrade(null);
    if (accepted) {
      executeLocalTradeSwap(hostIdx, guestIdx);
    }
  };

  const handleTriggerMpPvp = () => {
    const room = mpRoomRef.current;
    const curRun = activeRunRef.current;
    if (!room || !mpTransportRef.current || !curRun) return;
    const wave = curRun.wave;
    if (mpRoleRef.current === 'host') {
      handleIncomingMpPacket({ kind: 'PVP_CHALLENGE', fromRole: 'host', checkpointWave: wave }, 'host', mpTransportRef.current);
    } else {
      mpTransportRef.current.send({ kind: 'PVP_CHALLENGE', fromRole: 'guest', checkpointWave: wave });
      flashMpToast('Requested PvP Checkpoint Battle with Host!');
    }
  };

  // Battle playback & post-turn resolution state
  const [pendingEvents, setPendingEvents] = useState<BattleEvent[]>([]);
  const [requiresForcedSwitch, setRequiresForcedSwitch] = useState(false);
  const [hatchedNotices, setHatchedNotices] = useState<
    Array<{ speciesId: number; shiny: boolean; candies: number }>
  >([]);
  const [biomeBanner, setBiomeBanner] = useState<string | null>(null);
  const pendingOutcomeRef = useRef<TurnResolutionResult['battleEnded']>(null);

  // Sync audio & haptics settings + persist meta
  useEffect(() => {
    audio.configure({ muted: meta.settings.muted, volume: meta.settings.volume });
    setHapticsEnabled(meta.settings.haptics);
    saveMetaSave(meta);
  }, [meta]);

  // Auto-save active run
  useEffect(() => {
    saveActiveRun(activeRun);
  }, [activeRun]);

  // Global first-interaction WebAudio unlock for Android
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const updateSettings = (patch: Partial<MetaSave['settings']>) => {
    setMeta((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleStartNewRun = (selections: StarterDraftSelection[], mode: RunMode) => {
    const newRun = createNewRun(selections, mode, pendingMpSeed?.seed);
    if (pendingMpSeed) {
      newRun.multiplayerRoomId = pendingMpSeed.roomCode;
      setPendingMpSeed(null);
    }
    const firstEnemy = newRun.encounter.enemies[0];
    setMeta((prev) => {
      let next = { ...prev, totalRuns: prev.totalRuns + 1 };
      if (firstEnemy) next = recordSpeciesSeen(next, firstEnemy.speciesId);
      return next;
    });
    setActiveRun(newRun);
    setPendingEvents([]);
    setRequiresForcedSwitch(false);
    setHatchedNotices([]);
    pendingOutcomeRef.current = null;
    setScreen('run');
  };

  // === ADVENTURE MAP NODE SELECTION ===
  const handleSelectMapNode = (node: AdventureMapNode) => {
    if (!activeRun || !activeRun.adventureMap) return;
    const cloned = structuredClone(activeRun);
    const map = cloned.adventureMap!;
    map.currentNodeId = node.id;
    if (!map.completedNodeIds.includes(node.id)) {
      map.completedNodeIds.push(node.id);
    }
    const targetNode = map.nodes.find((n) => n.id === node.id);
    if (targetNode) targetNode.visited = true;

    // Broadcast route selection in Co-op multiplayer
    if (mpTransportRef.current && mpRoomRef.current?.mode === 'coop') {
      mpTransportRef.current.send({
        kind: 'ROUTE_VOTE',
        role: mpRoleRef.current,
        nodeId: node.id,
        nodeLabel: node.label,
      });
    }

    const biome = BIOMES[cloned.biomeId];
    const rng = new SeededRng(cloned.rngState);

    switch (node.type) {
      case 'pokecenter': {
        cloned.party.forEach(fullHealPokemon);
        audio.playHeal();
        setBiomeBanner('Poké Centre: Party Fully Restored!');
        setTimeout(() => setBiomeBanner(null), 2400);
        cloned.phase = 'map';
        break;
      }
      case 'shop': {
        rollPostWaveLoot(cloned);
        cloned.phase = 'shop';
        break;
      }
      case 'treasure': {
        cloned.gold += 350 + cloned.wave * 20;
        if (rng.chance(0.45)) cloned.dnaSplicers = (cloned.dnaSplicers ?? 0) + 1;
        cloned.rngState = rng.state;
        rollPostWaveLoot(cloned);
        cloned.phase = 'shop';
        setBiomeBanner('Treasure Room! +Gold & Free Relic!');
        setTimeout(() => setBiomeBanner(null), 2400);
        break;
      }
      case 'mystery':
      case 'secret': {
        const ev = selectRandomEvent(cloned, node.type === 'secret');
        cloned.activeEvent = { eventId: ev.id };
        cloned.phase = 'event';
        break;
      }
      case 'rival': {
        ensureValidActivePartyIndex(cloned);
        clearBattleTransformations(cloned);
        const { encounter, dialogue } = prepareRivalEncounter(cloned);
        cloned.encounter = encounter;
        cloned.phase = 'battle';
        setBiomeBanner(`${cloned.rival?.name}: "${dialogue}"`);
        setTimeout(() => setBiomeBanner(null), 3500);
        break;
      }
      case 'trainer':
      case 'elite': {
        ensureValidActivePartyIndex(cloned);
        clearBattleTransformations(cloned);
        if (!tryStartSyncedCoopBattle(cloned, 'trainer')) {
          const enc = generateEncounter(cloned.wave, biome, rng, false, 0, 'trainer');
          cloned.encounter = enc;
          if (node.type === 'elite') {
            cloned.encounter.trainerTitle = 'Elite Ace';
          }
          cloned.rngState = rng.state;
          cloned.phase = 'battle';
        }
        break;
      }
      case 'boss': {
        ensureValidActivePartyIndex(cloned);
        clearBattleTransformations(cloned);
        if (!tryStartSyncedCoopBattle(cloned, 'boss')) {
          // Guaranteed Biome Boss scaled cleanly to current wave progression
          const enc = generateEncounter(cloned.wave, biome, rng, true, 0, 'boss');
          cloned.encounter = enc;
          cloned.rngState = rng.state;
          cloned.phase = 'battle';
        }
        break;
      }
      case 'biome_fork': {
        const nextBiomeId = node.nextBiomeId ?? cloned.biomeId;
        const nextAct = map.act + 1;
        cloned.biomeId = nextBiomeId;
        cloned.wave += 1;
        cloned.levelCap = getLevelCapForWave(cloned.wave);
        cloned.party.forEach(fullHealPokemon);
        cloned.xItemStages = {};
        cloned.adventureMap = generateAdventureMap(nextAct, nextBiomeId, cloned.seed);
        cloned.phase = 'map';
        audio.playHeal();
        setBiomeBanner(`Act ${nextAct}: Entering ${BIOMES[nextBiomeId].name}! Party Fully Healed!`);
        setTimeout(() => setBiomeBanner(null), 2800);
        break;
      }
      case 'wild':
      default: {
        ensureValidActivePartyIndex(cloned);
        clearBattleTransformations(cloned);
        if (!tryStartSyncedCoopBattle(cloned, 'wild')) {
          cloned.encounter = generateEncounter(cloned.wave, biome, rng, cloned.lureWavesRemaining > 0);
          cloned.rngState = rng.state;
          cloned.phase = 'battle';
        }
        break;
      }
    }

    setActiveRun(cloned);
  };

  // === BATTLE TRANSFORMATION TRIGGER ===
  const handleBattleTransform = (tType: TransformationType) => {
    if (!activeRun || pendingEvents.length > 0) return;
    const cloned = structuredClone(activeRun);
    const player = cloned.party[cloned.activePartyIndex];
    if (!player) return;
    const res = activateTransformation(cloned, player, tType, 'player');
    if (res.ok) {
      setActiveRun(cloned);
      setPendingEvents(res.events);
    }
  };

  // === EVENT CHOICE HANDLER ===
  const handleEventChoice = (choiceId: string) => {
    if (!activeRun || !activeRun.activeEvent) return { message: '' };
    const cloned = structuredClone(activeRun);
    const res = resolveEventChoice(cloned, cloned.activeEvent!.eventId, choiceId);
    if (res.vouchersEarned) {
      setMeta((prev) => ({ ...prev, vouchers: prev.vouchers + res.vouchersEarned! }));
    }
    setActiveRun(cloned);
    return { message: res.message, triggeredBattle: res.triggeredBattle };
  };

  // === FUSION LAB HANDLERS ===
  const handleFusePokemon = (pIdx: number, sIdx: number) => {
    if (!activeRun) return { ok: false, message: 'No active run.' };
    const cloned = structuredClone(activeRun);
    const res = fusePartyPokemon(cloned, pIdx, sIdx, true);
    if (res.ok) setActiveRun(cloned);
    return res;
  };

  const handleUnfusePokemon = (idx: number) => {
    if (!activeRun) return { ok: false, message: 'No active run.' };
    const cloned = structuredClone(activeRun);
    const res = unfusePartyPokemon(cloned, idx);
    if (res.ok) setActiveRun(cloned);
    return res;
  };

  const handleBattleAction = (action: BattleAction) => {
    if (!activeRun || pendingEvents.length > 0) return;
    const cloned: RunState = structuredClone(activeRun);
    const result = resolveBattleTurn(cloned, action);

    // Record newly caught Pokémon & candies into MetaSave immediately
    if (result.caughtSpeciesId !== undefined) {
      const enemyMon = cloned.encounter.enemies[cloned.encounter.activeEnemyIndex];
      setMeta((prev) =>
        recordSpeciesCaught(
          prev,
          result.caughtSpeciesId!,
          Boolean(result.caughtShiny),
          result.candiesAwarded ?? 2,
          enemyMon?.abilityId,
          enemyMon?.natureId,
          enemyMon?.shinyTier ?? (result.caughtShiny ? 1 : 0)
        )
      );
    }

    setActiveRun(cloned);
    setRequiresForcedSwitch(result.requiresForcedSwitch);
    pendingOutcomeRef.current = result.battleEnded;
    setPendingEvents(result.events);
  };

  const proceedAfterWaveCleared = (runToUpdate: RunState) => {
    const cloned: RunState = structuredClone(runToUpdate);

    // Update highest wave records, vouchers on boss/trainer milestones, and egg hatching!
    setMeta((prev) => {
      let next = { ...prev };
      if (cloned.mode === 'classic' && cloned.wave > next.highestWaveClassic) {
        next.highestWaveClassic = cloned.wave;
      }
      if (cloned.mode === 'endless' && cloned.wave > next.highestWaveEndless) {
        next.highestWaveEndless = cloned.wave;
      }
      // Bonus Egg Voucher every 10th wave (Boss / Gym Leader)
      if (cloned.biomeWave === 10) {
        next.vouchers += 1;
      }
      if (cloned.mode === 'classic' && cloned.wave >= 200) {
        next.classicClears += 1;
        next.vouchers += 5;
      }
      const eggTick = tickEggIncubators(next);
      if (eggTick.hatched.length > 0) {
        setHatchedNotices(eggTick.hatched);
      } else {
        setHatchedNotices([]);
      }
      return eggTick.meta;
    });

    if (cloned.mode === 'classic' && cloned.wave >= 200) {
      cloned.phase = 'victory';
      setActiveRun(cloned);
      return;
    }

    rollPostWaveLoot(cloned);
    cloned.phase = 'shop';
    setActiveRun(cloned);
  };

  const handleEventsFinished = () => {
    setPendingEvents([]);
    const outcome = pendingOutcomeRef.current;
    pendingOutcomeRef.current = null;
    if (!outcome || !activeRun) return;

    if (outcome === 'defeat') {
      const cloned = structuredClone(activeRun);
      cloned.phase = 'gameover';
      setActiveRun(cloned);
      return;
    }

    if (outcome === 'fled') {
      handleAdvanceWave(activeRun);
      return;
    }

    if (outcome === 'victory' || outcome === 'caught') {
      proceedAfterWaveCleared(activeRun);
    }
  };

  const handleAdvanceWave = (baseRun?: RunState) => {
    const src = baseRun ?? activeRun;
    if (!src) return;
    const cloned = structuredClone(src);
    const res = advanceToNextWave(cloned);

    if (res.classicVictory) {
      setActiveRun(cloned);
      return;
    }

    const nextEnemy = cloned.encounter.enemies[0];
    if (nextEnemy) {
      setMeta((prev) => recordSpeciesSeen(prev, nextEnemy.speciesId));
    }

    if (res.biomeChanged && res.newBiomeName) {
      audio.playHeal();
      setBiomeBanner(`Entering ${res.newBiomeName}! Party Fully Healed!`);
      setTimeout(() => setBiomeBanner(null), 2600);
    }

    setActiveRun(cloned);
    setRequiresForcedSwitch(false);
    setHatchedNotices([]);
  };

  const handleBuyShopItem = (itemId: string, targetIdx?: number) => {
    if (!activeRun) return { ok: false, message: 'No active run.' };
    const cloned = structuredClone(activeRun);
    const res = buyShopItem(cloned, itemId, targetIdx);
    if (res.ok) setActiveRun(cloned);
    return res;
  };

  const handleClaimLoot = (optionId: string, targetIdx?: number) => {
    if (!activeRun) return { ok: false, message: 'No active run.' };
    const cloned = structuredClone(activeRun);
    const res = claimLootReward(cloned, optionId, targetIdx);
    if (!res.ok) return res;

    if (res.vouchersEarned) {
      setMeta((prev) => ({ ...prev, vouchers: prev.vouchers + res.vouchersEarned! }));
    }

    // Advance immediately to next wave after claiming free reward
    handleAdvanceWave(cloned);
    return res;
  };

  const handleReroll = () => {
    if (!activeRun) return false;
    const cloned = structuredClone(activeRun);
    const ok = rerollShopLoot(cloned);
    if (ok) setActiveRun(cloned);
    return ok;
  };

  const handleTransferItem = (fromIdx: number, toIdx: number, itemId: string) => {
    if (!activeRun) return;
    const cloned = structuredClone(activeRun);
    if (transferHeldItem(cloned, fromIdx, toIdx, itemId)) {
      setActiveRun(cloned);
    }
  };

  const handleSelectLead = (partyIdx: number) => {
    if (!activeRun) return;
    const cloned = structuredClone(activeRun);
    if (selectLeadPokemon(cloned, partyIdx)) {
      setActiveRun(cloned);
    }
  };

  // Pending Move-Learn modal handlers
  const handleReplaceMove = (slotIdx: number) => {
    if (!activeRun || activeRun.pendingMoveLearns.length === 0) return;
    const cloned = structuredClone(activeRun);
    const req = cloned.pendingMoveLearns.shift()!;
    const mon = cloned.party.find((p) => p.uid === req.pokemonUid);
    if (mon) {
      const def = getMove(req.moveId);
      mon.moves[slotIdx] = { moveId: def.id, pp: def.pp, maxPp: def.pp };
    }
    setActiveRun(cloned);
  };

  const handleSkipMoveLearn = () => {
    if (!activeRun || activeRun.pendingMoveLearns.length === 0) return;
    const cloned = structuredClone(activeRun);
    cloned.pendingMoveLearns.shift();
    setActiveRun(cloned);
  };

  // Pending Evolution modal handlers
  const handleConfirmEvolve = () => {
    if (!activeRun || activeRun.pendingEvolutions.length === 0) return;
    const cloned = structuredClone(activeRun);
    const req = cloned.pendingEvolutions.shift()!;
    const mon = cloned.party.find((p) => p.uid === req.pokemonUid);
    if (mon) {
      const newMoves = evolvePokemon(mon, req.toSpeciesId);
      for (const mId of newMoves) {
        if (mon.moves.length < 4) {
          const def = getMove(mId);
          mon.moves.push({ moveId: def.id, pp: def.pp, maxPp: def.pp });
        } else {
          cloned.pendingMoveLearns.push({ pokemonUid: mon.uid, moveId: mId });
        }
      }
    }
    setActiveRun(cloned);
  };

  const handleCancelEvolve = () => {
    if (!activeRun || activeRun.pendingEvolutions.length === 0) return;
    const cloned = structuredClone(activeRun);
    cloned.pendingEvolutions.shift();
    setActiveRun(cloned);
  };

  const handleImportSave = (bundle: SaveBundle) => {
    setMeta(bundle.meta);
    setActiveRun(bundle.activeRun);
    if (!bundle.activeRun && screen === 'run') {
      setScreen('title');
    }
  };

  const activeMoveLearn =
    activeRun && pendingEvents.length === 0 && activeRun.pendingMoveLearns.length > 0
      ? activeRun.pendingMoveLearns[0]
      : null;
  const activeMoveLearnMon = activeMoveLearn
    ? activeRun?.party.find((p) => p.uid === activeMoveLearn.pokemonUid) ?? null
    : null;

  const activeEvo =
    activeRun &&
    pendingEvents.length === 0 &&
    !activeMoveLearn &&
    activeRun.pendingEvolutions.length > 0
      ? activeRun.pendingEvolutions[0]
      : null;
  const activeEvoMon = activeEvo
    ? activeRun?.party.find((p) => p.uid === activeEvo.pokemonUid) ?? null
    : null;

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-slate-950 text-slate-100">
      {screen === 'title' && (
        <TitleScreen
          meta={meta}
          activeRun={activeRun && activeRun.phase !== 'gameover' && activeRun.phase !== 'victory' ? activeRun : null}
          onContinueRun={() => setScreen('run')}
          onNewRun={() => {
            setDraftInitialMode('adventure');
            setScreen('draft');
          }}
          onOpenGacha={() => setShowGacha(true)}
          onOpenPokedex={() => setShowPokedex(true)}
          onOpenBackup={() => setShowBackup(true)}
          onOpenGuide={() => setShowGuide(true)}
          onOpenMultiplayer={() => setShowMultiplayer(true)}
          onOpenAnimations={() => setShowAnimations(true)}
          onToggleMute={() => updateSettings({ muted: !meta.settings.muted })}
          onToggleHaptics={() => updateSettings({ haptics: !meta.settings.haptics })}
          onToggleLowHpBeep={() => updateSettings({ lowHpBeep: !meta.settings.lowHpBeep })}
        />
      )}

      {screen === 'draft' && (
        <StarterDraft
          meta={meta}
          initialMode={draftInitialMode}
          onUpdateMeta={setMeta}
          onStartRun={handleStartNewRun}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'run' && activeRun && (
        <>
          {activeRun.phase === 'map' && activeRun.adventureMap && (
            <AdventureMapScreen
              run={activeRun}
              partnerVoteNodeId={mpPartnerVoteNodeId}
              onSelectNode={handleSelectMapNode}
              onSelectLead={handleSelectLead}
              onOpenFusionLab={() => setShowFusionLab(true)}
              onReturnToTitle={() => setScreen('title')}
            />
          )}

          {activeRun.phase === 'event' && activeRun.activeEvent && (
            <EventScreen
              run={activeRun}
              onChoose={handleEventChoice}
              onContinue={() => {
                const cloned = structuredClone(activeRun);
                cloned.activeEvent = null;
                cloned.phase = cloned.adventureMap ? 'map' : 'shop';
                setActiveRun(cloned);
              }}
            />
          )}

          {activeRun.phase === 'battle' && coopBattle && (
            <CoopBattleScreen
              run={activeRun}
              battle={coopBattle}
              myRole={mpTransportRef.current?.role ?? mpRole}
              mySubmitted={coopMySubmitted}
              partnerSubmitted={coopPartnerSubmitted}
              onSubmitAction={handleSubmitCoopAction}
              onFinishBattle={handleFinishCoopBattle}
            />
          )}

          {activeRun.phase === 'battle' && !coopBattle && (
            <BattleScreen
              run={activeRun}
              meta={meta}
              pendingEvents={pendingEvents}
              requiresForcedSwitch={requiresForcedSwitch}
              onAction={handleBattleAction}
              onTransform={handleBattleTransform}
              onEventsFinished={handleEventsFinished}
              onToggleMute={() => updateSettings({ muted: !meta.settings.muted })}
              onToggleSpeed={() =>
                updateSettings({
                  battleSpeed:
                    meta.settings.battleSpeed === 1 ? 2 : meta.settings.battleSpeed === 2 ? 4 : 1,
                })
              }
              onOpenBackup={() => setShowBackup(true)}
              onReturnToTitle={() => setScreen('title')}
            />
          )}

          {activeRun.phase === 'shop' && (
            <ShopScreen
              run={activeRun}
              hatchedNotices={hatchedNotices}
              onBuyShopItem={handleBuyShopItem}
              onClaimLoot={handleClaimLoot}
              onReroll={handleReroll}
              onTransferItem={handleTransferItem}
              onSelectLead={handleSelectLead}
              onSkipToNextWave={() => handleAdvanceWave()}
            />
          )}

          {(activeRun.phase === 'victory' || activeRun.phase === 'gameover') && (
            <div className="h-[100dvh] w-full flex items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-indigo-950/60 to-slate-950">
              <div className="w-full max-w-md bg-slate-900 pixel-panel rounded-xl p-6 text-center space-y-4">
                {activeRun.phase === 'victory' ? (
                  <>
                    <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
                    <h1 className="font-pixel-title text-xl text-amber-300">CHAMPION!</h1>
                    <p className="text-xs text-slate-300">
                      You conquered all 200 Waves of Classic Mode! (+5 Egg Vouchers awarded!)
                    </p>
                  </>
                ) : (
                  <>
                    <Skull className="w-12 h-12 text-rose-500 mx-auto" />
                    <h1 className="font-pixel-title text-xl text-rose-400">RUN ENDED</h1>
                    <p className="text-xs text-slate-300">
                      Reached <strong>Wave {activeRun.wave}</strong> in{' '}
                      <strong>{BIOMES[activeRun.biomeId].name}</strong> · Caught{' '}
                      <strong>{activeRun.pokemonCaught}</strong> Pokémon.
                    </p>
                  </>
                )}

                <div className="flex items-center justify-center gap-2 flex-wrap py-1">
                  {activeRun.party.map((mon) => (
                    <div
                      key={mon.uid}
                      className="flex flex-col items-center bg-slate-950 border border-slate-800 rounded p-1.5"
                    >
                      <SpriteImage speciesId={mon.speciesId} variant="icon" shiny={mon.shiny} className="w-10 h-10" />
                      <span className="font-pixel text-[9px] text-slate-300">Lv.{mon.level}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setActiveRun(null);
                      setScreen('draft');
                    }}
                    className="pixel-btn flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs rounded border-2 border-amber-200"
                  >
                    <RotateCcw className="w-4 h-4" /> New Run
                  </button>
                  <button
                    onClick={() => {
                      setActiveRun(null);
                      setScreen('title');
                    }}
                    className="pixel-btn flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white font-pixel text-xs rounded border-2 border-slate-600"
                  >
                    <Home className="w-4 h-4" /> Title
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Biome Transition Toast Banner */}
          {biomeBanner && (
            <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 bg-emerald-950/95 border-2 border-emerald-400 text-emerald-200 px-4 py-2 rounded-lg shadow-xl font-pixel text-xs flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              {biomeBanner}
            </div>
          )}

          {/* Move Learn & Evolution Modals */}
          {activeMoveLearn && activeMoveLearnMon && (
            <MoveLearnModal
              pokemon={activeMoveLearnMon}
              pending={activeMoveLearn}
              onReplace={handleReplaceMove}
              onSkip={handleSkipMoveLearn}
            />
          )}
          {activeEvo && activeEvoMon && (
            <EvolutionModal
              pokemon={activeEvoMon}
              pending={activeEvo}
              onConfirmEvolve={handleConfirmEvolve}
              onCancelEvolve={handleCancelEvolve}
            />
          )}
        </>
      )}

      {/* Global Meta Modals */}
      {showGacha && (
        <EggGachaModal meta={meta} onUpdateMeta={setMeta} onClose={() => setShowGacha(false)} />
      )}
      {showPokedex && <PokedexModal meta={meta} onClose={() => setShowPokedex(false)} />}
      {showBackup && (
        <SaveBackupModal
          meta={meta}
          activeRun={activeRun}
          onImport={handleImportSave}
          onClose={() => setShowBackup(false)}
        />
      )}
      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
      {showAnimations && <AnimationGalleryModal onClose={() => setShowAnimations(false)} />}
      {showMultiplayer && (
        <MultiplayerLobbyModal
          room={mpRoom}
          role={mpRole}
          connStatus={mpConnStatus}
          statusNote={mpStatusNote}
          pendingJoinGuest={mpPendingGuest}
          onCreateRoom={handleCreateMpRoom}
          onJoinRoom={handleJoinMpRoom}
          onAcceptGuest={handleAcceptMpGuest}
          onDeclineGuest={handleDeclineMpGuest}
          onToggleGuestReady={handleToggleMpGuestReady}
          onHostLaunch={handleHostMpLaunch}
          onLeaveRoom={handleLeaveMpRoom}
          onClose={() => setShowMultiplayer(false)}
        />
      )}

      {/* Persistent Live 2P Multiplayer HUD & Partner Hub (active during Draft & Run!) */}
      {mpRoom && screen !== 'title' && (
        <MultiplayerHud
          room={mpRoom}
          role={mpRole}
          connStatus={mpConnStatus}
          partnerOnline={mpPartnerLastSeen > 0 && Date.now() - mpPartnerLastSeen < 15000}
          myParty={activeRun?.party ?? []}
          myWave={activeRun?.wave ?? 1}
          pendingTrade={mpPendingTrade}
          pvpResult={mpPvpResult}
          toast={mpToast}
          onSendPing={handleSendMpPing}
          onProposeTrade={handleProposeMpTrade}
          onRespondTrade={handleRespondMpTrade}
          onTriggerPvpCheckpoint={handleTriggerMpPvp}
          onDismissPvpResult={() => setMpPvpResult(null)}
          onLeaveRoom={handleLeaveMpRoom}
        />
      )}
      {showFusionLab && activeRun && (
        <FusionLabModal
          run={activeRun}
          onFuse={handleFusePokemon}
          onUnfuse={handleUnfusePokemon}
          onClose={() => setShowFusionLab(false)}
        />
      )}
    </div>
  );
};

export default App;
