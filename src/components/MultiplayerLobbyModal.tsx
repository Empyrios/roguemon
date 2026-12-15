import React, { useState } from 'react';
import { Users, Swords, Copy, Check, X, Play, Wifi, UserCheck, UserX, Loader2, LogOut } from 'lucide-react';
import { MultiplayerMode, MultiplayerRoomState } from '../engine/multiplayerEngine';
import { ConnectionStatus } from '../services/multiplayerTransport';
import { audio } from '../services/audio';

interface MultiplayerLobbyModalProps {
  room: MultiplayerRoomState | null;
  role: 'host' | 'guest';
  connStatus: ConnectionStatus;
  statusNote: string | null;
  pendingJoinGuest: string | null;
  onCreateRoom: (playerName: string, mode: MultiplayerMode) => void;
  onJoinRoom: (code: string, playerName: string) => void;
  onAcceptGuest: () => void;
  onDeclineGuest: () => void;
  onToggleGuestReady: () => void;
  onHostLaunch: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const MultiplayerLobbyModal: React.FC<MultiplayerLobbyModalProps> = ({
  room,
  role,
  connStatus,
  statusNote,
  pendingJoinGuest,
  onCreateRoom,
  onJoinRoom,
  onAcceptGuest,
  onDeclineGuest,
  onToggleGuestReady,
  onHostLaunch,
  onLeaveRoom,
  onClose,
}) => {
  const [mode, setMode] = useState<MultiplayerMode>(room?.mode ?? 'coop');
  const [playerName, setPlayerName] = useState(
    room ? (role === 'host' ? room.players.host.name : room.players.guest?.name ?? 'Trainer') : 'Trainer'
  );
  const [joinCode, setJoinCode] = useState(room?.roomCode ?? '');
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleCreate = () => {
    setLocalError(null);
    audio.playConfirm();
    onCreateRoom(playerName, mode);
  };

  const handleJoin = () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      audio.playCancel();
      setLocalError('Enter the 6-character room code from the Host.');
      return;
    }
    setLocalError(null);
    audio.playConfirm();
    onJoinRoom(code, playerName);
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

  const effectiveNote = localError ?? statusNote;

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
            <h2 className="font-pixel text-base text-white">Online Co-op & Versus (2P)</h2>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 font-pixel text-[9px] text-emerald-300">
              v3.0 LIVE
            </span>
          </div>
          <button
            onClick={() => {
              audio.playCancel();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
            aria-label="Close multiplayer lobby"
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
            className={`p-3 rounded-lg border-2 text-left transition ${
              mode === 'coop' ? 'bg-emerald-950/60 border-emerald-400' : 'bg-slate-950 border-slate-700 hover:border-slate-500'
            }`}
          >
            <div className="font-pixel text-xs text-emerald-300 flex items-center gap-1.5">
              <Users className="w-4 h-4" /> 2P Online Co-op
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Shared seed adventure, live partner HUD, route voting, pings & live Pokémon trading!
            </p>
          </button>
          <button
            onClick={() => {
              audio.playBlip();
              setMode('versus');
            }}
            className={`p-3 rounded-lg border-2 text-left transition ${
              mode === 'versus' ? 'bg-rose-950/60 border-rose-400' : 'bg-slate-950 border-slate-700 hover:border-slate-500'
            }`}
          >
            <div className="font-pixel text-xs text-rose-300 flex items-center gap-1.5">
              <Swords className="w-4 h-4" /> Versus Roguelite
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Same seed, live rival tracker & safe PvP checkpoint battles every 10 waves!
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
              onClick={handleCreate}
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
                onClick={handleJoin}
                className="px-3 rounded bg-sky-600 hover:bg-sky-500 text-white font-pixel text-xs border border-sky-300 shrink-0"
              >
                Join
              </button>
            </div>
          </div>
        </div>

        {/* Incoming Join Request Banner (Host Accept / Decline!) */}
        {role === 'host' && pendingJoinGuest && (
          <div className="bg-emerald-950/90 border-2 border-emerald-400 rounded-xl p-3 flex items-center justify-between gap-2 animate-pulse">
            <div className="text-xs text-emerald-100">
              <div className="font-pixel text-emerald-300">INCOMING PLAYER!</div>
              <div>
                <strong>{pendingJoinGuest}</strong> wants to join your room!
              </div>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button
                onClick={() => {
                  audio.playConfirm();
                  onAcceptGuest();
                }}
                className="px-3 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-[10px] flex items-center gap-1"
              >
                <UserCheck className="w-3.5 h-3.5" /> Accept
              </button>
              <button
                onClick={() => {
                  audio.playCancel();
                  onDeclineGuest();
                }}
                className="px-2.5 py-2 rounded bg-rose-700 hover:bg-rose-600 text-white font-pixel text-[10px] flex items-center gap-1"
                aria-label="Decline join request"
              >
                <UserX className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Active Room Panel */}
        {room && (
          <div className="bg-slate-950/90 border-2 border-sky-500/60 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-pixel text-sky-300 uppercase flex items-center gap-1.5">
                  <Wifi
                    className={`w-3.5 h-3.5 ${
                      connStatus === 'connected' || connStatus === 'waiting'
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  />
                  {room.mode.toUpperCase()} ROOM · SEED #{room.sharedSeed.toString(16).slice(0, 6).toUpperCase()}
                </div>
                <div className="font-pixel text-xl text-amber-300 tracking-widest mt-0.5">
                  {room.roomCode}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => copyText(room.roomCode)}
                  className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-pixel text-[10px] text-white flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>
                <button
                  onClick={() => {
                    audio.playCancel();
                    onLeaveRoom();
                  }}
                  title="Leave Room"
                  className="p-1.5 rounded bg-slate-800 hover:bg-rose-900 border border-slate-600 text-slate-300 hover:text-rose-200"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-900 border border-emerald-500/50 rounded p-2.5">
                <div className="font-pixel text-[10px] text-emerald-300">HOST (P1)</div>
                <div className="text-white font-semibold mt-0.5">{room.players.host.name}</div>
              </div>
              <div
                className={`bg-slate-900 border rounded p-2.5 ${
                  room.players.guest ? 'border-sky-400' : 'border-slate-700'
                }`}
              >
                <div className="font-pixel text-[10px] text-sky-300">
                  GUEST (P2) {room.players.guest?.ready ? '· READY ✓' : ''}
                </div>
                <div className="text-slate-200 font-semibold mt-0.5">
                  {room.players.guest ? room.players.guest.name : 'Share the 6-char code...'}
                </div>
              </div>
            </div>

            {role === 'host' ? (
              <button
                onClick={() => {
                  audio.playConfirm();
                  onHostLaunch();
                }}
                className="pixel-btn w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-sky-400 hover:brightness-110 text-slate-950 font-pixel text-xs rounded-lg border-2 border-emerald-200"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                {room.players.guest
                  ? `LAUNCH 2P ${room.mode.toUpperCase()} TOGETHER!`
                  : `LAUNCH ${room.mode.toUpperCase()} (SHARED SEED)`}
              </button>
            ) : (
              <button
                onClick={() => {
                  audio.playBlip();
                  onToggleGuestReady();
                }}
                className={`pixel-btn w-full font-pixel text-xs rounded-lg border-2 ${
                  room.players.guest?.ready
                    ? 'bg-emerald-600 border-emerald-300 text-white'
                    : 'bg-sky-600 hover:bg-sky-500 border-sky-300 text-white'
                }`}
              >
                {room.players.guest?.ready
                  ? 'READY ✓ — Waiting for Host to Launch...'
                  : 'CLICK TO READY UP'}
              </button>
            )}
          </div>
        )}

        {effectiveNote && (
          <div className="text-xs text-amber-200 bg-amber-950/60 border border-amber-500/40 rounded px-3 py-2 flex items-center gap-2">
            {connStatus === 'connecting' && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
            <span>{effectiveNote}</span>
          </div>
        )}
      </div>
    </div>
  );
};
