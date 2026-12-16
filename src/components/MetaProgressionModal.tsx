import React, { useState } from 'react';
import { X, Sparkles, Award, History, Star, Gem, CheckCircle2 } from 'lucide-react';
import { MetaSave } from '../types/pokemon';
import {
  ACHIEVEMENT_LIST,
  getSkillNextCost,
  getSkillRank,
  purchaseSkillNode,
  SKILL_TREE,
} from '../data/metaProgression';
import { getSpecies } from '../data/species';
import { BIOMES } from '../data/biomes';
import { SpriteImage } from './SpriteImage';
import { audio } from '../services/audio';

interface MetaProgressionModalProps {
  meta: MetaSave;
  onUpdateMeta: (meta: MetaSave) => void;
  onClose: () => void;
}

type MetaTab = 'skills' | 'achievements' | 'history' | 'mastery';

export const MetaProgressionModal: React.FC<MetaProgressionModalProps> = ({
  meta,
  onUpdateMeta,
  onClose,
}) => {
  const [tab, setTab] = useState<MetaTab>('skills');
  const shards = meta.metaShards ?? 0;
  const unlockedCount = Object.keys(meta.achievements ?? {}).length;
  const runHistory = meta.runHistory ?? [];
  const masteryEntries = Object.values(meta.speciesMastery ?? {}).sort((a, b) => b.xp - a.xp);

  const handleBuySkill = (skillId: string) => {
    const updated = purchaseSkillNode(meta, skillId);
    if (updated) {
      audio.playLevelUp();
      onUpdateMeta(updated);
    } else {
      audio.playCancel();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Meta Progression"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] bg-slate-900 pixel-panel rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-indigo-950 via-slate-900 to-fuchsia-950/70 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-5 h-5 text-fuchsia-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-pixel text-sm sm:text-base text-white truncate">
                SKILL TREE &amp; META PROGRESSION
              </h2>
              <div className="text-[11px] text-slate-300 flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1 text-cyan-300 font-pixel">
                  <Gem className="w-3.5 h-3.5" /> {shards} Meta Shards
                </span>
                <span className="text-amber-300">
                  Max Ascension: A{meta.maxAscensionUnlocked ?? 0}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audio.playCancel();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200"
            aria-label="Close Meta Progression"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 gap-1 p-2 bg-slate-950 border-b border-slate-800 shrink-0">
          {[
            { id: 'skills' as const, label: 'Skill Tree', icon: Sparkles },
            { id: 'achievements' as const, label: `Awards (${unlockedCount}/${ACHIEVEMENT_LIST.length})`, icon: Award },
            { id: 'history' as const, label: `History (${runHistory.length})`, icon: History },
            { id: 'mastery' as const, label: `Mastery (${masteryEntries.length})`, icon: Star },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                audio.playBlip();
                setTab(id);
              }}
              className={`min-h-[38px] px-2 py-1.5 rounded font-pixel text-[10px] flex items-center justify-center gap-1.5 transition ${
                tab === id
                  ? 'bg-indigo-600 text-white border border-indigo-300'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
          {tab === 'skills' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SKILL_TREE.map((skill) => {
                const rank = getSkillRank(meta, skill.id);
                const maxed = rank >= skill.maxRank;
                const cost = getSkillNextCost(skill, rank);
                const canAfford = !maxed && shards >= cost;
                const branchColor =
                  skill.branch === 'offense'
                    ? 'border-rose-500/50 text-rose-300'
                    : skill.branch === 'tactics'
                      ? 'border-sky-500/50 text-sky-300'
                      : 'border-amber-500/50 text-amber-300';
                return (
                  <div
                    key={skill.id}
                    className={`bg-slate-950/90 border-2 ${branchColor.split(' ')[0]} rounded-xl p-3 flex flex-col justify-between gap-2`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-pixel text-xs text-white flex items-center gap-1.5">
                          <span className="text-base">{skill.icon}</span>
                          {skill.name}
                        </span>
                        <span className="font-pixel text-[10px] text-amber-300">
                          {rank}/{skill.maxRank}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">{skill.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuySkill(skill.id)}
                      className={`pixel-btn w-full rounded font-pixel text-[10px] border ${
                        maxed
                          ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                          : canAfford
                            ? 'bg-indigo-600 hover:bg-indigo-500 border-indigo-300 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                      }`}
                    >
                      {maxed ? 'MAXED' : `Upgrade (${cost} Shards)`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ACHIEVEMENT_LIST.map((ach) => {
                const unlock = meta.achievements?.[ach.id];
                return (
                  <div
                    key={ach.id}
                    className={`p-3 rounded-xl border-2 flex items-start gap-3 ${
                      unlock
                        ? 'bg-emerald-950/35 border-emerald-500/60'
                        : 'bg-slate-950/75 border-slate-800 opacity-75'
                    }`}
                  >
                    <span className="text-2xl leading-none shrink-0">{ach.icon}</span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-pixel text-xs text-white">{ach.name}</span>
                        {unlock && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-300">{ach.description}</p>
                      <div className="text-[10px] text-cyan-300 font-mono">
                        Reward: +{ach.shardReward} Shards · +{ach.voucherReward} Voucher(s)
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'history' && (
            runHistory.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No completed or ended runs recorded yet. Finish a run to see detailed run history here!
              </div>
            ) : (
              <div className="space-y-2">
                {runHistory.map((r) => (
                  <div
                    key={r.runId}
                    className={`p-3 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      r.outcome === 'victory'
                        ? 'bg-amber-950/30 border-amber-500/60'
                        : 'bg-slate-950/80 border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 rounded font-pixel text-[9px] uppercase ${
                            r.outcome === 'victory' ? 'bg-amber-500 text-slate-950' : 'bg-rose-700 text-white'
                          }`}
                        >
                          {r.outcome}
                        </span>
                        <span className="font-pixel text-xs text-white">
                          Wave {r.waveReached} · {BIOMES[r.biomeId]?.name ?? r.biomeId}
                        </span>
                        <span className="text-[10px] text-slate-400 uppercase">
                          {r.difficulty} {r.ascensionLevel > 0 ? `A${r.ascensionLevel}` : ''}
                          {r.corruptedWorld ? ' · CORRUPTED' : ''}
                          {r.dailyDateKey ? ` · DAILY ${r.dailyDateKey}` : ''}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(r.endedAt).toLocaleString()} · Caught {r.pokemonCaught} · {r.goldFinal}G
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {r.partySpeciesIds.map((spId, i) => (
                        <SpriteImage key={`${r.runId}_${i}`} speciesId={spId} variant="icon" className="w-8 h-8" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'mastery' && (
            masteryEntries.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                Win battles with your Pokémon to build Species Mastery XP and unlock Mastery Ranks!
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {masteryEntries.slice(0, 48).map((entry) => {
                  const sp = getSpecies(entry.speciesId);
                  return (
                    <div
                      key={entry.speciesId}
                      className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex items-center gap-2"
                    >
                      <SpriteImage speciesId={entry.speciesId} variant="icon" className="w-10 h-10 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-pixel text-[10px] text-white truncate">{sp.name}</div>
                        <div className="text-[10px] text-amber-300 font-pixel">Rank {entry.rank}/5</div>
                        <div className="text-[9px] text-slate-400 font-mono">
                          {entry.xp} XP · {entry.wins}W
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
