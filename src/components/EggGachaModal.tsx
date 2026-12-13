import React, { useState } from 'react';
import { X, Sparkles, Ticket, Egg } from 'lucide-react';
import { EggTier, IncubatorEgg, MetaSave } from '../types/pokemon';
import { pullEggFromGacha } from '../services/storage';
import { audio } from '../services/audio';
import { haptics } from '../services/haptics';

interface EggGachaModalProps {
  meta: MetaSave;
  onUpdateMeta: (meta: MetaSave) => void;
  onClose: () => void;
}

const TIER_STYLES: Record<EggTier, { label: string; color: string; bg: string }> = {
  common: { label: 'COMMON', color: 'text-slate-200', bg: 'bg-slate-700 border-slate-400' },
  rare: { label: 'RARE', color: 'text-sky-200', bg: 'bg-sky-800 border-sky-400' },
  epic: { label: 'EPIC', color: 'text-violet-200', bg: 'bg-violet-800 border-violet-400' },
  legendary: { label: 'LEGENDARY', color: 'text-amber-200', bg: 'bg-amber-700 border-amber-300' },
  manaphy: { label: 'MANAPHY', color: 'text-cyan-200', bg: 'bg-cyan-700 border-cyan-300' },
};

export const EggGachaModal: React.FC<EggGachaModalProps> = ({ meta, onUpdateMeta, onClose }) => {
  const [machine, setMachine] = useState<'shiny' | 'legendary' | 'move'>('shiny');
  const [lastPulled, setLastPulled] = useState<IncubatorEgg | null>(null);

  const handlePull = (count: number) => {
    let current = meta;
    let last: IncubatorEgg | null = null;
    for (let i = 0; i < count; i++) {
      const res = pullEggFromGacha(current, machine);
      if (!res) break;
      current = res.meta;
      last = res.egg;
    }
    if (last) {
      audio.playBallCatch();
      haptics.levelUp();
      setLastPulled(last);
      onUpdateMeta(current);
    } else {
      audio.playCancel();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto bg-slate-900 pixel-panel rounded-lg p-4 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2.5">
          <div className="flex items-center gap-2">
            <Egg className="w-5 h-5 text-amber-400" />
            <h2 className="font-pixel text-base text-white">Egg Gacha Machine</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-amber-500/20 border border-amber-400/60 px-2.5 py-1 rounded font-pixel text-xs text-amber-300">
              <Ticket className="w-4 h-4" />
              {meta.vouchers} Vouchers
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
        </div>

        {/* Machine Selector */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'shiny' as const, title: 'Shiny UP!', sub: '2.5x Shiny Odds', accent: 'border-amber-400 bg-amber-950/40' },
            { id: 'legendary' as const, title: 'Legendary UP!', sub: '2x Legend Odds', accent: 'border-fuchsia-400 bg-fuchsia-950/40' },
            { id: 'move' as const, title: 'Classic Mix', sub: 'Balanced Pool', accent: 'border-sky-400 bg-sky-950/40' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => {
                audio.playBlip();
                setMachine(m.id);
              }}
              className={`pixel-btn p-2.5 rounded border-2 text-left ${
                machine === m.id ? m.accent : 'border-slate-700 bg-slate-800/60 hover:bg-slate-800'
              }`}
            >
              <div className="font-pixel text-xs text-white">{m.title}</div>
              <div className="text-[11px] text-slate-300 mt-0.5">{m.sub}</div>
            </button>
          ))}
        </div>

        {/* Pull Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            disabled={meta.vouchers < 1 || meta.eggs.length >= 24}
            onClick={() => handlePull(1)}
            className="pixel-btn bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-pixel text-xs rounded border-2 border-amber-200 px-3 py-3"
          >
            Pull 1 Egg (1 🎟️)
          </button>
          <button
            disabled={meta.vouchers < 5 || meta.eggs.length >= 24}
            onClick={() => handlePull(5)}
            className="pixel-btn bg-fuchsia-500 hover:bg-fuchsia-400 disabled:opacity-40 text-slate-950 font-pixel text-xs rounded border-2 border-fuchsia-200 px-3 py-3"
          >
            Pull 5 Eggs (5 🎟️)
          </button>
        </div>

        {lastPulled && (
          <div className="bg-slate-950/80 border-2 border-amber-400/70 rounded p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-pixel text-amber-300 uppercase">Obtained Egg!</div>
              <div className="font-pixel text-sm text-white mt-0.5 flex items-center gap-2">
                <span>🥚 {TIER_STYLES[lastPulled.tier].label} EGG</span>
                {lastPulled.shiny && <Sparkles className="w-4 h-4 text-amber-300" />}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Hatches automatically after clearing {lastPulled.totalWaves} waves!
              </div>
            </div>
          </div>
        )}

        {/* Incubator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-xs text-slate-300 uppercase">
              Egg Incubator ({meta.eggs.length}/24)
            </span>
            <span className="text-[11px] text-slate-400">Clear waves in any run to hatch</span>
          </div>
          {meta.eggs.length === 0 ? (
            <div className="text-xs text-slate-500 bg-slate-950/60 border border-slate-800 rounded p-4 text-center">
              No eggs incubating. Earn Egg Vouchers from Gym Leaders, Bosses, and Loot Rolls!
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
              {meta.eggs.map((egg) => {
                const st = TIER_STYLES[egg.tier];
                const pct = Math.round(((egg.totalWaves - egg.wavesRemaining) / egg.totalWaves) * 100);
                return (
                  <div key={egg.id} className={`rounded border p-2 ${st.bg} bg-opacity-30`}>
                    <div className="flex items-center justify-between text-[10px] font-pixel">
                      <span className={st.color}>{st.label}</span>
                      <span className="text-white">{egg.wavesRemaining}w</span>
                    </div>
                    <div className="text-center text-2xl my-1">🥚</div>
                    <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
