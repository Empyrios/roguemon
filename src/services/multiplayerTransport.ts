// Zero-cost Peer-to-Peer Multiplayer Transport:
// 1. BroadcastChannel for instant multi-tab / same-device sync via Room Invite Code
// 2. Native WebRTC DataChannel (serverless copyable Offer/Answer SDP) for cross-device online play with ZERO backend!

import { MultiplayerRoomState } from '../engine/multiplayerEngine';

export type TransportPacket =
  | { kind: 'SNAPSHOT'; room: MultiplayerRoomState }
  | { kind: 'JOIN_REQUEST'; guestName: string }
  | { kind: 'READY_TOGGLE'; role: 'host' | 'guest'; ready: boolean }
  | { kind: 'ROUTE_VOTE'; role: 'host' | 'guest'; nodeId: string }
  | { kind: 'HEARTBEAT'; role: 'host' | 'guest'; ts: number };

export class RoguemonTransport {
  private channel: BroadcastChannel | null = null;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private onPacket: (pkt: TransportPacket) => void;

  constructor(roomCode: string, onPacket: (pkt: TransportPacket) => void) {
    this.onPacket = onPacket;
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(`roguemon_room_${roomCode.toUpperCase()}`);
      this.channel.onmessage = (ev) => {
        if (ev.data && typeof ev.data === 'object' && 'kind' in ev.data) {
          this.onPacket(ev.data as TransportPacket);
        }
      };
    }
  }

  public send(pkt: TransportPacket): void {
    try {
      this.channel?.postMessage(pkt);
    } catch {
      // ignore
    }
    if (this.dc && this.dc.readyState === 'open') {
      try {
        this.dc.send(JSON.stringify(pkt));
      } catch {
        // ignore
      }
    }
  }

  /** Host creates a copyable WebRTC Offer SDP string for cross-device P2P */
  public async createWebRtcOffer(): Promise<string> {
    this.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    this.dc = this.pc.createDataChannel('roguemon');
    this.dc.onmessage = (ev) => {
      try {
        this.onPacket(JSON.parse(ev.data) as TransportPacket);
      } catch {
        // ignore
      }
    };
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    await this.waitForIceGathering(this.pc);
    return btoa(JSON.stringify(this.pc.localDescription));
  }

  /** Guest accepts Host's Offer string and generates a copyable Answer string */
  public async acceptWebRtcOffer(encodedOffer: string): Promise<string> {
    this.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    this.pc.ondatachannel = (ev) => {
      this.dc = ev.channel;
      this.dc.onmessage = (msg) => {
        try {
          this.onPacket(JSON.parse(msg.data) as TransportPacket);
        } catch {
          // ignore
        }
      };
    };
    const offerDesc = JSON.parse(atob(encodedOffer.trim())) as RTCSessionDescriptionInit;
    await this.pc.setRemoteDescription(offerDesc);
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    await this.waitForIceGathering(this.pc);
    return btoa(JSON.stringify(this.pc.localDescription));
  }

  /** Host completes handshake with Guest's Answer string */
  public async completeWebRtcAnswer(encodedAnswer: string): Promise<void> {
    if (!this.pc) return;
    const answerDesc = JSON.parse(atob(encodedAnswer.trim())) as RTCSessionDescriptionInit;
    await this.pc.setRemoteDescription(answerDesc);
  }

  private waitForIceGathering(pc: RTCPeerConnection): Promise<void> {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === 'complete') {
        resolve();
        return;
      }
      const timeout = setTimeout(resolve, 2200);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timeout);
          resolve();
        }
      };
    });
  }

  public close(): void {
    this.channel?.close();
    this.dc?.close();
    this.pc?.close();
  }
}
