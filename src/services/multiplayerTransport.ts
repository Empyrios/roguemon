// Rock-Solid Zero-Cost Cross-Device 2P Multiplayer Transport (v2.4 WSS):
// Uses MQTT over standard HTTPS WebSockets (wss://broker.emqx.io:8084/mqtt with HiveMQ fallback)
// so 6-character Room Codes work 100% reliably across ANY two devices (Windows, Android, 4G/5G, Wi-Fi)
// with ZERO WebRTC NAT/firewall issues!

import mqtt, { MqttClient } from 'mqtt';
import { MultiplayerMode, MultiplayerRoomState } from '../engine/multiplayerEngine';

export type TransportPacket =
  | { kind: 'SNAPSHOT'; room: MultiplayerRoomState }
  | { kind: 'JOIN_REQUEST'; guestName: string }
  | { kind: 'JOIN_DECLINED'; reason: string }
  | { kind: 'READY_TOGGLE'; role: 'host' | 'guest'; ready: boolean }
  | { kind: 'LAUNCH_RUN'; mode: MultiplayerMode; sharedSeed: number; roomCode: string }
  | { kind: 'ROUTE_VOTE'; role: 'host' | 'guest'; nodeId: string }
  | { kind: 'HEARTBEAT'; role: 'host' | 'guest'; ts: number };

export type ConnectionStatus = 'connecting' | 'waiting' | 'connected' | 'error' | 'disconnected';

interface WireEnvelope {
  senderId: string;
  pkt: TransportPacket;
}

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

export class RoguemonTransport {
  private senderId: string;
  private topic: string;
  private channel: BroadcastChannel | null = null;
  private client: MqttClient | null = null;
  private retryTimer: number | null = null;
  private joined = false;
  private closed = false;
  private onPacket: (pkt: TransportPacket) => void;
  private onStatus: (status: ConnectionStatus, detail?: string) => void;

  constructor(
    roomCode: string,
    role: 'host' | 'guest',
    onPacket: (pkt: TransportPacket) => void,
    onStatus: (status: ConnectionStatus, detail?: string) => void,
    guestName?: string
  ) {
    this.senderId = `${role}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const cleanCode = roomCode.trim().toUpperCase();
    this.topic = `roguemon/empyrios/v24/${cleanCode}`;
    this.onPacket = onPacket;
    this.onStatus = onStatus;

    // 1. BroadcastChannel for instant same-device multi-tab sync
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(`roguemon_room_${cleanCode}`);
      this.channel.onmessage = (ev) => {
        if (ev.data && typeof ev.data === 'object' && 'senderId' in ev.data) {
          const env = ev.data as WireEnvelope;
          if (env.senderId !== this.senderId) {
            this.handleIncoming(env.pkt);
          }
        }
      };
    }

    // 2. Connect over HTTPS WebSocket (MQTT-WSS) — bypasses all NATs & mobile firewalls!
    this.connectBroker(0, cleanCode, role, guestName);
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

  private connectBroker(
    brokerIdx: number,
    cleanCode: string,
    role: 'host' | 'guest',
    guestName?: string
  ): void {
    if (this.closed) return;
    const brokerUrl = BROKERS[brokerIdx % BROKERS.length];
    this.onStatus(
      'connecting',
      role === 'host'
        ? `Opening online room ${cleanCode}...`
        : `Connecting to room ${cleanCode}...`
    );

    const client = mqtt.connect(brokerUrl, {
      clientId: `rg_${this.senderId}`,
      connectTimeout: 6000,
      reconnectPeriod: 3000,
      clean: true,
    });
    this.client = client;

    client.on('connect', () => {
      if (this.closed) return;
      client.subscribe(this.topic, { qos: 0 }, (err) => {
        if (err) {
          this.onStatus('error', `Subscribe failed: ${err.message}`);
          return;
        }
        if (role === 'host') {
          this.onStatus('waiting', `Room ${cleanCode} is ONLINE! Share code ${cleanCode} with Player 2.`);
        } else {
          this.onStatus('connected', `Connected to ${cleanCode}! Sending join request to Host...`);
          const req: TransportPacket = { kind: 'JOIN_REQUEST', guestName: guestName?.trim() || 'Player 2' };
          this.send(req);
          // Retry JOIN_REQUEST every 2.5s until Host clicks Accept (handles Host/Guest timing cleanly)
          this.clearRetry();
          this.retryTimer = window.setInterval(() => {
            if (!this.joined && !this.closed) {
              this.send(req);
            } else {
              this.clearRetry();
            }
          }, 2500);
        }
      });
    });

    client.on('message', (_topic, payload) => {
      try {
        const env = JSON.parse(payload.toString()) as WireEnvelope;
        if (env && env.senderId !== this.senderId && env.pkt) {
          this.handleIncoming(env.pkt);
        }
      } catch {
        // ignore malformed packet
      }
    });

    client.on('error', () => {
      if (brokerIdx + 1 < BROKERS.length && !this.closed) {
        client.end(true);
        this.connectBroker(brokerIdx + 1, cleanCode, role, guestName);
      } else {
        this.onStatus('error', 'Could not reach online relay. Check internet connection & retry.');
      }
    });
  }

  public send(pkt: TransportPacket): void {
    const env: WireEnvelope = { senderId: this.senderId, pkt };
    try {
      this.channel?.postMessage(env);
    } catch {
      // ignore
    }
    if (this.client && this.client.connected) {
      try {
        this.client.publish(this.topic, JSON.stringify(env), { qos: 0 });
      } catch {
        // ignore
      }
    }
  }

  public close(): void {
    this.closed = true;
    this.clearRetry();
    try {
      this.channel?.close();
    } catch {
      // ignore
    }
    try {
      this.client?.end(true);
    } catch {
      // ignore
    }
    this.client = null;
  }
}
