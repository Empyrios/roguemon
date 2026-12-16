import React, { useState } from 'react';
import { Trophy, X, Sparkles, Shield, Users, Calendar, Hash, Layers } from 'lucide-react';
import { ChampionPokemonSnapshot, HallOfFameEntry, MetaSave } from '../types/pokemon';
import { getSpecies } from '../data/species';
import { getMove } from '../data/moves';
import { getAbility } from '../data/abilities';
import { getItem } from '../data/items';
import { getCustomForm } from '../data/customForms';
import { getActiveRelicDefs } from '../data/relics';
import { SpriteImage } from './SpriteImage';
import { TypeBadge } from './TypeBadge';
import { audio } from '../services/audio';

interface HallOfFameModalProps {
  meta: MetaSave;
  onClose: () => void;
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return `${mins}m ${secs}s`;
}

export const HallOfFameModal: React.FC<HallOfFameModalProps> = ({ meta, onClose }) => {
  const entries = meta.hallOfFame ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(entries[0]?.id ?? null);
  const [selectedMonIdx, setSelectedMonIdx] = useState<number>(0);

  const activeEntry: HallOfFameEntry | null =
    entries.find((e) => e.id === selectedId) ?? entries[0] ?? null;
  const inspectedMon: ChampionPokemonSnapshot | null =
    activeEntry?.team[selectedMonIdx] ?? activeEntry?.team[0] ?? null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Personal Hall of Fame"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] bg-slate-900 pixel-panel rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-amber-950/80 via-slate-900 to-indigo-950/80 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-pixel text-sm sm:text-base text-amber-300 truncate">
                PERSONAL HALL OF FAME
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                Immutable Champion records · Latest team becomes your Wave 200 Echo Boss
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audio.playCancel();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200"
            aria-label="Close Hall of Fame"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
            <div className="font-pixel text-sm text-slate-300">No Champions Recorded Yet</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              Conquer Wave 200 in Classic Mode (Solo or 2P Co-op) to enshrine your winning team here.
              Your latest Champion roster will also await you as the Wave 200 Echo Final Boss on future runs!
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            {/* Left Sidebar: Past Runs List */}
            <div className="md:w-64 border-b md:border-b-0 md:border-r border-slate-800 overflow-y-auto p-2.5 space-y-2 shrink-0 max-h-[30dvh] md:max-h-none">
              {entries.map((entry, idx) => {
                const isSelected = entry.id === activeEntry?.id;
                const isEchoSource = idx === 0;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      audio.playBlip();
                      setSelectedId(entry.id);
                      setSelectedMonIdx(0);
                    }}
                    className={`w-full text-left p-2.5 rounded-lg border-2 transition space-y-1.5 ${
                      isSelected
                        ? 'bg-amber-950/40 border-amber-400'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-pixel text-[10px] text-amber-300 uppercase">
                        {entry.playerMode === 'coop' ? '2P Co-op' : entry.playerMode === 'versus' ? '2P Versus' : 'Solo'}{' '}
                        {entry.progressionMode}
                      </span>
                      {isEchoSource && (
                        <span className="px-1.5 py-0.5 rounded bg-fuchsia-600/80 text-white font-pixel text-[8px]">
                          ECHO
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {entry.team.slice(0, 6).map((m, i) => (
                        <SpriteImage
                          key={`${entry.id}_${i}`}
                          speciesId={m.speciesId}
                          variant="icon"
                          shiny={m.shiny}
                          shinyTier={m.shinyTier}
                          customFormId={m.customFormId}
                          className="w-7 h-7"
                        />
                      ))}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center justify-between">
                      <span>{new Date(entry.completedAt).toLocaleDateString()}</span>
                      <span>W{entry.wavesCleared}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Detail Panel: Champion Roster & Inspector */}
            {activeEntry && (
              <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
                {/* Run Summary Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-slate-400 flex items-center gap-1 text-[10px]">
                      <Calendar className="w-3 h-3" /> Completed
                    </div>
                    <div className="font-pixel text-xs text-white mt-0.5">
                      {new Date(activeEntry.completedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-slate-400 flex items-center gap-1 text-[10px]">
                      <Hash className="w-3 h-3" /> Seed / Time
                    </div>
                    <div className="font-mono text-xs text-amber-300 mt-0.5 truncate">
                      {activeEntry.seed.toString(16).toUpperCase().slice(0, 8)} · {formatDuration(activeEntry.durationMs)}
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-slate-400 flex items-center gap-1 text-[10px]">
                      <Users className="w-3 h-3" /> Caught / Gold
                    </div>
                    <div className="font-pixel text-xs text-emerald-300 mt-0.5">
                      {activeEntry.pokemonCaught} · {activeEntry.goldFinal}G
                    </div>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2">
                    <div className="text-slate-400 flex items-center gap-1 text-[10px]">
                      <Shield className="w-3 h-3" /> Finale
                    </div>
                    <div className="font-pixel text-xs text-fuchsia-300 mt-0.5">
                      {activeEntry.defeatedEcho ? 'Echo Defeated' : 'Rayquaza Cleared'}
                    </div>
                  </div>
                </div>

                {/* Team Relics */}
                {activeEntry.relics.length > 0 && (
                  <div className="bg-slate-950/75 border border-slate-800 rounded-lg p-2.5">
                    <div className="font-pixel text-[10px] text-amber-300 uppercase flex items-center gap-1 mb-1.5">
                      <Layers className="w-3.5 h-3.5" /> Team Relics
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {getActiveRelicDefs(activeEntry.relics).map(({ def, count }) => (
                        <span
                          key={def.id}
                          title={def.description}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-pixel text-slate-200 flex items-center gap-1"
                        >
                          <span>{def.icon}</span>
                          <span>{def.name}</span>
                          {count > 1 && <span className="text-amber-300">x{count}</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Team Selector Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {activeEntry.team.map((mon, idx) => {
                    const sp = getSpecies(mon.speciesId);
                    const isSel = idx === selectedMonIdx;
                    return (
                      <button
                        key={`${activeEntry.id}_mon_${idx}`}
                        type="button"
                        onClick={() => {
                          audio.playBlip();
                          setSelectedMonIdx(idx);
                        }}
                        className={`p-2 rounded-lg border-2 flex flex-col items-center gap-1 transition ${
                          isSel
                            ? 'bg-indigo-950/70 border-amber-400'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <SpriteImage
                          speciesId={mon.speciesId}
                          variant="icon"
                          shiny={mon.shiny}
                          shinyTier={mon.shinyTier}
                          customFormId={mon.customFormId}
                          className="w-12 h-12"
                        />
                        <span className="font-pixel text-[9px] text-white truncate max-w-full">
                          {mon.nickname ?? sp.name}
                        </span>
                        <span className="font-pixel text-[8px] text-amber-300">Lv.{mon.level}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Champion Pokémon Detailed Breakdown */}
                {inspectedMon && (() => {
                  const sp = getSpecies(inspectedMon.speciesId);
                  const form = getCustomForm(inspectedMon.customFormId);
                  const types = inspectedMon.typeOverrides ?? sp.types;
                  const ab = getAbility(inspectedMon.abilityId);
                  return (
                    <div className="bg-slate-950 border border-slate-700 rounded-xl p-3.5 space-y-3">
                      <div className="flex items-center gap-3">
                        <SpriteImage
                          speciesId={inspectedMon.speciesId}
                          variant="front"
                          shiny={inspectedMon.shiny}
                          shinyTier={inspectedMon.shinyTier}
                          customFormId={inspectedMon.customFormId}
                          className="w-20 h-20 shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-pixel text-sm text-white">
                              {form ? `${form.name} ` : ''}
                              {inspectedMon.nickname ?? sp.name}
                            </span>
                            <span className="font-pixel text-xs text-amber-300">Lv.{inspectedMon.level}</span>
                            {inspectedMon.shiny && <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                          </div>
                          <div className="flex items-center gap-1 flex-wrap">
                            {types.map((t) => (
                              <TypeBadge key={t} type={t} />
                            ))}
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Ability: <span className="text-sky-300 font-medium">{ab.name}</span>
                            {inspectedMon.passiveUnlocked && (
                              <span className="text-amber-300"> · Passive: {getAbility(sp.passiveAbility).name}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[10px] font-mono">
                        {(['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const).map((k) => (
                          <div key={k} className="bg-slate-900 border border-slate-800 rounded p-1.5 text-center">
                            <div className="uppercase text-slate-400 text-[9px]">{k}</div>
                            <div className="text-white font-bold">
                              {k === 'hp' ? inspectedMon.maxHp : inspectedMon.stats[k]}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Moves */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {inspectedMon.moves.map((mId) => {
                          const def = getMove(mId);
                          return (
                            <div
                              key={mId}
                              className="bg-slate-900 border border-slate-800 rounded px-2 py-1.5 flex items-center justify-between gap-1"
                            >
                              <span className="font-pixel text-[10px] text-slate-100 truncate">{def.name}</span>
                              <TypeBadge type={def.type} />
                            </div>
                          );
                        })}
                      </div>

                      {/* Held Items */}
                      {inspectedMon.heldItems.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {inspectedMon.heldItems.map((h) => {
                            const it = getItem(h.itemId);
                            return (
                              <span
                                key={h.itemId}
                                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-amber-200"
                              >
                                {it.icon} {it.name} {h.count > 1 ? `x${h.count}` : ''}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
