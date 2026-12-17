import React, { useEffect, useMemo, useState } from 'react';
import { Search, X, Hammer, Layers, Sparkles, BookOpen } from 'lucide-react';
import { RunState } from '../types/pokemon';
import { getItem, ITEM_LIST } from '../data/items';
import { RELIC_LIST } from '../data/relics';
import {
  CURSED_AND_DIVINE_PACTS,
  FORGE_RECIPES,
  ITEM_SET_BONUSES,
} from '../data/contentExpansion';
import { RarityBadge, SpringTabBar } from './ui/VisualPrimitives';
import { audio } from '../services/audio';

interface ItemEncyclopediaModalProps {
  run?: RunState | null;
  onCraftRecipe?: (partyIdx: number, recipeId: string) => { ok: boolean; message: string };
  onClose: () => void;
}

type EncTab = 'items' | 'relics' | 'sets' | 'forge';

export const ItemEncyclopediaModal: React.FC<ItemEncyclopediaModalProps> = ({
  run,
  onCraftRecipe,
  onClose,
}) => {
  const [tab, setTab] = useState<EncTab>('items');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [forgeMsg, setForgeMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ITEM_LIST.filter((it) => {
      if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [query, categoryFilter]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Item Encyclopaedia & Forge"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] bg-slate-900 pixel-panel rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-950 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="font-pixel text-sm sm:text-base text-amber-300">
              ITEM ENCYCLOPAEDIA, SETS &amp; FORGE
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audio.playCancel();
              onClose();
            }}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200"
            aria-label="Close Encyclopaedia"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2 bg-slate-950 border-b border-slate-800 shrink-0">
          <SpringTabBar
            layoutGroupId="encyclopedia-tabs"
            activeId={tab}
            onChange={(id) => {
              audio.playBlip();
              setTab(id);
            }}
            tabs={[
              { id: 'items', label: 'Items', icon: <BookOpen className="w-3.5 h-3.5" />, badge: ITEM_LIST.length },
              { id: 'relics', label: 'Relics', icon: <Layers className="w-3.5 h-3.5" />, badge: RELIC_LIST.length },
              { id: 'sets', label: 'Sets & Pacts', icon: <Sparkles className="w-3.5 h-3.5" /> },
              { id: 'forge', label: 'Item Forge', icon: <Hammer className="w-3.5 h-3.5" /> },
            ]}
          />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
          {tab === 'items' && (
            <>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search items, berries, enchants, mutators..."
                    className="w-full bg-slate-950 border border-slate-700 rounded pl-9 pr-3 py-2 text-xs text-white"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded px-2.5 py-2 text-xs text-slate-200"
                >
                  <option value="all">All Categories</option>
                  <option value="held_utility">Held Utility</option>
                  <option value="held_berry">Berries</option>
                  <option value="held_type">Type Boosters</option>
                  <option value="enchant">Enchants</option>
                  <option value="transform">Mutators</option>
                  <option value="ball">Pokéballs</option>
                  <option value="healing">Healing</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {filteredItems.map((it) => (
                  <div key={it.id} className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-pixel text-xs text-white flex items-center gap-1.5 truncate">
                        <span>{it.icon}</span>
                        <span className="truncate">{it.name}</span>
                      </span>
                      <RarityBadge rarity={it.rarity} compact />
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{it.description}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'relics' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RELIC_LIST.map((r) => (
                <div key={r.id} className="bg-slate-950 border border-indigo-500/40 rounded-lg p-3 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-pixel text-xs text-white flex items-center gap-1.5">
                      <span className="text-lg">{r.icon}</span> {r.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <RarityBadge rarity={r.rarity} compact />
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-pixel text-[8px] uppercase">
                        Max x{r.maxStack}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-300">{r.description}</p>
                  <div className="text-[10px] text-indigo-300 font-pixel">Applies to: {r.beneficiarySummary}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'sets' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="font-pixel text-xs text-amber-300 uppercase">Item Set Synergies</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ITEM_SET_BONUSES.map((s) => (
                    <div key={s.id} className="bg-slate-950 border border-amber-500/40 rounded-lg p-3 space-y-1">
                      <div className="font-pixel text-xs text-white">{s.name}</div>
                      <p className="text-[11px] text-emerald-300">{s.description}</p>
                      <div className="text-[10px] text-slate-400">
                        Pieces: {s.requiredItems.map((id) => getItem(id).name).join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="font-pixel text-xs text-rose-300 uppercase">Cursed Items &amp; Divine Pacts</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CURSED_AND_DIVINE_PACTS.map((p) => (
                    <div
                      key={p.id}
                      className={`bg-slate-950 border rounded-lg p-3 space-y-1 ${
                        p.kind === 'cursed' ? 'border-rose-500/60' : 'border-cyan-400/60'
                      }`}
                    >
                      <div className="font-pixel text-xs text-white flex items-center gap-1.5">
                        <span>{p.icon}</span> {p.name}
                      </div>
                      <p className="text-[11px] text-slate-300">{p.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'forge' && (
            <div className="space-y-3">
              {forgeMsg && (
                <div className="px-3 py-2 rounded bg-indigo-950/70 border border-indigo-400 text-xs font-pixel text-indigo-200">
                  {forgeMsg}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {FORGE_RECIPES.map((rec) => {
                  const a = getItem(rec.ingredientA);
                  const b = getItem(rec.ingredientB);
                  const out = getItem(rec.outputItemId);
                  return (
                    <div key={rec.id} className="bg-slate-950 border border-slate-700 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-pixel text-xs text-amber-300">{rec.name}</span>
                        <span className="font-pixel text-[10px] text-amber-200">{rec.goldCost}G</span>
                      </div>
                      <div className="text-[11px] text-slate-200 font-pixel">
                        {a.icon} {a.name} + {b.icon} {b.name} → {out.icon} {out.name}
                      </div>
                      <p className="text-[11px] text-slate-400">{rec.description}</p>
                      {run && onCraftRecipe && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = onCraftRecipe(run.activePartyIndex, rec.id);
                            setForgeMsg(res.message);
                            if (res.ok) audio.playLevelUp();
                            else audio.playCancel();
                          }}
                          className="pixel-btn w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-[10px] rounded border border-amber-200"
                        >
                          Forge on Lead Pokémon
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
