import React, { useEffect, useRef, useState } from 'react';
import { Trophy, Skull, RotateCcw, Home, Sparkles } from 'lucide-react';
import {
  AdventureMapNode,
  BattleAction,
  BattleEvent,
  EvolutionBranchOption,
  HallOfFameEntry,
  MetaSave,
  MoveUpgradeKind,
  RunConfigOptions,
  RunMode,
  RunState,
  SaveBundle,
  TransformationType,
} from './types/pokemon';
import { getMove } from './data/moves';
import { getSpecies } from './data/species';
import { BIOMES } from './data/biomes';
import { createPokemonInstance, evolvePokemon, fullHealPokemon, recalculatePokemonStats } from './engine/pokemonFactory';
import { resolveBattleTurn, TurnResolutionResult } from './engine/battleEngine';
import {
  advanceToNextWave,
  buyShopItem,
  claimLootReward,
  createNewRun,
  ensureValidActivePartyIndex,
  generateEncounter,
  isClassicProgression,
  rerollShopLoot,
  resolvePendingCatch,
  rollPostWaveLoot,
  selectLeadPokemon,
  StarterDraftSelection,
  transferHeldItem,
} from './engine/runEngine';
import { generateAdventureMap } from './engine/mapGenerator';
import { generateBossRushMap } from './engine/qolAndPresets';
import {
  applyExceptionalTrait,
  createEchoArenaEncounter,
  CURATED_ECHO_CHALLENGES,
  CuratedEchoChallengeDef,
  MOVE_UPGRADE_DEFS,
  upgradePokemonMoveSlot,
} from './data/exceptionalCreatures';
import { advanceRunQuest, resolveSpecialMapNode } from './engine/mapEncounters';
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
  clearAllLocalData,
  createDefaultMetaSave,
  getLatestEchoHallEntry,
  loadActiveRun,
  loadMetaSave,
  loadMultiplayerSession,
  recordHallOfFameEntry,
  recordSpeciesCaught,
  recordSpeciesSeen,
  saveActiveRun,
  saveMetaSave,
  saveMultiplayerSession,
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
import { EvolutionModal, MoveLearnModal, PartyReplacementModal } from './components/ProgressionModals';
import {
  awardSpeciesMastery,
  evaluateAchievements,
  getDailyChallengeInfo,
  getMetaSkillBonuses,
  MAX_ASCENSION_LEVEL,
  recordRunHistory,
} from './data/metaProgression';
import { HallOfFameModal } from './components/HallOfFameModal';
import { MetaProgressionModal } from './components/MetaProgressionModal';
import { ItemEncyclopediaModal } from './components/ItemEncyclopediaModal';
import { PrivacyAndTrustModal } from './components/PrivacyAndTrustModal';
import { craftForgeRecipe } from './data/contentExpansion';
import { EggGachaModal } from './components/EggGachaModal';
import { PokedexModal } from './components/PokedexModal';
import { SaveBackupModal } from './components/SaveBackupModal';
import { GuideModal } from './components/GuideModal';
import { SpriteImage } from './components/SpriteImage';

type Screen = 'title' | 'draft' | 'run' | 'arena';

export const App: React.FC = () => {
  const [meta, setMeta] = useState<MetaSave>(() => loadMetaSave());
  const [activeRun, setActiveRun] = useState<RunState | null>(() => loadActiveRun());
  const [screen, setScreen] = useState<Screen>('title');
  // Isolated Echo Arena & Curated Challenge state (HYP-207, HYP-210, HYP-211) — never overwrites activeRun!
  const [arenaRun, setArenaRun] = useState<RunState | null>(null);
  const [arenaEvents, setArenaEvents] = useState<BattleEvent[]>([]);
  const [arenaForcedSwitch, setArenaForcedSwitch] = useState(false);
  const arenaOutcomeRef = useRef<'victory' | 'defeat' | 'caught' | 'fled' | null>(null);
  // Joint Co-op Shared Draft partner picks (HYP-225)
  const [coopPartnerDraft, setCoopPartnerDraft] = useState<{
    partnerName: string;
    speciesIds: number[];
    totalCost: number;
    ready: boolean;
  } | null>(null);

  // Modals
  const [showGacha, setShowGacha] = useState(false);
  const [showPokedex, setShowPokedex] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showFusionLab, setShowFusionLab] = useState(false);
  const [showAnimations, setShowAnimations] = useState(false);
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [showHallOfFame, setShowHallOfFame] = useState(false);
  const [showMetaTree, setShowMetaTree] = useState(false);
  const [showEncyclopedia, setShowEncyclopedia] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [draftInitialMode, setDraftInitialMode] = useState<RunMode>('classic');
  const [pendingMpSeed, setPendingMpSeed] = useState<{
    seed: number;
    roomCode: string;
    coopSubMode?: 'classic' | 'endless';
  } | null>(null);

  // Persistent 2P Multiplayer session state (survives Lobby -> Draft -> Run AND page refresh! HYP-141)
  const initialMpSession = useRef(loadMultiplayerSession());
  const [mpRoom, setMpRoom] = useState<MultiplayerRoomState | null>(() => initialMpSession.current?.room ?? null);
  const [mpRole, setMpRole] = useState<'host' | 'guest'>(() => initialMpSession.current?.role ?? 'host');
  const [mpGuestName, setMpGuestName] = useState<string | undefined>(() => initialMpSession.current?.guestName);
  const [mpConnStatus, setMpConnStatus] = useState<ConnectionStatus>('disconnected');
  const [mpStatusNote, setMpStatusNote] = useState<string | null>(null);
  const [mpPendingGuest, setMpPendingGuest] = useState<string | null>(null);
  const [mpPartnerLastSeen, setMpPartnerLastSeen] = useState<number>(0);
  const [mpPendingTrade, setMpPendingTrade] = useState<TradeOfferPayload | null>(null);
  const [mpPvpResult, setMpPvpResult] = useState<PvpResultPayload | null>(null);
  const [mpPartnerVoteNodeId, setMpPartnerVoteNodeId] = useState<string | null>(null);
  const [mpToast, setMpToast] = useState<string | null>(null);
  const [coopBattle, setCoopBattle] = useState<CoopBattleState | null>(() => initialMpSession.current?.coopBattle ?? null);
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

  // Persist 2P session snapshot (room, role, active co-op battle) so refresh/exit never loses 2P state (HYP-141)
  useEffect(() => {
    const roomCode = mpRoom?.roomCode ?? activeRun?.multiplayerRoomId;
    if (roomCode && (mpRoom || activeRun?.playerMode === 'coop' || activeRun?.playerMode === 'versus')) {
      saveMultiplayerSession({
        roomCode,
        role: mpRole,
        guestName: mpGuestName ?? mpRoom?.players.guest?.name,
        room: mpRoom,
        coopBattle,
        updatedAt: Date.now(),
      });
    } else if (!mpRoom && (!activeRun || (!activeRun.multiplayerRoomId && activeRun.playerMode === 'solo'))) {
      saveMultiplayerSession(null);
    }
  }, [mpRoom, mpRole, mpGuestName, coopBattle, activeRun?.multiplayerRoomId, activeRun?.playerMode]);

  // Automatically re-attach 2P transport when resuming a saved multiplayer run after refresh/exit (HYP-141)
  useEffect(() => {
    if (screen !== 'run' || !activeRun) return;
    const isMpRun =
      Boolean(activeRun.multiplayerRoomId) ||
      activeRun.playerMode === 'coop' ||
      activeRun.playerMode === 'versus';
    if (!isMpRun) return;
    const roomCode = activeRun.multiplayerRoomId ?? mpRoomRef.current?.roomCode;
    if (!roomCode) return;
    if (!mpTransportRef.current || mpTransportRef.current.roomCode !== roomCode) {
      const role = activeRun.multiplayerRole ?? mpRoleRef.current;
      const gName = mpGuestName ?? mpRoomRef.current?.players.guest?.name ?? 'Player 2';
      const tr = attachMpTransport(roomCode, role, role === 'guest' ? gName : undefined);
      setTimeout(() => {
        tr.send({ kind: 'RESYNC_REQUEST', role });
      }, 650);
    }
  }, [screen, activeRun?.runId, activeRun?.multiplayerRoomId]);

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
          // Re-sync active co-op battle snapshot if a player refreshed mid-battle (HYP-141)
          if (coopBattleRef.current) {
            tr.send({ kind: 'COOP_BATTLE_START', battle: coopBattleRef.current });
          }
          // Re-sync terminal victory state if a player refreshed at/after Wave 200 (HYP-161)
          if (activeRunRef.current?.phase === 'victory') {
            tr.send({
              kind: 'RUN_VICTORY',
              wave: activeRunRef.current.wave,
              roomCode: mpRoomRef.current.roomCode,
            });
          }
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
          // Guest already accepted (or reconnecting after refresh) — re-send snapshot + battle cleanly!
          tr.send({ kind: 'SNAPSHOT', room: curRoom });
          if (coopBattleRef.current) {
            tr.send({ kind: 'COOP_BATTLE_START', battle: coopBattleRef.current });
          }
          if (activeRunRef.current?.phase === 'victory') {
            tr.send({
              kind: 'RUN_VICTORY',
              wave: activeRunRef.current.wave,
              roomCode: curRoom.roomCode,
            });
          }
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
        setPendingMpSeed({
          seed: pkt.sharedSeed,
          roomCode: pkt.roomCode,
          coopSubMode: pkt.coopSubMode ?? 'classic',
        });
        const partnerName =
          myRole === 'host'
            ? mpRoomRef.current?.players.guest?.name ?? 'Partner'
            : mpRoomRef.current?.players.host.name ?? 'Host';
        setCoopPartnerDraft(
          pkt.mode === 'coop'
            ? { partnerName, speciesIds: [], totalCost: 0, ready: false }
            : null
        );
        setDraftInitialMode(pkt.mode);
        setScreen('draft');
        flashMpToast(`Launched 2P ${pkt.mode.toUpperCase()} (Room ${pkt.roomCode})!`);
        break;
      }
      case 'COOP_DRAFT_SYNC': {
        if (pkt.role === myRole) break;
        const partnerName =
          myRole === 'host'
            ? mpRoomRef.current?.players.guest?.name ?? 'Partner'
            : mpRoomRef.current?.players.host.name ?? 'Host';
        setCoopPartnerDraft({
          partnerName,
          speciesIds: pkt.speciesIds,
          totalCost: pkt.totalCost,
          ready: pkt.ready,
        });
        break;
      }
      case 'ASYMMETRIC_ROLE_ASSIGN': {
        const assigned = myRole === 'host' ? pkt.hostRole : pkt.guestRole;
        setActiveRun((cur) => (cur ? { ...cur, asymmetricRole: assigned } : cur));
        flashMpToast(`Co-op Role Assigned: ${assigned.toUpperCase()}`);
        break;
      }
      case 'VERSUS_ELIMINATED': {
        if (pkt.role === myRole) break;
        flashMpToast(`Opponent was eliminated at Wave ${pkt.waveReached}!`);
        break;
      }
      case 'RUN_VICTORY': {
        const curRun = activeRunRef.current;
        if (curRun && curRun.phase !== 'victory') {
          const cloned = structuredClone(curRun);
          cloned.phase = 'victory';
          cloned.wave = Math.max(cloned.wave, pkt.wave);
          cloned.updatedAt = Date.now();
          setCoopBattle(null);
          setActiveRun(cloned);
          const room = mpRoomRef.current;
          const partnerSlot = myRole === 'host' ? room?.players.guest : room?.players.host;
          setMeta((prev) =>
            recordHallOfFameEntry(prev, cloned, {
              partnerName: partnerSlot?.name,
              partnerParty: partnerSlot?.party,
              defeatedEcho: Boolean(cloned.echoTeamSnapshot?.length),
            })
          );
          audio.playVictory();
        }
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
    setMpGuestName(guestName);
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
      coopSubMode: activeRoom.coopSubMode,
      sharedSeed: activeRoom.sharedSeed,
      roomCode: activeRoom.roomCode,
    });
    setShowMultiplayer(false);
    setPendingMpSeed({
      seed: activeRoom.sharedSeed,
      roomCode: activeRoom.roomCode,
      coopSubMode: activeRoom.coopSubMode,
    });
    setCoopPartnerDraft(
      activeRoom.mode === 'coop'
        ? {
            partnerName: activeRoom.players.guest?.name ?? 'Partner',
            speciesIds: [],
            totalCost: 0,
            ready: false,
          }
        : null
    );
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
    saveMultiplayerSession(null);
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
      } else {
        // HYP-148: offer party replacement instead of silently dropping catch at 6 members
        cloned.pendingCatch = structuredClone(mon);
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

  // Sync audio, haptics & global accessibility classes + persist meta
  useEffect(() => {
    audio.configure({ muted: meta.settings.muted, volume: meta.settings.volume });
    setHapticsEnabled(meta.settings.haptics);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('reduced-motion', Boolean(meta.settings.reducedMotion));
      document.documentElement.classList.toggle('text-scale-large', meta.settings.textScale === 'large');
    }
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

  const handleStartNewRun = (selections: StarterDraftSelection[], mode: RunMode, runConfig?: RunConfigOptions) => {
    const playerMode =
      mode === 'coop' ? 'coop' : mode === 'versus' ? 'versus' : pendingMpSeed ? 'coop' : 'solo';
    const progressionMode =
      pendingMpSeed?.coopSubMode ?? (mode === 'endless' ? 'endless' : 'classic');
    const latestEcho = getLatestEchoHallEntry(meta, playerMode);
    const skillBonuses = getMetaSkillBonuses(meta);
    const seed = runConfig?.dailyDateKey
      ? getDailyChallengeInfo().seed
      : pendingMpSeed?.seed;

    const newRun = createNewRun(selections, mode, seed, {
      progressionMode,
      playerMode,
      echoTeamSnapshot: latestEcho?.team,
      echoSourceHallId: latestEcho?.id,
      echoSourceLabel: latestEcho
        ? `Echo (${new Date(latestEcho.completedAt).toLocaleDateString()})`
        : undefined,
      runConfig,
      metaBonuses: {
        offenseMult: skillBonuses.offenseMult,
        defenseMult: skillBonuses.defenseMult,
        bossMult: skillBonuses.bossMult,
        expMult: skillBonuses.expMult,
        goldMult: skillBonuses.goldMult,
        catchMult: skillBonuses.catchMult,
        shinyMult: skillBonuses.shinyMult,
        shardMult: skillBonuses.shardMult,
      },
      startGoldBonus: skillBonuses.startGoldBonus,
      starterIvFloor: skillBonuses.starterIvFloor,
      bonusGreatBalls: skillBonuses.bonusGreatBalls,
      bonusUltraBalls: skillBonuses.bonusUltraBalls,
    });
    if (pendingMpSeed) {
      newRun.multiplayerRoomId = pendingMpSeed.roomCode;
      newRun.multiplayerRole = mpRoleRef.current;
      // Independent RNG stream for Guest in Versus mode (HYP-130)
      if (playerMode === 'versus' && mpRoleRef.current === 'guest') {
        newRun.rngState = ((newRun.seed ^ 0x9e3779b9) >>> 0) || 1;
      }
      // Asymmetric Co-op Roles (HYP-228): Host = Vanguard Striker, Guest = Tactical Support
      if (playerMode === 'coop') {
        newRun.asymmetricRole = mpRoleRef.current === 'host' ? 'vanguard' : 'tactician';
        if (mpRoleRef.current === 'host') {
          mpTransportRef.current?.send({
            kind: 'ASYMMETRIC_ROLE_ASSIGN',
            hostRole: 'vanguard',
            guestRole: 'tactician',
          });
        }
      }
      setCoopPartnerDraft(null);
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
      case 'elite':
      case 'battle_arena': {
        ensureValidActivePartyIndex(cloned);
        clearBattleTransformations(cloned);
        if (!tryStartSyncedCoopBattle(cloned, 'trainer')) {
          const enc = generateEncounter(cloned.wave, biome, rng, false, 0, 'trainer', undefined, undefined, cloned.runConfig);
          cloned.encounter = enc;
          if (node.type === 'elite') {
            cloned.encounter.trainerTitle = 'Elite Ace';
          } else if (node.type === 'battle_arena') {
            cloned.encounter.trainerTitle = 'Arena Champion';
            cloned.gold += 250;
          }
          cloned.rngState = rng.state;
          cloned.phase = 'battle';
        }
        break;
      }
      case 'rest_camp':
      case 'black_market':
      case 'ancient_vault':
      case 'observatory':
      case 'auction_house':
      case 'research_facility': {
        const res = resolveSpecialMapNode(cloned, node.type);
        const questMsg = advanceRunQuest(cloned);
        cloned.phase = res.nextPhase;
        audio.playConfirm();
        setBiomeBanner(questMsg ? `${res.banner} · ${questMsg}` : res.banner);
        setTimeout(() => setBiomeBanner(null), 3200);
        break;
      }
      case 'boss': {
        ensureValidActivePartyIndex(cloned);
        clearBattleTransformations(cloned);
        if (!tryStartSyncedCoopBattle(cloned, 'boss')) {
          // Guaranteed Biome Boss (or Echo Champion at Wave 200 — HYP-168) scaled cleanly to current wave progression
          const enc = generateEncounter(
            cloned.wave,
            biome,
            rng,
            true,
            0,
            'boss',
            cloned.echoTeamSnapshot,
            cloned.echoSourceLabel
          );
          cloned.encounter = enc;
          cloned.rngState = rng.state;
          cloned.phase = 'battle';
        }
        break;
      }
      case 'biome_fork': {
        const nextBiomeId = node.nextBiomeId ?? cloned.biomeId;
        const nextAct = map.act + 1;
        // Boss Rush 3-Act completion check & restricted recovery (HYP-227)
        if (cloned.bossRush && map.act >= (cloned.bossRushMaxActs ?? 3)) {
          cloned.phase = 'victory';
          cloned.updatedAt = Date.now();
          setMeta((prev) => ({
            ...prev,
            vouchers: prev.vouchers + 3,
            metaShards: (prev.metaShards ?? 0) + 60,
          }));
          audio.playVictory();
          break;
        }
        cloned.biomeId = nextBiomeId;
        cloned.wave += 1;
        cloned.levelCap = getLevelCapForWave(cloned.wave);
        if (cloned.bossRush) {
          for (const m of cloned.party) {
            if (m.hp > 0) {
              m.hp = Math.min(m.maxHp, m.hp + Math.max(1, Math.floor(m.maxHp * 0.35)));
            }
          }
          cloned.adventureMap = generateBossRushMap(nextAct, nextBiomeId, cloned.seed);
          setBiomeBanner(`Boss Rush Act ${nextAct}/${cloned.bossRushMaxActs ?? 3}: ${BIOMES[nextBiomeId].name} (+35% Restricted Heal)`);
        } else {
          cloned.party.forEach(fullHealPokemon);
          cloned.adventureMap = generateAdventureMap(nextAct, nextBiomeId, cloned.seed);
          setBiomeBanner(`Act ${nextAct}: Entering ${BIOMES[nextBiomeId].name}! Party Fully Healed!`);
        }
        cloned.xItemStages = {};
        cloned.phase = 'map';
        audio.playHeal();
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

    // Record unlocked Inherited Trait from defeated exceptional enemy once (HYP-218)
    if (result.unlockedInheritedTraitId) {
      const tId = result.unlockedInheritedTraitId;
      setMeta((prev) => {
        const existing = prev.inheritedTraits ?? [];
        if (existing.includes(tId)) return prev;
        return { ...prev, inheritedTraits: [...existing, tId] };
      });
    }

    // Notify Versus partner on early elimination (HYP-130)
    if (result.battleEnded === 'defeat' && cloned.playerMode === 'versus' && mpTransportRef.current) {
      mpTransportRef.current.send({
        kind: 'VERSUS_ELIMINATED',
        role: mpRoleRef.current,
        waveReached: cloned.wave,
      });
    }

    setActiveRun(cloned);
    setRequiresForcedSwitch(result.requiresForcedSwitch);
    pendingOutcomeRef.current = result.battleEnded;
    setPendingEvents(result.events);
  };

  const proceedAfterWaveCleared = (runToUpdate: RunState) => {
    const cloned: RunState = structuredClone(runToUpdate);
    const classicRun = isClassicProgression(cloned);
    const alreadyRewarded = (cloned.completedRewardWaves ?? []).includes(cloned.wave);
    if (!alreadyRewarded) {
      cloned.completedRewardWaves = [...(cloned.completedRewardWaves ?? []), cloned.wave];
    }

    const room = mpRoomRef.current;
    const partnerSlot = mpRoleRef.current === 'host' ? room?.players.guest : room?.players.host;

    // Update highest wave records, vouchers on boss/trainer milestones, Hall of Fame, and egg hatching!
    if (!alreadyRewarded) {
      setMeta((prev) => {
        let next = { ...prev };
        if (classicRun && cloned.wave > next.highestWaveClassic) {
          next.highestWaveClassic = cloned.wave;
        }
        if (!classicRun && cloned.wave > next.highestWaveEndless) {
          next.highestWaveEndless = cloned.wave;
        }
        // Bonus Egg Voucher every 10th wave (Boss / Gym Leader) & Endless 50-wave Milestones
        if (cloned.biomeWave === 10) {
          next.vouchers += 1;
        }
        if (!classicRun && cloned.wave > 200 && cloned.wave % 50 === 0) {
          next.vouchers += 3;
        }
        // Wave-based Meta Shards for Skill Tree (HYP-116) + Species Mastery (HYP-190)
        const baseShards = cloned.biomeWave === 10 ? 12 : 3;
        const corruptMult = cloned.runConfig?.corruptedWorld ? 2 : 1;
        const shardGain = Math.max(1, Math.round(baseShards * (cloned.metaBonuses?.shardMult ?? 1) * corruptMult));
        next.metaShards = (next.metaShards ?? 0) + shardGain;
        next = awardSpeciesMastery(
          next,
          cloned.party.filter((p) => p.hp > 0).map((p) => p.speciesId),
          cloned.biomeWave === 10 ? 25 : 10
        );

        if (classicRun && cloned.wave >= 200) {
          next.classicClears += 1;
          next.vouchers += 5;
          const clearedAsc = cloned.runConfig?.ascensionLevel ?? 0;
          if (clearedAsc >= (next.maxAscensionUnlocked ?? 0) && clearedAsc < MAX_ASCENSION_LEVEL) {
            next.maxAscensionUnlocked = clearedAsc + 1;
          }
          if (cloned.runConfig?.dailyDateKey && !(next.dailyCompletions ?? []).includes(cloned.runConfig.dailyDateKey)) {
            next.dailyCompletions = [...(next.dailyCompletions ?? []), cloned.runConfig.dailyDateKey];
          }
          next = recordRunHistory(next, cloned, 'victory');
          next = recordHallOfFameEntry(next, cloned, {
            partnerName: partnerSlot?.name,
            partnerParty: partnerSlot?.party,
            defeatedEcho: Boolean(cloned.echoTeamSnapshot?.length),
          });
        }
        next = evaluateAchievements(next, cloned).meta;
        const eggTick = tickEggIncubators(next);
        if (eggTick.hatched.length > 0) {
          setHatchedNotices(eggTick.hatched);
        } else {
          setHatchedNotices([]);
        }
        return eggTick.meta;
      });
    }

    // HYP-161 & HYP-204: Classic runs (Solo OR 2P Co-op OR Versus) finish cleanly at Wave 200!
    if (classicRun && cloned.wave >= 200) {
      cloned.phase = 'victory';
      cloned.hallOfFameRecorded = true;
      setActiveRun(cloned);
      if (mpTransportRef.current && room) {
        mpTransportRef.current.send({ kind: 'RUN_VICTORY', wave: cloned.wave, roomCode: room.roomCode });
      }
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
      setMeta((prev) => evaluateAchievements(recordRunHistory(prev, cloned, 'defeat'), cloned).meta);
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

  // Pending Evolution modal handlers (with Branching Custom Evolutions — HYP-203)
  const handleConfirmEvolve = (chosenBranch?: EvolutionBranchOption) => {
    if (!activeRun || activeRun.pendingEvolutions.length === 0) return;
    const cloned = structuredClone(activeRun);
    const req = cloned.pendingEvolutions.shift()!;
    const mon = cloned.party.find((p) => p.uid === req.pokemonUid);
    if (mon) {
      const targetId = chosenBranch?.targetSpeciesId ?? req.toSpeciesId;
      if (chosenBranch?.consumeItemId && (cloned.bag[chosenBranch.consumeItemId] ?? 0) > 0) {
        cloned.bag[chosenBranch.consumeItemId] = Math.max(0, cloned.bag[chosenBranch.consumeItemId] - 1);
      }
      if (chosenBranch?.customFormId) {
        mon.customFormId = chosenBranch.customFormId;
      }
      const newMoves = evolvePokemon(mon, targetId);
      recalculatePokemonStats(mon);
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

  // Move Customisation Forge handler (HYP-208)
  const handleUpgradeMove = (partyIdx: number, moveIdx: number, kind: MoveUpgradeKind) => {
    if (!activeRun) return { ok: false, message: 'No active run.' };
    const def = MOVE_UPGRADE_DEFS[kind];
    if (activeRun.gold < def.cost) {
      return { ok: false, message: `Need ${def.cost}G for ${def.label}.` };
    }
    const cloned = structuredClone(activeRun);
    const mon = cloned.party[partyIdx];
    if (!mon) return { ok: false, message: 'Invalid Pokémon.' };
    const ok = upgradePokemonMoveSlot(mon, moveIdx, kind);
    if (!ok) {
      return { ok: false, message: 'That move is not eligible or is already upgraded.' };
    }
    cloned.gold -= def.cost;
    setActiveRun(cloned);
    return { ok: true, message: `Upgraded move with ${def.label}!` };
  };

  // Isolated Echo Arena & Curated Echo Challenge Launchers (HYP-207, HYP-210, HYP-211)
  const buildArenaPlayerParty = (targetLevel: number) => {
    if (activeRun && activeRun.party.length > 0) {
      return structuredClone(activeRun.party).map((m) => {
        m.level = Math.max(m.level, targetLevel);
        recalculatePokemonStats(m);
        m.hp = m.maxHp;
        m.status = null;
        return m;
      });
    }
    const rng = new SeededRng(0x51a7);
    return [6, 9, 3].map((spId) =>
      createPokemonInstance({ speciesId: spId, level: targetLevel, rng })
    );
  };

  const handleLaunchEchoArena = (entry: HallOfFameEntry, kind: 'selected' | 'strongest') => {
    const label =
      kind === 'strongest'
        ? `Strongest Champion Rematch (${new Date(entry.completedAt).toLocaleDateString()})`
        : `Echo Arena (${new Date(entry.completedAt).toLocaleDateString()})`;
    const enc = createEchoArenaEncounter(entry, 50, entry.seed, label);
    const avgLvl = Math.max(45, Math.round(enc.enemies.reduce((s, e) => s + e.level, 0) / Math.max(1, enc.enemies.length)));
    const practiceParty = buildArenaPlayerParty(avgLvl);
    const isolated = createNewRun(
      [{ speciesId: practiceParty[0].speciesId, shiny: false, natureId: 'hardy', abilityId: practiceParty[0].abilityId, gender: 'M', passiveUnlocked: false }],
      'classic',
      entry.seed ^ 0x4242
    );
    isolated.party = practiceParty;
    isolated.encounter = enc;
    isolated.phase = 'battle';
    isolated.wave = 50;
    setShowHallOfFame(false);
    setArenaRun(isolated);
    setArenaEvents([]);
    setArenaForcedSwitch(false);
    arenaOutcomeRef.current = null;
    setScreen('arena');
  };

  const handleLaunchCuratedChallenge = (ch: CuratedEchoChallengeDef) => {
    const rng = new SeededRng(0xcafe + ch.version);
    const enemies = ch.team.map((spec, idx) => {
      const m = createPokemonInstance({
        speciesId: spec.speciesId,
        level: spec.level,
        rng,
        customFormId: spec.customFormId,
        isBoss: idx === ch.team.length - 1,
        bossShields: idx === ch.team.length - 1 ? 2 : undefined,
      });
      if (spec.trait) applyExceptionalTrait(m, spec.trait, rng);
      return m;
    });
    const avgLvl = Math.max(45, Math.round(enemies.reduce((s, e) => s + e.level, 0) / enemies.length));
    const practiceParty = buildArenaPlayerParty(avgLvl);
    const isolated = createNewRun(
      [{ speciesId: practiceParty[0].speciesId, shiny: false, natureId: 'hardy', abilityId: practiceParty[0].abilityId, gender: 'M', passiveUnlocked: false }],
      'classic',
      0xcafe + ch.version
    );
    isolated.party = practiceParty;
    isolated.curatedChallengeId = ch.id;
    isolated.encounter = {
      type: 'trainer',
      trainerTitle: `CURATED v${ch.version}`,
      trainerName: ch.title,
      enemies,
      activeEnemyIndex: 0,
      canCatch: false,
      turnCount: 0,
    };
    isolated.phase = 'battle';
    isolated.wave = avgLvl;
    setShowHallOfFame(false);
    setArenaRun(isolated);
    setArenaEvents([]);
    setArenaForcedSwitch(false);
    arenaOutcomeRef.current = null;
    setScreen('arena');
  };

  const handleArenaBattleAction = (action: BattleAction) => {
    if (!arenaRun || arenaEvents.length > 0) return;
    const cloned = structuredClone(arenaRun);
    const result = resolveBattleTurn(cloned, action);
    setArenaRun(cloned);
    setArenaForcedSwitch(result.requiresForcedSwitch);
    arenaOutcomeRef.current = result.battleEnded;
    setArenaEvents(result.events);
  };

  const handleArenaTransform = (tType: TransformationType) => {
    if (!arenaRun || arenaEvents.length > 0) return;
    const cloned = structuredClone(arenaRun);
    const player = cloned.party[cloned.activePartyIndex];
    if (!player) return;
    const res = activateTransformation(cloned, player, tType, 'player');
    if (res.ok) {
      setArenaRun(cloned);
      setArenaEvents(res.events);
    }
  };

  const handleArenaEventsFinished = () => {
    setArenaEvents([]);
    const outcome = arenaOutcomeRef.current;
    arenaOutcomeRef.current = null;
    if (!outcome || !arenaRun) return;
    if (outcome === 'victory' && arenaRun.curatedChallengeId) {
      const ch = CURATED_ECHO_CHALLENGES.find((c) => c.id === arenaRun.curatedChallengeId);
      if (ch) {
        setMeta((prev) => {
          const done = prev.completedCuratedChallenges ?? [];
          if (done.includes(ch.id)) return prev;
          return {
            ...prev,
            completedCuratedChallenges: [...done, ch.id],
            vouchers: prev.vouchers + ch.rewardVouchers,
            metaShards: (prev.metaShards ?? 0) + ch.rewardShards,
          };
        });
      }
    }
    setArenaRun((cur) => (cur ? { ...cur, phase: outcome === 'victory' ? 'victory' : 'gameover' } : null));
  };

  const handleCancelEvolve = () => {
    if (!activeRun || activeRun.pendingEvolutions.length === 0) return;
    const cloned = structuredClone(activeRun);
    cloned.pendingEvolutions.shift();
    setActiveRun(cloned);
  };

  // Pending Full-Party Catch Replacement handlers (HYP-148)
  const handleReplaceCaughtMember = (replaceIdx: number) => {
    if (!activeRun || !activeRun.pendingCatch) return;
    const cloned = structuredClone(activeRun);
    resolvePendingCatch(cloned, replaceIdx);
    setActiveRun(cloned);
  };

  const handleDeclineCaughtMember = () => {
    if (!activeRun || !activeRun.pendingCatch) return;
    const cloned = structuredClone(activeRun);
    resolvePendingCatch(cloned, null);
    setActiveRun(cloned);
  };

  // Manual 2P Reconnect trigger (HYP-141)
  const handleRetryMpReconnect = () => {
    const roomCode = activeRun?.multiplayerRoomId ?? mpRoomRef.current?.roomCode;
    if (!roomCode) return;
    const role = activeRun?.multiplayerRole ?? mpRoleRef.current;
    const gName = mpGuestName ?? mpRoomRef.current?.players.guest?.name ?? 'Player 2';
    const tr = attachMpTransport(roomCode, role, role === 'guest' ? gName : undefined);
    setTimeout(() => {
      tr.send({ kind: 'RESYNC_REQUEST', role });
    }, 500);
    flashMpToast(`Reconnecting to Room ${roomCode}...`);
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
          onContinueRun={() => {
            if (activeRun && !activeRun.adventureMap) {
              const migrated = structuredClone(activeRun);
              const act = Math.max(1, Math.floor((migrated.wave - 1) / 10) + 1);
              migrated.adventureMap = generateAdventureMap(act, migrated.biomeId, migrated.seed);
              setActiveRun(migrated);
            }
            setScreen('run');
          }}
          onNewRun={() => {
            setDraftInitialMode('classic');
            setScreen('draft');
          }}
          onOpenGacha={() => setShowGacha(true)}
          onOpenPokedex={() => setShowPokedex(true)}
          onOpenBackup={() => setShowBackup(true)}
          onOpenGuide={() => setShowGuide(true)}
          onOpenMultiplayer={() => setShowMultiplayer(true)}
          onOpenAnimations={() => setShowAnimations(true)}
          onOpenHallOfFame={() => setShowHallOfFame(true)}
          onOpenMetaTree={() => setShowMetaTree(true)}
          onOpenPrivacy={() => setShowPrivacy(true)}
          onToggleMute={() => updateSettings({ muted: !meta.settings.muted })}
          onToggleHaptics={() => updateSettings({ haptics: !meta.settings.haptics })}
          onToggleLowHpBeep={() => updateSettings({ lowHpBeep: !meta.settings.lowHpBeep })}
          onToggleReducedMotion={() => updateSettings({ reducedMotion: !meta.settings.reducedMotion })}
        />
      )}

      {screen === 'draft' && (
        <StarterDraft
          meta={meta}
          initialMode={draftInitialMode}
          onUpdateMeta={setMeta}
          onStartRun={handleStartNewRun}
          onBack={() => setScreen('title')}
          coopPartnerDraft={coopPartnerDraft}
          onCoopDraftChange={(speciesIds, totalCost) => {
            mpTransportRef.current?.send({
              kind: 'COOP_DRAFT_SYNC',
              role: mpRoleRef.current,
              speciesIds,
              totalCost,
              ready: false,
            });
          }}
        />
      )}

      {/* Isolated Echo Arena & Curated Echo Challenge Screen (HYP-207, HYP-210, HYP-211) */}
      {screen === 'arena' && arenaRun && (
        arenaRun.phase === 'battle' ? (
          <BattleScreen
            run={arenaRun}
            meta={meta}
            pendingEvents={arenaEvents}
            requiresForcedSwitch={arenaForcedSwitch}
            onAction={handleArenaBattleAction}
            onTransform={handleArenaTransform}
            onEventsFinished={handleArenaEventsFinished}
            onToggleMute={() => updateSettings({ muted: !meta.settings.muted })}
            onToggleSpeed={() =>
              updateSettings({
                battleSpeed:
                  meta.settings.battleSpeed === 1 ? 2 : meta.settings.battleSpeed === 2 ? 3 : meta.settings.battleSpeed === 3 ? 4 : 1,
              })
            }
            onUpdateSettings={updateSettings}
            onOpenBackup={() => setShowBackup(true)}
            onReturnToTitle={() => {
              setArenaRun(null);
              setScreen('title');
            }}
          />
        ) : (
          <div className="h-[100dvh] w-full flex items-center justify-center p-4 bg-slate-950">
            <div className="w-full max-w-md bg-slate-900 pixel-panel rounded-xl p-6 text-center space-y-4">
              <Trophy className={`w-12 h-12 mx-auto ${arenaRun.phase === 'victory' ? 'text-amber-400' : 'text-rose-400'}`} />
              <h1 className="font-pixel-title text-lg text-white">
                {arenaRun.phase === 'victory' ? 'ECHO ARENA VICTORY!' : 'ECHO ARENA DEFEAT'}
              </h1>
              <p className="text-xs text-slate-300">
                Isolated practice complete. Your active run save and Hall of Fame records were not modified.
              </p>
              <button
                type="button"
                onClick={() => {
                  setArenaRun(null);
                  setScreen('title');
                  setShowHallOfFame(true);
                }}
                className="pixel-btn w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs rounded-lg py-2.5"
              >
                Return to Echo Arena
              </button>
            </div>
          </div>
        )
      )}

      {screen === 'run' && activeRun && (
        <>
          {activeRun.phase === 'map' && activeRun.adventureMap && (
            <AdventureMapScreen
              run={activeRun}
              partnerVoteNodeId={mpPartnerVoteNodeId}
              reducedMotion={Boolean(meta.settings.reducedMotion)}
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
                    meta.settings.battleSpeed === 1
                      ? 2
                      : meta.settings.battleSpeed === 2
                        ? 3
                        : meta.settings.battleSpeed === 3
                          ? 4
                          : 1,
                })
              }
              onUpdateSettings={updateSettings}
              onOpenBackup={() => setShowBackup(true)}
              onReturnToTitle={() => setScreen('title')}
            />
          )}

          {activeRun.phase === 'shop' && (
            <ShopScreen
              run={activeRun}
              hatchedNotices={hatchedNotices}
              reducedMotion={Boolean(meta.settings.reducedMotion)}
              onBuyShopItem={handleBuyShopItem}
              onClaimLoot={handleClaimLoot}
              onReroll={handleReroll}
              onTransferItem={handleTransferItem}
              onSelectLead={handleSelectLead}
              onUpgradeMove={handleUpgradeMove}
              onOpenForge={() => setShowEncyclopedia(true)}
              onSkipToNextWave={() => handleAdvanceWave()}
            />
          )}

          {(activeRun.phase === 'victory' || activeRun.phase === 'gameover') && (
            <div className="h-[100dvh] w-full flex items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-indigo-950/60 to-slate-950 overflow-y-auto">
              <div className="w-full max-w-lg fantasy-panel rounded-2xl p-6 text-center space-y-4">
                {activeRun.phase === 'victory' ? (
                  <>
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/20 border-2 border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.35)] mx-auto">
                      <Trophy className="w-9 h-9 text-amber-300" />
                    </div>
                    <div className="font-pixel text-[10px] text-amber-300 uppercase tracking-widest">
                      Hall of Fame Enshrinement
                    </div>
                    <h1 className="font-pixel-title text-xl text-amber-300">CHAMPION!</h1>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      You conquered all 200 Waves of{' '}
                      {activeRun.playerMode === 'coop' ? '2P Co-op Classic' : 'Classic Mode'}!
                      Your winning team has been enshrined in your Personal Hall of Fame (+5 Egg Vouchers!).
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowHallOfFame(true)}
                      className="pixel-btn w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-pixel text-xs rounded-lg border-2 border-indigo-300"
                    >
                      <Trophy className="w-4 h-4 text-amber-300" /> View Personal Hall of Fame
                    </button>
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

          {/* 2P Reconnect Recovery Banner (HYP-141: never silently downgrade a 2P run to solo!) */}
          {(activeRun.multiplayerRoomId || activeRun.playerMode === 'coop' || activeRun.playerMode === 'versus') &&
            (mpConnStatus === 'disconnected' || mpConnStatus === 'error') && (
              <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-md bg-amber-950/95 border-2 border-amber-400 text-amber-100 px-3.5 py-2.5 rounded-xl shadow-2xl flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-pixel text-[10px] text-amber-300 uppercase">
                    2P Session Reconnecting · Room {activeRun.multiplayerRoomId ?? mpRoom?.roomCode}
                  </div>
                  <div className="text-[11px] text-amber-100/90 truncate">
                    {mpStatusNote ?? 'Multiplayer progress preserved — reconnect to resume synced play.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRetryMpReconnect}
                  className="shrink-0 px-3 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-[10px]"
                >
                  Retry
                </button>
              </div>
            )}

          {/* Move Learn, Evolution (HYP-145), & Full-Party Catch Replacement (HYP-148) Modals */}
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
              key={`${activeEvo.pokemonUid}_${activeEvo.toSpeciesId}`}
              pokemon={activeEvoMon}
              pending={activeEvo}
              onConfirmEvolve={handleConfirmEvolve}
              onCancelEvolve={handleCancelEvolve}
            />
          )}
          {activeRun.pendingCatch && pendingEvents.length === 0 && !activeMoveLearn && !activeEvo && (
            <PartyReplacementModal
              caughtPokemon={activeRun.pendingCatch}
              party={activeRun.party}
              activePartyIndex={activeRun.activePartyIndex}
              onReplace={handleReplaceCaughtMember}
              onDecline={handleDeclineCaughtMember}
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
      {showHallOfFame && (
        <HallOfFameModal
          meta={meta}
          onClose={() => setShowHallOfFame(false)}
          onLaunchEchoArena={handleLaunchEchoArena}
          onLaunchCuratedChallenge={handleLaunchCuratedChallenge}
        />
      )}
      {showMetaTree && (
        <MetaProgressionModal meta={meta} onUpdateMeta={setMeta} onClose={() => setShowMetaTree(false)} />
      )}
      {showEncyclopedia && (
        <ItemEncyclopediaModal
          run={activeRun}
          onCraftRecipe={(partyIdx, recipeId) => {
            if (!activeRun) return { ok: false, message: 'Start a run to forge items.' };
            const cloned = structuredClone(activeRun);
            const res = craftForgeRecipe(cloned, partyIdx, recipeId);
            if (res.ok) setActiveRun(cloned);
            return res;
          }}
          onClose={() => setShowEncyclopedia(false)}
        />
      )}
      {showPrivacy && (
        <PrivacyAndTrustModal
          meta={meta}
          activeRun={activeRun}
          onEraseAllData={() => {
            handleLeaveMpRoom();
            clearAllLocalData();
            setMeta(createDefaultMetaSave());
            setActiveRun(null);
            setScreen('title');
          }}
          onClose={() => setShowPrivacy(false)}
        />
      )}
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

      {/* Persistent non-blocking version watermark (bottom-right across all screens) */}
      <div
        aria-label={`Roguemon version ${__APP_VERSION__}`}
        className="fixed bottom-[max(0.25rem,env(safe-area-inset-bottom))] right-[max(0.5rem,env(safe-area-inset-right))] z-30 pointer-events-none select-none font-pixel text-[9px] tracking-wider text-slate-300/75 bg-slate-950/65 border border-slate-700/50 rounded px-1.5 py-0.5 backdrop-blur-xs"
      >
        v{__APP_VERSION__}
      </div>
    </div>
  );
};

export default App;
