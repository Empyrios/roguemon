import React, { useState } from 'react';
import {
  Users,
  Swords,
  Wifi,
  ArrowRightLeft,
  X,
  MessageSquare,
  Check,
  LogOut,
  Trophy,
} from 'lucide-react';
import { PokemonInstance } from '../types/pokemon';
import { MultiplayerRoomState } from '../engine/multiplayerEngine';
import {
  ConnectionStatus,
  PvpResultPayload,
  TradeOfferPayload,
} from '../services/multiplayerTransport';
import { getSpecies } from '../data/species';
import { SpriteImage } from './SpriteImage';
import { SaveStatusPill } from './ui/VisualPrimitives';
import { audio } from '../services/audio';

interface MultiplayerHudProps {
  room: MultiplayerRoomState;
  role: 'host' | 'guest';
  connStatus: ConnectionStatus;
  partnerOnline: boolean;
  myParty: PokemonInstance[];
  myWave: number;
  pendingTrade: TradeOfferPayload | null;
  pvpResult: PvpResultPayload | null;
  toast: string | null;
  onSendPing: (text: string) => void;
  onProposeTrade: (myPartyIndex: number, partnerPartyIndex: number) => void;
  onRespondTrade: (accepted: boolean) => void;
  onTriggerPvpCheckpoint: () => void;
  onDismissPvpResult: () => void;
  onLeaveRoom: () => void;
}

const QUICK_PINGS = [
  { label: '👋 Ready!', text: 'Ready to roll!' },
  { label: '❤️ Heal up!', text: 'Let’s heal up first!' },
  { label: '🔄 Trade?', text: 'Want to trade Pokémon?' },
  { label: '⚔️ Battle!', text: 'Let’s take on the Boss!' },
];

export const MultiplayerHud: React.FC<MultiplayerHudProps> = ({
  room,
  role,
  connStatus,
  partnerOnline,
  myParty,
  myWave,
  pendingTrade,
  pvpResult,
  toast,
  onSendPing,
  onProposeTrade,
  onRespondTrade,
  onTriggerPvpCheckpoint,
  onDismissPvpResult,
  onLeaveRoom,
}) => {
  const [open, setOpen] = useState(false);
  const [myTradeIdx, setMyTradeIdx] = useState(0);
  const [partnerTradeIdx, setPartnerTradeIdx] = useState(0);

  const partner = role === 'host' ? room.players.guest : room.players.host;
  const me = role === 'host' ? room.players.host : room.players.guest;
  const partnerParty = partner?.party ?? [];
  const canTrade = room.mode === 'coop' && myParty.length > 0 && partnerParty.length > 0;
  const canPvp = room.mode === 'versus' && myParty.length > 0 && partnerParty.length > 0;

  const statusMeta =
    partner && partnerOnline
      ? {
          dot: 'bg-emerald-400 animate-pulse',
          label: 'SYNCED',
          badgeClass: 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200',
          detail: `Connected with ${partner.name} · 2P session active`,
        }
      : connStatus === 'connecting'
        ? {
            dot: 'bg-amber-400 animate-pulse',
            label: 'RECONNECTING…',
            badgeClass: 'bg-amber-950/90 border-amber-400/70 text-amber-200',
            detail: 'Reconnecting to your 2P room. Your 2P run is preserved and will never downgrade to solo.',
          }
        : connStatus === 'connected' || connStatus === 'waiting'
          ? {
              dot: 'bg-amber-400',
              label: 'WAITING P2',
              badgeClass: 'bg-amber-950/90 border-amber-400/70 text-amber-200',
              detail: partner
                ? `Waiting for ${partner.name} to reconnect to room ${room.roomCode}.`
                : `Waiting for Player 2 to join room ${room.roomCode}.`,
            }
          : {
              dot: 'bg-rose-500',
              label: 'OFFLINE',
              badgeClass: 'bg-rose-950/95 border-rose-400/80 text-rose-200',
              detail: 'Connection interrupted. 2P session state is safely saved locally — reopen or stay to reconnect.',
            };

  return (
    <>
      {/* Compact Floating Live Multiplayer Bar (top-right below header so it never overlaps Enemy HUD plate or Battle controls) */}
      <div className="fixed top-14 right-3 z-40 flex flex-col items-end gap-1.5 pointer-events-none">
        {/* Main Compact Pill */}
        <button
          onClick={() => {
            audio.playBlip();
            setOpen(true);
          }}
          className="pointer-events-auto flex items-center gap-2 bg-slate-900/95 hover:bg-slate-800 border-2 border-sky-400/80 rounded-full px-3 py-1 shadow-xl transition"
          title="Open 2P Partner Hub"
          aria-label={`Multiplayer status: ${statusMeta.label}, Room ${room.roomCode}`}
        >
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusMeta.dot}`} />
          {room.mode === 'coop' ? (
            <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          ) : (
            <Swords className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          )}
          <span className="font-pixel text-[10px] text-white">
            {room.roomCode}
          </span>
          <span className={`px-1.5 py-0.5 rounded border font-pixel text-[8px] ${statusMeta.badgeClass}`}>
            {statusMeta.label}
          </span>
          <span className="text-[10px] text-slate-300 hidden sm:inline">
            · {partner ? `${partner.name} (W${partner.wave})` : 'Waiting P2'}
          </span>
          {pendingTrade && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-pixel text-[8px] animate-pulse">
              TRADE!
            </span>
          )}
          {room.mode === 'versus' && me && (
            <span className="font-pixel text-[9px] text-amber-300">
              {me.pvpWins}W-{me.pvpLosses}L
            </span>
          )}
        </button>

        {/* Live Toast Banner */}
        {toast && (
          <div className="pointer-events-auto bg-sky-950/95 border-2 border-sky-400 text-sky-100 px-3 py-1.5 rounded-lg shadow-xl font-pixel text-[10px] max-w-[310px] text-center">
            {toast}
          </div>
        )}

        {/* Incoming Trade Offer Banner (shown when Partner Hub is closed) */}
        {pendingTrade && !open && (
          <div className="pointer-events-auto bg-emerald-950/95 border-2 border-emerald-400 rounded-xl p-2.5 shadow-2xl max-w-[320px] space-y-2">
            <div className="font-pixel text-[10px] text-emerald-300 flex items-center gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5" /> INCOMING TRADE OFFER
            </div>
            <p className="text-[11px] text-emerald-100 leading-snug">
              <strong>{pendingTrade.fromName}</strong> wants to trade their{' '}
              <strong>
                {partnerParty[pendingTrade.offerPartyIndex]
                  ? getSpecies(partnerParty[pendingTrade.offerPartyIndex].speciesId).name
                  : `Slot ${pendingTrade.offerPartyIndex + 1}`}
              </strong>{' '}
              for your{' '}
              <strong>
                {myParty[pendingTrade.requestPartyIndex]
                  ? getSpecies(myParty[pendingTrade.requestPartyIndex].speciesId).name
                  : `Slot ${pendingTrade.requestPartyIndex + 1}`}
              </strong>
              !
            </p>
            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  audio.playConfirm();
                  onRespondTrade(true);
                }}
                className="flex-1 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-[10px] flex items-center justify-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Accept
              </button>
              <button
                onClick={() => {
                  audio.playCancel();
                  onRespondTrade(false);
                }}
                className="px-3 py-1.5 rounded bg-rose-700 hover:bg-rose-600 text-white font-pixel text-[10px]"
              >
                Decline
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Partner Hub Drawer Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto bg-slate-900 pixel-panel rounded-xl p-4 space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-700 pb-2 gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Wifi className={`w-4 h-4 ${partnerOnline ? 'text-emerald-400' : 'text-amber-400'}`} />
                <span className="font-pixel text-xs text-white">
                  {room.mode === 'coop' ? '2P CO-OP HUB' : '2P VERSUS HUB'} · {room.roomCode}
                </span>
                <SaveStatusPill savedAt={room.updatedAt ?? Date.now()} compact />
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                aria-label="Close partner hub"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Connection & Session Reliability Status Banner (Issue #131) */}
            <div className={`rounded-lg border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${statusMeta.badgeClass}`}>
              <div className="space-y-0.5">
                <div className="font-pixel text-[9px] uppercase">
                  Status: {statusMeta.label} · Role: {role.toUpperCase()}
                </div>
                <div className="opacity-90">{statusMeta.detail}</div>
              </div>
            </div>

            {/* Incoming Trade Offer inside Partner Hub (never occluded!) */}
            {pendingTrade && (
              <div className="bg-emerald-950/90 border-2 border-emerald-400 rounded-xl p-3 space-y-2">
                <div className="font-pixel text-[10px] text-emerald-300 flex items-center gap-1.5">
                  <ArrowRightLeft className="w-3.5 h-3.5" /> INCOMING TRADE OFFER
                </div>
                <p className="text-[11px] text-emerald-100 leading-snug">
                  <strong>{pendingTrade.fromName}</strong> wants to trade their{' '}
                  <strong>
                    {partnerParty[pendingTrade.offerPartyIndex]
                      ? getSpecies(partnerParty[pendingTrade.offerPartyIndex].speciesId).name
                      : `Slot ${pendingTrade.offerPartyIndex + 1}`}
                  </strong>{' '}
                  for your{' '}
                  <strong>
                    {myParty[pendingTrade.requestPartyIndex]
                      ? getSpecies(myParty[pendingTrade.requestPartyIndex].speciesId).name
                      : `Slot ${pendingTrade.requestPartyIndex + 1}`}
                  </strong>
                  !
                </p>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      audio.playConfirm();
                      onRespondTrade(true);
                    }}
                    className="flex-1 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-[10px] flex items-center justify-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    onClick={() => {
                      audio.playCancel();
                      onRespondTrade(false);
                    }}
                    className="px-3 py-1.5 rounded bg-rose-700 hover:bg-rose-600 text-white font-pixel text-[10px]"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            {/* Partner Status & Live Party */}
            <div className="bg-slate-950/90 border border-slate-700 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-pixel text-[10px] text-sky-300">
                  PARTNER: {partner ? partner.name : 'Not joined yet'}
                </span>
                {partner && (
                  <span className="font-pixel text-[10px] text-amber-300">
                    W{partner.wave} · {partner.gold}G
                  </span>
                )}
              </div>

              {partnerParty.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  {partner
                    ? `${partner.name} is still drafting starters or syncing their team...`
                    : `Share room code ${room.roomCode} so Player 2 can join!`}
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {partnerParty.map((mon, idx) => {
                    const sp = getSpecies(mon.speciesId);
                    const pct = Math.round((mon.hp / Math.max(1, mon.maxHp)) * 100);
                    return (
                      <button
                        key={mon.uid}
                        onClick={() => setPartnerTradeIdx(idx)}
                        className={`text-left rounded border p-1.5 flex items-center gap-1.5 transition ${
                          canTrade && partnerTradeIdx === idx
                            ? 'bg-sky-950/70 border-sky-400'
                            : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <SpriteImage
                          speciesId={mon.speciesId}
                          variant="icon"
                          shiny={mon.shiny}
                          className="w-7 h-7 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-pixel text-[9px] text-white truncate">{sp.name}</div>
                          <div className="text-[8px] text-slate-400">
                            Lv.{mon.level} · {mon.hp}/{mon.maxHp}
                          </div>
                          <div className="h-1 bg-slate-950 rounded-full overflow-hidden mt-0.5">
                            <div
                              className={`h-full ${pct > 50 ? 'bg-emerald-400' : pct > 20 ? 'bg-amber-400' : 'bg-rose-500'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Pings */}
            <div className="space-y-1.5">
              <div className="font-pixel text-[10px] text-slate-400 flex items-center gap-1">
                <MessageSquare className="w-3 h-3" /> QUICK PINGS
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {QUICK_PINGS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      audio.playBlip();
                      onSendPing(p.text);
                    }}
                    className="py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-pixel text-[9px] text-slate-100"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Co-op Live Trading */}
            {room.mode === 'coop' && (
              <div className="bg-emerald-950/35 border border-emerald-500/50 rounded-lg p-3 space-y-2">
                <div className="font-pixel text-[10px] text-emerald-300 flex items-center gap-1.5">
                  <ArrowRightLeft className="w-3.5 h-3.5" /> CO-OP POKÉMON TRADE
                </div>
                {canTrade ? (
                  <>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <div className="text-slate-400 mb-1">Your Pokémon:</div>
                        <select
                          value={Math.min(myTradeIdx, myParty.length - 1)}
                          onChange={(e) => setMyTradeIdx(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white"
                        >
                          {myParty.map((m, i) => (
                            <option key={m.uid} value={i}>
                              {getSpecies(m.speciesId).name} (Lv.{m.level})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <div className="text-slate-400 mb-1">Partner&apos;s Pokémon:</div>
                        <select
                          value={Math.min(partnerTradeIdx, partnerParty.length - 1)}
                          onChange={(e) => setPartnerTradeIdx(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white"
                        >
                          {partnerParty.map((m, i) => (
                            <option key={m.uid} value={i}>
                              {getSpecies(m.speciesId).name} (Lv.{m.level})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        audio.playConfirm();
                        onProposeTrade(
                          Math.min(myTradeIdx, myParty.length - 1),
                          Math.min(partnerTradeIdx, partnerParty.length - 1)
                        );
                      }}
                      className="w-full py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-[10px]"
                    >
                      Send Trade Offer to {partner?.name}
                    </button>
                  </>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Both players must have at least 1 Pokémon in their party to trade.
                  </p>
                )}
              </div>
            )}

            {/* Versus PvP Checkpoint Battle */}
            {room.mode === 'versus' && (
              <div className="bg-rose-950/35 border border-rose-500/50 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-[10px] text-rose-300 flex items-center gap-1.5">
                    <Swords className="w-3.5 h-3.5" /> VERSUS PvP CHECKPOINT (W{myWave})
                  </span>
                  {me && (
                    <span className="font-pixel text-[10px] text-amber-300">
                      Record: {me.pvpWins}W - {me.pvpLosses}L
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-300">
                  Temporary team clash — zero HP/PP damage to your main run! Winner gets +350G, loser gets +250G catch-up bonus.
                </p>
                <button
                  disabled={!canPvp}
                  onClick={() => {
                    audio.playConfirm();
                    onTriggerPvpCheckpoint();
                    setOpen(false);
                  }}
                  className="w-full py-2 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-pixel text-[10px]"
                >
                  Start Synchronized PvP Checkpoint Battle!
                </button>
              </div>
            )}

            {/* Disconnect */}
            <button
              onClick={() => {
                audio.playCancel();
                setOpen(false);
                onLeaveRoom();
              }}
              className="w-full py-2 rounded bg-slate-800 hover:bg-rose-900 border border-slate-700 text-slate-300 hover:text-rose-200 font-pixel text-[10px] flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Disconnect from Multiplayer Room
            </button>
          </div>
        </div>
      )}

      {/* Synchronized Versus PvP Checkpoint Result Modal */}
      {pvpResult && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onDismissPvpResult}
        >
          <div
            className="w-full max-w-md bg-slate-900 pixel-panel rounded-xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <div className="flex items-center gap-2 font-pixel text-xs text-amber-300">
                <Trophy className="w-4 h-4" /> PvP CHECKPOINT (WAVE {pvpResult.checkpointWave})
              </div>
              <button
                onClick={onDismissPvpResult}
                className="p-1 rounded bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center bg-slate-950 border border-amber-400/50 rounded-lg p-3">
              <div className="font-pixel text-sm text-emerald-300">
                {pvpResult.winnerName} WINS!
              </div>
              <div className="text-[11px] text-slate-300 mt-1">
                {pvpResult.winnerRole === role
                  ? 'You earned +350G! Your main adventure party is unharmed.'
                  : 'You earned +250G Catch-Up Bonus! Your main adventure party is unharmed.'}
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto bg-slate-950 border border-slate-800 rounded p-2.5 space-y-1 text-[11px] font-mono text-slate-300">
              {pvpResult.log.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>

            <button
              onClick={onDismissPvpResult}
              className="w-full py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs"
            >
              Continue Adventure
            </button>
          </div>
        </div>
      )}
    </>
  );
};
