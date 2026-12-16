// Persistent Cross-Device 2P Multiplayer Transport (v3.0 LIVE):
// Uses MQTT over standard HTTPS WebSockets (wss://broker.emqx.io:8084/mqtt with HiveMQ failover)
// plus BroadcastChannel for instant same-device multi-tab sync.
// Features packet deduplication, explicit connect-timeout failover, QoS 1 control delivery,
// and automatic heartbeats so Host & Guest stay synced from Lobby through the entire run.

import mqtt, { MqttClient } from 'mqtt';
import { PokemonInstance } from '../types/pokemon';
import { MAX_PACKET_BYTES, sanitizeDisplayText, stripDangerousKeys } from './saveValidator';
import {
  CoopBattleState,
  CoopTurnAction,
  MultiplayerMode,
  MultiplayerRoomState,
} from '../engine/multiplayerEngine';

export interface PlayerSyncPayload {
  role: 'host' | 'guest';
  name: string;
  wave: number;
  phase: string;
  gold: number;
  biomeId: string;
  party: PokemonInstance[];
  activeIndex: number;
}

export interface TradeOfferPayload {
  offerId: string;
  fromRole: 'host' | 'guest';
  fromName: string;
  offerPartyIndex: number;
  requestPartyIndex: number;
}

export interface PvpResultPayload {
  checkpointWave: number;
  winnerRole: 'host' | 'guest';
  winnerName: string;
  loserName: string;
  log: string[];
  hostWins: number;
  guestWins: number;
}

export type TransportPacket =
  | { kind: 'SNAPSHOT'; room: MultiplayerRoomState }
  | { kind: 'RESYNC_REQUEST'; role: 'host' | 'guest' }
  | { kind: 'JOIN_REQUEST'; guestName: string }
  | { kind: 'JOIN_DECLINED'; reason: string }
  | { kind: 'READY_TOGGLE'; role: 'host' | 'guest'; ready: boolean }
  | { kind: 'LAUNCH_RUN'; mode: MultiplayerMode; coopSubMode?: 'classic' | 'endless'; sharedSeed: number; roomCode: string }
  | { kind: 'RUN_VICTORY'; wave: number; roomCode: string }
  | { kind: 'PLAYER_STATE'; payload: PlayerSyncPayload }
  | { kind: 'ROUTE_VOTE'; role: 'host' | 'guest'; nodeId: string; nodeLabel: string }
  | { kind: 'TRADE_OFFER'; offer: TradeOfferPayload }
  | { kind: 'TRADE_RESPONSE'; offerId: string; accepted: boolean; hostPartyIndex: number; guestPartyIndex: number }
  | { kind: 'PVP_CHALLENGE'; fromRole: 'host' | 'guest'; checkpointWave: number }
  | { kind: 'PVP_RESULT'; result: PvpResultPayload }
  | { kind: 'COOP_BATTLE_START'; battle: CoopBattleState }
  | { kind: 'COOP_ACTION_SUBMIT'; role: 'host' | 'guest'; turn: number; action: CoopTurnAction }
  | { kind: 'COOP_TURN_RESULT'; battle: CoopBattleState }
  | { kind: 'COOP_DRAFT_SYNC'; role: 'host' | 'guest'; speciesIds: number[]; totalCost: number; ready: boolean }
  | { kind: 'ASYMMETRIC_ROLE_ASSIGN'; hostRole: 'vanguard' | 'tactician'; guestRole: 'vanguard' | 'tactician' }
  | { kind: 'VERSUS_ELIMINATED'; role: 'host' | 'guest'; waveReached: number }
  | { kind: 'CHAT_PING'; fromRole: 'host' | 'guest'; fromName: string; text: string }
  | { kind: 'HEARTBEAT'; role: 'host' | 'guest'; ts: number };

export type ConnectionStatus = 'connecting' | 'waiting' | 'connected' | 'error' | 'disconnected';

interface WireEnvelope {
  id: string;
  senderId: string;
  pkt: TransportPacket;
}

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const CONNECT_FAILOVER_MS = 6500;
const HEARTBEAT_INTERVAL_MS = 4000;
const JOIN_RETRY_INTERVAL_MS = 2200;

export class RoguemonTransport {
  public readonly roomCode: string;
  public readonly role: 'host' | 'guest';
  private senderId: string;
  private topic: string;
  private channel: BroadcastChannel | null = null;
  private client: MqttClient | null = null;
  private retryTimer: ReturnType<typeof setInterval> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private failoverTimer: ReturnType<typeof setTimeout> | null = null;
  private seenIds: string[] = [];
  private seenSet = new Set<string>();
  private pktSeq = 0;
  private rxWindowStart = 0;
  private rxWindowCount = 0;
  private joined = false;
  private closed = false;
  private activeBrokerUrl: string | null = null;
  private onPacket: (pkt: TransportPacket) => void;
  private onStatus: (status: ConnectionStatus, detail?: string) => void;

  constructor(
    roomCode: string,
    role: 'host' | 'guest',
    onPacket: (pkt: TransportPacket) => void,
    onStatus: (status: ConnectionStatus, detail?: string) => void,
    guestName?: string
  ) {
    this.roomCode = roomCode.trim().toUpperCase();
    this.role = role;
    this.senderId = `${role}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    this.topic = `roguemon/empyrios/v30/${this.roomCode}`;
    this.onPacket = onPacket;
    this.onStatus = onStatus;

    // 1. BroadcastChannel for instant same-device multi-tab sync
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(`roguemon_room_v30_${this.roomCode}`);
      this.channel.onmessage = (ev) => {
        if (ev.data && typeof ev.data === 'object' && 'senderId' in ev.data) {
          this.handleEnvelope(ev.data as WireEnvelope);
        }
      };
    }

    // 2. Connect over HTTPS WebSocket (MQTT-WSS) with automatic broker failover
    this.connectBroker(0, guestName);

    // 3. Start periodic heartbeat for live partner presence
    this.heartbeatTimer = setInterval(() => {
      if (!this.closed) {
        this.send({ kind: 'HEARTBEAT', role: this.role, ts: Date.now() });
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  public getBrokerUrl(): string | null {
    return this.activeBrokerUrl;
  }

  private handleEnvelope(env: WireEnvelope): void {
    if (this.closed || !env || env.senderId === this.senderId || !env.pkt || typeof env.pkt !== 'object') return;
    // Rate limit incoming remote packets (max 30/sec) to harden public relay boundary (HYP-279)
    const now = Date.now();
    if (now - this.rxWindowStart > 1000) {
      this.rxWindowStart = now;
      this.rxWindowCount = 0;
    }
    this.rxWindowCount += 1;
    if (this.rxWindowCount > 30) return;

    if (env.id) {
      if (this.seenSet.has(env.id)) return;
      this.seenSet.add(env.id);
      this.seenIds.push(env.id);
      if (this.seenIds.length > 200) {
        const oldest = this.seenIds.shift();
        if (oldest) this.seenSet.delete(oldest);
      }
    }
    const cleanPkt = stripDangerousKeys(env.pkt);
    if (cleanPkt.kind === 'CHAT_PING') {
      cleanPkt.fromName = sanitizeDisplayText(cleanPkt.fromName, 20, 'Partner');
      cleanPkt.text = sanitizeDisplayText(cleanPkt.text, 80, '');
    } else if (cleanPkt.kind === 'JOIN_REQUEST') {
      cleanPkt.guestName = sanitizeDisplayText(cleanPkt.guestName, 20, 'Player 2');
    }
    this.handleIncoming(cleanPkt);
  }

  private handleIncoming(pkt: TransportPacket): void {
    if (pkt.kind === 'SNAPSHOT' || pkt.kind === 'JOIN_DECLINED') {
      this.joined = true;
      this.clearRetry();
    }
    this.onPacket(pkt);
  }

  private clearRetry(): void {
    if (this.retryTimer !== null) {
      clearInterval(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private clearFailover(): void {
    if (this.failoverTimer !== null) {
      clearTimeout(this.failoverTimer);
      this.failoverTimer = null;
    }
  }

  private startGuestJoinLoop(guestName?: string): void {
    const req: TransportPacket = { kind: 'JOIN_REQUEST', guestName: guestName?.trim() || 'Player 2' };
    this.send(req);
    this.clearRetry();
    this.retryTimer = setInterval(() => {
      if (!this.joined && !this.closed) {
        this.send(req);
      } else {
        this.clearRetry();
      }
    }, JOIN_RETRY_INTERVAL_MS);
  }

  private connectBroker(brokerIdx: number, guestName?: string): void {
    if (this.closed) return;
    this.clearFailover();

    const brokerUrl = BROKERS[brokerIdx % BROKERS.length];
    this.onStatus(
      'connecting',
      this.role === 'host'
        ? `Opening online room ${this.roomCode}...`
        : `Connecting to room ${this.roomCode}...`
    );

    let settled = false;
    const client = mqtt.connect(brokerUrl, {
      clientId: `rg3_${this.senderId}_${brokerIdx}`,
      connectTimeout: CONNECT_FAILOVER_MS - 500,
      reconnectPeriod: 3500,
      clean: true,
    });
    this.client = client;

    const tryNextBroker = (reason: string) => {
      if (settled || this.closed) return;
      settled = true;
      this.clearFailover();
      try {
        client.removeAllListeners();
        client.end(true);
      } catch {
        // ignore
      }
      if (brokerIdx + 1 < BROKERS.length) {
        this.connectBroker(brokerIdx + 1, guestName);
      } else {
        // Even if external WSS brokers are blocked/offline, BroadcastChannel still works locally!
        this.onStatus(
          this.role === 'host' ? 'waiting' : 'error',
          this.role === 'host'
            ? `Local-tab mode active (${reason}). Online relay unreachable.`
            : `Online relay unreachable (${reason}). Same-device tabs still sync.`
        );
        if (this.role === 'guest') {
          this.startGuestJoinLoop(guestName);
        }
      }
    };

    // Failover if initial connection hangs without emitting 'error'
    this.failoverTimer = setTimeout(() => {
      tryNextBroker('connection timeout');
    }, CONNECT_FAILOVER_MS);

    client.on('connect', () => {
      if (this.closed) return;
      settled = true;
      this.clearFailover();
      this.activeBrokerUrl = brokerUrl;

      client.subscribe(this.topic, { qos: 1 }, (err) => {
        if (err) {
          this.onStatus('error', `Subscribe failed: ${err.message}`);
          return;
        }
        if (this.role === 'host') {
          this.onStatus('waiting', `Room ${this.roomCode} is ONLINE! Share code ${this.roomCode} with Player 2.`);
        } else {
          this.onStatus('connected', `Connected to ${this.roomCode}! Sending join request to Host...`);
          this.startGuestJoinLoop(guestName);
        }
      });
    });

    client.on('message', (_topic, payload) => {
      try {
        if (!payload || payload.length > MAX_PACKET_BYTES) return;
        const env = JSON.parse(payload.toString()) as WireEnvelope;
        this.handleEnvelope(env);
      } catch {
        // ignore malformed packet
      }
    });

    client.on('error', (err) => {
      if (!settled) {
        tryNextBroker(err?.message || 'relay error');
      }
    });
  }

  public send(pkt: TransportPacket): void {
    if (this.closed) return;
    const env: WireEnvelope = {
      id: `${this.senderId}_${++this.pktSeq}`,
      senderId: this.senderId,
      pkt,
    };
    try {
      this.channel?.postMessage(env);
    } catch {
      // ignore
    }
    if (this.client && this.client.connected) {
      const qos = pkt.kind === 'HEARTBEAT' ? 0 : 1;
      try {
        this.client.publish(this.topic, JSON.stringify(env), { qos });
      } catch {
        // ignore
      }
    }
  }

  public close(): void {
    this.closed = true;
    this.clearRetry();
    this.clearFailover();
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    try {
      this.channel?.close();
    } catch {
      // ignore
    }
    try {
      this.client?.removeAllListeners();
      this.client?.end(true);
    } catch {
      // ignore
    }
    this.client = null;
    this.activeBrokerUrl = null;
  }
}
