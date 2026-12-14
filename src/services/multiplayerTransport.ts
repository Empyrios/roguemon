// Zero-Cost Cross-Device 2P Multiplayer Transport:
// Uses PeerJS (free public WebRTC signaling) with JSON serialization + multi-STUN ICE config
// so 6-character Room Codes work automatically across any two devices (Windows <-> Android),
// plus BroadcastChannel for instant same-device multi-tab support.

import Peer, { DataConnection } from 'peerjs';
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

const PEER_PREFIX = 'roguemon-room-';

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

export class RoguemonTransport {
  private channel: BroadcastChannel | null = null;
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private connectTimer: number | null = null;
  private onPacket: (pkt: TransportPacket) => void;
  private onStatus: (status: ConnectionStatus, detail?: string) => void;

  constructor(
    roomCode: string,
    role: 'host' | 'guest',
    onPacket: (pkt: TransportPacket) => void,
    onStatus: (status: ConnectionStatus, detail?: string) => void,
    guestName?: string
  ) {
    this.onPacket = onPacket;
    this.onStatus = onStatus;
    const cleanCode = roomCode.trim().toUpperCase();

    // 1. BroadcastChannel for instant same-device multi-tab sync
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(`roguemon_room_${cleanCode}`);
      this.channel.onmessage = (ev) => {
        if (ev.data && typeof ev.data === 'object' && 'kind' in ev.data) {
          this.onPacket(ev.data as TransportPacket);
        }
      };
    }

    // 2. PeerJS automatic WebRTC P2P signaling over 6-char room code
    this.initPeer(cleanCode, role, guestName);
  }

  private clearTimer(): void {
    if (this.connectTimer !== null) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
  }

  private initPeer(cleanCode: string, role: 'host' | 'guest', guestName?: string): void {
    try {
      const targetPeerId = `${PEER_PREFIX}${cleanCode}`;
      this.onStatus('connecting', role === 'host' ? 'Opening online room...' : `Connecting to ${cleanCode}...`);

      const opts = {
        debug: 0,
        config: ICE_CONFIG,
      };

      this.peer = role === 'host' ? new Peer(targetPeerId, opts) : new Peer(opts);

      this.peer.on('open', () => {
        if (role === 'host') {
          this.onStatus('waiting', `Room ${cleanCode} is ONLINE! Share code ${cleanCode} with Player 2.`);
        } else {
          // Guest immediately connects to Host's 6-char peer ID using JSON serialization (Safari/Android safe)
          const dc = this.peer!.connect(targetPeerId, { reliable: true, serialization: 'json' });
          this.connectTimer = window.setTimeout(() => {
            if (!this.conn || !this.conn.open) {
              this.onStatus(
                'error',
                `Could not reach Host ${cleanCode}. Make sure Host refreshed to v2.2 and sees "Room ${cleanCode} is ONLINE!"`
              );
            }
          }, 10000);

          this.bindConnection(dc, () => {
            this.clearTimer();
            this.onStatus('connected', `Connected to ${cleanCode}! Waiting for Host to click Accept...`);
            this.send({ kind: 'JOIN_REQUEST', guestName: guestName?.trim() || 'Player 2' });
          });
        }
      });

      if (role === 'host') {
        this.peer.on('connection', (incoming) => {
          this.bindConnection(incoming, () => {
            this.onStatus('connected', 'Player 2 connected! Check the Accept banner above.');
          });
        });
      }

      this.peer.on('error', (err) => {
        this.clearTimer();
        const msg =
          err?.type === 'peer-unavailable'
            ? `Room ${cleanCode} is not open yet — ask Host to create the room first and verify both players refreshed to v2.2!`
            : err?.type === 'unavailable-id'
              ? `Room ${cleanCode} is already open in another tab.`
              : `Connection error (${err?.type || 'network'}): ${err?.message || 'Try refreshing both browsers.'}`;
        this.onStatus('error', msg);
      });

      this.peer.on('disconnected', () => {
        this.onStatus('disconnected', 'Signaling disconnected — attempting reconnect...');
        try {
          this.peer?.reconnect();
        } catch {
          // ignore
        }
      });
    } catch (e) {
      this.onStatus('error', `WebRTC init error: ${(e as Error).message}`);
    }
  }

  private bindConnection(dc: DataConnection, onOpen: () => void): void {
    this.conn = dc;
    dc.on('open', onOpen);
    dc.on('data', (raw) => {
      if (raw && typeof raw === 'object' && 'kind' in (raw as Record<string, unknown>)) {
        this.onPacket(raw as TransportPacket);
      }
    });
    dc.on('close', () => {
      this.clearTimer();
      this.onStatus('disconnected', 'Partner disconnected.');
    });
    dc.on('error', (err) => {
      this.clearTimer();
      this.onStatus('error', `Data channel error: ${err?.message || 'lost peer'}`);
    });
  }

  public send(pkt: TransportPacket): void {
    try {
      this.channel?.postMessage(pkt);
    } catch {
      // ignore
    }
    if (this.conn && this.conn.open) {
      try {
        this.conn.send(pkt);
      } catch {
        // ignore
      }
    }
  }

  public close(): void {
    this.clearTimer();
    try {
      this.channel?.close();
    } catch {
      // ignore
    }
    try {
      this.conn?.close();
    } catch {
      // ignore
    }
    try {
      this.peer?.destroy();
    } catch {
      // ignore
    }
  }
}
