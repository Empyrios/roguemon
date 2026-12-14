import React, { useEffect, useRef, useState } from 'react';
import { Users, Swords, Copy, Check, X, Play, Wifi } from 'lucide-react';
import {
  createMultiplayerRoom,
  joinMultiplayerRoom,
  loadMultiplayerRoom,
  MultiplayerMode,
  MultiplayerRoomState,
  saveMultiplayerRoom,
} from '../engine/multiplayerEngine';
import { RoguemonTransport } from '../services/multiplayerTransport';
import { audio } from '../services/audio';

interface MultiplayerLobbyModalProps {
  onStartMultiplayerRun: (mode: MultiplayerMode, sharedSeed: number, roomCode: string) => void;
  onClose: () => void;
}

export const MultiplayerLobbyModal: React.FC<MultiplayerLobbyModalProps> = ({
  onStartMultiplayerRun,
  onClose,
}) => {
  const [mode, setMode] = useState<MultiplayerMode>('coop');
  const [playerName, setPlayerName] = useState('Trainer');
  const [joinCode, setJoinCode] = useState('');
  const [room, setRoom] = useState<MultiplayerRoomState | null>(() => loadMultiplayerRoom());
  const [role, setRole] = useState<'host' | 'guest'>('host');
  const [copied, setCopied] = useState(false);
  const [webrtcOffer, setWebrtcOffer] = useState('');
  const [webrtcInput, setWebrtcInput] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const transportRef = useRef<RoguemonTransport | null>(null);

  useEffect(() => {
    return () => {
      transportRef.current?.close();
    };
  }, []);

  const attachTransport = (code: string, myRole: 'host' | 'guest') => {
    transportRef.current?.close();
    const tr = new RoguemonTransport(code, (pkt) => {
      if (pkt.kind === 'SNAPSHOT') {
        setRoom(pkt.room);
        saveMultiplayerRoom(pkt.room);
      } else if (pkt.kind === 'JOIN_REQUEST' && myRole === 'host') {
        setRoom((cur) => {
          if (!cur) return cur;
          const updated = joinMultiplayerRoom(cur, pkt.guestName);
          saveMultiplayerRoom(updated);
          tr.send({ kind: 'SNAPSHOT', room: updated });
          setStatusNote(`${pkt.guestName} joined the lobby!`);
          return updated;
        });
      }
    });
    transportRef.current = tr;
    return tr;
  };

  const handleCreateRoom = () => {
    audio.playConfirm();
    const newRoom = createMultiplayerRoom(playerName, mode);
    setRoom(newRoom);
    setRole('host');
    saveMultiplayerRoom(newRoom);
    attachTransport(newRoom.roomCode, 'host');
    setStatusNote(`Private ${mode.toUpperCase()} room ${newRoom.roomCode} created!`);
  };

  const handleJoinByCode = () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) return;
    audio.playConfirm();
    setRole('guest');
    const tr = attachTransport(code, 'guest');
    tr.send({ kind: 'JOIN_REQUEST', guestName: playerName });
    setStatusNote(`Sent join request to room ${code}... (open Host tab or paste WebRTC offer below)`);
  };

  const handleGenerateOffer = async () => {
    if (!transportRef.current) return;
    const offer = await transportRef.current.createWebRtcOffer();
    setWebrtcOffer(offer);
    setStatusNote('WebRTC P2P Offer generated! Share it with your partner.');
  };

  const handleAcceptOfferOrAnswer = async () => {
    if (!webrtcInput.trim()) return;
    if (role === 'host') {
      await transportRef.current?.completeWebRtcAnswer(webrtcInput);
      setStatusNote('WebRTC P2P connection established!');
    } else {
      const tr = transportRef.current ?? attachTransport(joinCode || 'P2P', 'guest');
      const answer = await tr.acceptWebRtcOffer(webrtcInput);
      setWebrtcOffer(answer);
      setStatusNote('Generated WebRTC Answer! Send this back to the Host.');
    }
  };

  const copyText = async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-slate-900 pixel-panel rounded-xl p-4 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2.5">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            <h2 className="font-pixel text-base text-white">Online Co-op & Versus Roguelite</h2>
          </div>
          <button
            onClick={() => {
              audio.playCancel();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              audio.playBlip();
              setMode('coop');
            }}
            className={`p-3 rounded-lg border-2 text-left ${
              mode === 'coop' ? 'bg-emerald-950/60 border-emerald-400' : 'bg-slate-950 border-slate-700'
            }`}
          >
            <div className="font-pixel text-xs text-emerald-300 flex items-center gap-1.5">
              <Users className="w-4 h-4" /> 2P Online Co-op
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Double battles, shared Bosses, cooperative route voting & Pokémon trading!
            </p>
          </button>
          <button
            onClick={() => {
              audio.playBlip();
              setMode('versus');
            }}
            className={`p-3 rounded-lg border-2 text-left ${
              mode === 'versus' ? 'bg-rose-950/60 border-rose-400' : 'bg-slate-950 border-slate-700'
            }`}
          >
            <div className="font-pixel text-xs text-rose-300 flex items-center gap-1.5">
              <Swords className="w-4 h-4" /> Versus Roguelite
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Shared seed, independent builds, every-10-wave safe PvP checkpoints & anti-snowball catch-up!
            </p>
          </button>
        </div>

        {/* Name + Create / Join */}
        <div className="space-y-2">
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Your Trainer Name"
            className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              onClick={handleCreateRoom}
              className="pixel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs rounded border-2 border-amber-200"
            >
              Create Private Lobby
            </button>
            <div className="flex gap-1.5 min-w-0">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="6-CHAR CODE"
                maxLength={6}
                className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded px-2.5 text-xs font-pixel text-amber-300 uppercase"
              />
              <button
                onClick={handleJoinByCode}
                className="px-3 rounded bg-sky-600 hover:bg-sky-500 text-white font-pixel text-xs border border-sky-300 shrink-0"
              >
                Join
              </button>
            </div>
          </div>
        </div>

        {/* Active Room Panel */}
        {room && (
          <div className="bg-slate-950/90 border-2 border-sky-500/60 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-pixel text-sky-300 uppercase">
                  {room.mode.toUpperCase()} ROOM · SEED #{room.sharedSeed.toString(16).slice(0, 6).toUpperCase()}
                </div>
                <div className="font-pixel text-lg text-amber-300 tracking-widest">{room.roomCode}</div>
              </div>
              <button
                onClick={() => copyText(room.roomCode)}
                className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-pixel text-[10px] text-white flex items-center gap-1"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                Copy Code
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-900 border border-emerald-500/50 rounded p-2">
                <div className="font-pixel text-[10px] text-emerald-300">HOST</div>
                <div className="text-white font-semibold mt-0.5">{room.players.host.name}</div>
              </div>
              <div className="bg-slate-900 border border-slate-700 rounded p-2">
                <div className="font-pixel text-[10px] text-sky-300">GUEST</div>
                <div className="text-slate-300 mt-0.5">
                  {room.players.guest ? room.players.guest.name : 'Waiting for partner...'}
                </div>
              </div>
            </div>

            {/* Zero-Server Cross-Device WebRTC P2P Handshake */}
            <details className="text-xs bg-slate-900/80 border border-slate-800 rounded p-2">
              <summary className="cursor-pointer font-pixel text-[10px] text-slate-300 flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5 text-emerald-400" /> Cross-Device WebRTC P2P Pairing (Zero Server)
              </summary>
              <div className="mt-2 space-y-2">
                {role === 'host' && (
                  <button
                    onClick={handleGenerateOffer}
                    className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-pixel text-[10px] text-amber-300"
                  >
                    1. Generate P2P Offer Code
                  </button>
                )}
                {webrtcOffer && (
                  <textarea
                    readOnly
                    value={webrtcOffer}
                    rows={2}
                    onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-[10px] font-mono text-emerald-300"
                  />
                )}
                <textarea
                  value={webrtcInput}
                  onChange={(e) => setWebrtcInput(e.target.value)}
                  placeholder={role === 'host' ? 'Paste Guest Answer Code here...' : 'Paste Host Offer Code here...'}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-[10px] font-mono text-white"
                />
                <button
                  onClick={handleAcceptOfferOrAnswer}
                  className="w-full py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-pixel text-[10px]"
                >
                  Connect P2P
                </button>
              </div>
            </details>

            <button
              onClick={() => {
                audio.playConfirm();
                onStartMultiplayerRun(room.mode, room.sharedSeed, room.roomCode);
              }}
              className="pixel-btn w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-sky-400 hover:brightness-110 text-slate-950 font-pixel text-xs rounded-lg border-2 border-emerald-200"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              LAUNCH {room.mode.toUpperCase()} DRAFT (SHARED SEED)
            </button>
          </div>
        )}

        {statusNote && (
          <div className="text-xs text-amber-200 bg-amber-950/60 border border-amber-500/40 rounded px-3 py-2">
            {statusNote}
          </div>
        )}
      </div>
    </div>
  );
};
