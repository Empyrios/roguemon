import React, { useState } from 'react';
import { Sparkles, ArrowRight, Coins } from 'lucide-react';
import { RunState } from '../types/pokemon';
import { getEvent } from '../data/events';
import { isChoiceAvailable } from '../engine/eventEngine';
import { audio } from '../services/audio';

interface EventScreenProps {
  run: RunState;
  onChoose: (choiceId: string) => { message: string; triggeredBattle?: boolean };
  onContinue: () => void;
}

export const EventScreen: React.FC<EventScreenProps> = ({ run, onChoose, onContinue }) => {
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const eventId = run.activeEvent?.eventId;
  if (!eventId) return null;

  const ev = getEvent(eventId);
  const rarityBadge =
    ev.rarity === 'mythic'
      ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-200'
      : ev.rarity === 'rare'
        ? 'bg-amber-400 text-slate-950 border-amber-200'
        : 'bg-sky-500 text-slate-950 border-sky-200';

  return (
    <div className="relative h-[100dvh] w-full flex flex-col items-center justify-center p-3 bg-slate-950 safe-top safe-bottom safe-x overflow-y-auto">
      <img
        src={`./backgrounds/${run.biomeId}.jpg`}
        alt=""
        className="fixed inset-0 w-full h-full object-cover opacity-30 pixelated pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/70 to-slate-950/95 pointer-events-none" />

      <div className="relative z-10 w-full max-w-xl bg-slate-900/95 pixel-panel rounded-xl p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-700 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl">{ev.icon}</span>
            <div>
              <span className={`inline-block px-2 py-0.5 rounded font-pixel text-[9px] uppercase border ${rarityBadge}`}>
                {ev.rarity} EVENT
              </span>
              <h2 className="font-pixel text-base text-white mt-0.5">{ev.title}</h2>
            </div>
          </div>
          <div className="flex items-center gap-1 bg-amber-500/15 border border-amber-400/60 px-2.5 py-1 rounded font-pixel text-xs text-amber-300 shrink-0">
            <Coins className="w-3.5 h-3.5" />
            {run.gold}G
          </div>
        </div>

        <p className="text-sm text-slate-200 leading-relaxed bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
          {ev.description}
        </p>

        {!resultMsg ? (
          <div className="space-y-2">
            {ev.choices.map((c) => {
              const ok = isChoiceAvailable(run, c);
              return (
                <button
                  key={c.id}
                  disabled={!ok}
                  onClick={() => {
                    audio.playConfirm();
                    const res = onChoose(c.id);
                    if (!res.triggeredBattle) {
                      setResultMsg(res.message);
                    }
                  }}
                  className="pixel-btn w-full text-left bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border-2 border-slate-700 hover:border-amber-400 rounded-lg p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-pixel text-xs text-white">{c.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{c.subtext}</div>
                  </div>
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                </button>
              );
            })}
            {/* Allow skipping unwanted secret/mystery events cleanly (HYP-149) */}
            <button
              type="button"
              onClick={() => {
                audio.playCancel();
                onContinue();
              }}
              className="pixel-btn w-full text-center bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg py-2 font-pixel text-[10px] text-slate-400"
            >
              Leave / Skip Event
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="bg-emerald-950/70 border-2 border-emerald-400/70 rounded-lg p-3.5 text-sm text-emerald-100 font-pixel">
              {resultMsg}
            </div>
            <button
              onClick={() => {
                audio.playConfirm();
                onContinue();
              }}
              className="pixel-btn w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-emerald-400 hover:brightness-110 text-slate-950 font-pixel text-xs rounded-lg border-2 border-amber-200"
            >
              Continue Adventure <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
