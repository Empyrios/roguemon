import React, { useMemo, useState } from 'react';
import { X, Search, Sparkles, Lock } from 'lucide-react';
import { MetaSave } from '../types/pokemon';
import { STARTER_SPECIES } from '../data/species';
import { SpriteImage } from './SpriteImage';
import { TypeBadge } from './TypeBadge';
import { audio } from '../services/audio';

interface PokedexModalProps {
  meta: MetaSave;
  onClose: () => void;
}

export const PokedexModal: React.FC<PokedexModalProps> = ({ meta, onClose }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'shiny'>('all');
  const [genFilter, setGenFilter] = useState<number>(0);

  const unlockedCount = useMemo(
    () => Object.values(meta.starters).filter((s) => s.unlocked).length,
    [meta.starters]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STARTER_SPECIES.filter((sp) => {
      const u = meta.starters[sp.id];
      if (filter === 'unlocked' && !u?.unlocked) return false;
      if (filter === 'shiny' && !u?.shinyUnlocked) return false;
      if (genFilter > 0 && sp.generation !== genFilter) return false;
      if (q && !sp.name.toLowerCase().includes(q) && !sp.types.some((t) => t.includes(q))) {
        return false;
      }
      return true;
    });
  }, [query, filter, genFilter, meta.starters]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl h-[88dvh] flex flex-col bg-slate-900 pixel-panel rounded-lg p-4 gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2.5 shrink-0">
          <div>
            <h2 className="font-pixel text-base text-white">Starter Pokédex</h2>
            <p className="text-xs text-slate-400">
              Unlocked: <strong className="text-emerald-400">{unlockedCount}</strong> / {STARTER_SPECIES.length} lines · Total Caught: <strong className="text-amber-300">{meta.totalCaught}</strong>
            </p>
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

        <div className="flex flex-wrap gap-2 shrink-0">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Pokémon or type..."
              className="w-full bg-slate-950 border border-slate-700 rounded pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
          <div className="flex gap-1.5">
            {(['all', 'unlocked', 'shiny'] as const).map((f) => (
              <button
                key={f}
                onClick={() => {
                  audio.playBlip();
                  setFilter(f);
                }}
                className={`px-3 py-2 rounded font-pixel text-[11px] uppercase border ${
                  filter === f
                    ? 'bg-amber-500 text-slate-950 border-amber-200'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
            <button
              key={g}
              onClick={() => {
                audio.playBlip();
                setGenFilter(g);
              }}
              className={`px-2 py-1 rounded font-pixel text-[10px] border shrink-0 ${
                genFilter === g
                  ? 'bg-amber-500 text-slate-950 border-amber-200'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              {g === 0 ? 'ALL GENS' : `GEN ${g}`}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pr-1">
          {filtered.map((sp) => {
            const u = meta.starters[sp.id];
            const unlocked = u?.unlocked;
            return (
              <div
                key={sp.id}
                className={`rounded border p-2.5 flex flex-col items-center text-center gap-1 ${
                  unlocked
                    ? 'bg-slate-800/80 border-slate-600'
                    : 'bg-slate-950/70 border-slate-800 opacity-60'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[10px] font-pixel text-slate-400">
                  <span>#{String(sp.id).padStart(3, '0')}</span>
                  {u?.shinyUnlocked ? (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  ) : !unlocked ? (
                    <Lock className="w-3 h-3 text-slate-500" />
                  ) : null}
                </div>
                <div className="w-16 h-16 flex items-center justify-center">
                  <SpriteImage
                    speciesId={sp.id}
                    shiny={Boolean(u?.shinyUnlocked)}
                    className={`w-14 h-14 ${!unlocked ? 'brightness-0 opacity-60' : ''}`}
                  />
                </div>
                <div className="font-pixel text-xs text-white truncate w-full">
                  {unlocked || u?.seen ? sp.name : '???'}
                </div>
                <div className="flex gap-1">
                  {sp.types.map((t) => (
                    <TypeBadge key={t} type={t} />
                  ))}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  🍬 {u?.candies ?? 0} · Cost {sp.starterCost}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
