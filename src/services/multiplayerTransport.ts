// Rock-Solid Zero-Cost Cross-Device 2P Multiplayer Transport:
// Uses Trystero over redundant public MQTT-WSS relays to automatically establish
// direct WebRTC DataChannels using ONLY the 6-character Room Code (no single point of failure!),
// plus BroadcastChannel for instant same-device multi-tab sync.

import { joinRoom, Room } from 'trystero';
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

const APP_ID = 'roguemon-empyrios-p2p-v23';

export class RoguemonTransport {
  private channel: BroadcastChannel | null = null;
  private room: Room | null = null;
  private sendPacketFn: ((data: string) => void) | null = null;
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

    // 2. Trystero multi-relay WebRTC room (zero-server, redundant MQTT-WSS relays)
    try {
      this.onStatus(
        role === 'host' ? 'waiting' : 'connecting',
        role === 'host'
          ? `Room ${cleanCode} is LIVE! Share code ${cleanCode} with Player 2.`
          : `Searching for room ${cleanCode}...`
      );

      const room = joinRoom(
        {
          appId: APP_ID,
          rtcConfig: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' },
              { urls: 'stun:stun.cloudflare.com:3478' },
            ],
          },
        },
        cleanCode
      );
      this.room = room;

      const pktAction = room.makeAction<string>('pkt');
      this.sendPacketFn = (jsonStr: string) => {
        pktAction.send(jsonStr).catch(() => {});
      };

      pktAction.onMessage((raw: string) => {
        try {
          const parsed = JSON.parse(raw) as TransportPacket;
          if (parsed && typeof parsed === 'object' && 'kind' in parsed) {
            this.onPacket(parsed);
          }
        } catch {
          // ignore malformed packet
        }
      });

      room.onPeerJoin(() => {
        if (role === 'host') {
          this.onStatus('connected', 'Player 2 connected! Waiting for join request...');
        } else {
          this.onStatus('connected', `Connected to ${cleanCode}! Waiting for Host to click Accept...`);
          this.send({ kind: 'JOIN_REQUEST', guestName: guestName?.trim() || 'Player 2' });
        }
      });

      room.onPeerLeave(() => {
        this.onStatus(
          role === 'host' ? 'waiting' : 'disconnected',
          role === 'host' ? `Player 2 left. Room ${cleanCode} is still open.` : 'Host disconnected.'
        );
      });
    } catch (err) {
      this.onStatus('error', `P2P error: ${(err as Error).message}`);
    }
  }

  public send(pkt: TransportPacket): void {
    try {
      this.channel?.postMessage(pkt);
    } catch {
      // ignore
    }
    if (this.sendPacketFn) {
      this.sendPacketFn(JSON.stringify(pkt));
    }
  }

  public close(): void {
    try {
      this.channel?.close();
    } catch {
      // ignore
    }
    try {
      this.room?.leave();
    } catch {
      // ignore
    }
    this.room = null;
    this.sendPacketFn = null;
  }
}
