// Zero-Cost Cross-Device 2P Multiplayer Transport:
// Uses PeerJS (free public WebRTC signaling) so 6-character Room Codes work automatically
// across any two devices (Windows <-> Android <-> Friend's PC) with ZERO manual copy-paste,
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

export class RoguemonTransport {
  private channel: BroadcastChannel | null = null;
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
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

  private initPeer(cleanCode: string, role: 'host' | 'guest', guestName?: string): void {
    try {
      const targetPeerId = `${PEER_PREFIX}${cleanCode}`;
      this.onStatus('connecting', role === 'host' ? 'Opening online room...' : `Connecting to ${cleanCode}...`);

      this.peer = role === 'host' ? new Peer(targetPeerId) : new Peer();

      this.peer.on('open', () => {
        if (role === 'host') {
          this.onStatus('waiting', `Room ${cleanCode} is ONLINE! Waiting for Player 2...`);
        } else {
          // Guest immediately connects to Host's 6-char peer ID
          const dc = this.peer!.connect(targetPeerId, { reliable: true });
          this.bindConnection(dc, () => {
            this.onStatus('connected', `Connected to room ${cleanCode}! Waiting for Host to accept...`);
            this.send({ kind: 'JOIN_REQUEST', guestName: guestName?.trim() || 'Player 2' });
          });
        }
      });

      if (role === 'host') {
        this.peer.on('connection', (incoming) => {
          this.bindConnection(incoming, () => {
            this.onStatus('connected', 'Player 2 connected over WebRTC!');
          });
        });
      }

      this.peer.on('error', (err) => {
        const msg = err?.type === 'peer-unavailable'
          ? `Room ${cleanCode} not found — make sure Host created the room first!`
          : err?.type === 'unavailable-id'
            ? `Room ${cleanCode} is already open in another tab.`
            : `Network warning: ${err?.message || err?.type || 'Could not reach signaling server'}`;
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
      this.onStatus('disconnected', 'Partner disconnected.');
    });
    dc.on('error', (err) => {
      this.onStatus('error', `Connection error: ${err?.message || 'lost peer'}`);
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
