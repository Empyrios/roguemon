import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles, Award, History, Star, Gem, CheckCircle2, Lock, ArrowRight } from 'lucide-react';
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
import { RollingCounter, SpringTabBar } from './ui/VisualPrimitives';
import { audio } from '../services/audio';

interface MetaProgressionModalProps {
  meta: MetaSave;
  onUpdateMeta: (meta: MetaSave) => void;
  onClose: () => void;
}

type MetaTab = 'skills' | 'achievements' | 'history' | 'mastery';

const BRANCH_META = {
  offense: {
    label: 'Offense Branch',
    accent: 'text-rose-300',
    border: 'border-rose-500/55',
    line: '#f43f5e',
    bg: 'from-rose-950/35 to-slate-950/90',
  },
  tactics: {
    label: 'Tactics Branch',
    accent: 'text-sky-300',
    border: 'border-sky-500/55',
    line: '#38bdf8',
    bg: 'from-sky-950/35 to-slate-950/90',
  },
  fortune: {
    label: 'Fortune Branch',
    accent: 'text-amber-300',
    border: 'border-amber-500/55',
    line: '#fbbf24',
    bg: 'from-amber-950/35 to-slate-950/90',
  },
} as const;

export const MetaProgressionModal: React.FC<MetaProgressionModalProps> = ({
  meta,
  onUpdateMeta,
  onClose,
}) => {
  const [tab, setTab] = useState<MetaTab>('skills');
  const [selectedSkillId, setSelectedSkillId] = useState<string>(SKILL_TREE[0]?.id ?? '');
  const [justUpgradedId, setJustUpgradedId] = useState<string | null>(null);
  const reducedMotion = Boolean(meta.settings.reducedMotion);

  const shards = meta.metaShards ?? 0;
  const unlockedCount = Object.keys(meta.achievements ?? {}).length;
  const runHistory = meta.runHistory ?? [];
  const masteryEntries = Object.values(meta.speciesMastery ?? {}).sort((a, b) => b.xp - a.xp);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleBuySkill = (skillId: string) => {
    const updated = purchaseSkillNode(meta, skillId);
    if (updated) {
      audio.playLevelUp();
      onUpdateMeta(updated);
      setJustUpgradedId(skillId);
      window.setTimeout(() => setJustUpgradedId(null), 900);
    } else {
      audio.playCancel();
    }
  };

  const selectedSkill = SKILL_TREE.find((s) => s.id === selectedSkillId) ?? SKILL_TREE[0];
  const selectedRank = selectedSkill ? getSkillRank(meta, selectedSkill.id) : 0;
  const selectedMaxed = selectedSkill ? selectedRank >= selectedSkill.maxRank : false;
  const selectedCost = selectedSkill ? getSkillNextCost(selectedSkill, selectedRank) : 0;
  const selectedCanAfford = Boolean(selectedSkill && !selectedMaxed && shards >= selectedCost);

  const branches = (['offense', 'tactics', 'fortune'] as const).map((branchKey) => ({
    key: branchKey,
    meta: BRANCH_META[branchKey],
    nodes: SKILL_TREE.filter((s) => s.branch === branchKey),
  }));

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Meta Progression"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92dvh] rpg-window rounded-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 bg-[#0c1020]/95 border-b border-[#e8b95b]/25 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-5 h-5 text-fuchsia-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-pixel text-sm sm:text-base text-white truncate">
                SKILL TREE &amp; META PROGRESSION
              </h2>
              <div className="text-[11px] text-slate-300 flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1 text-cyan-300 font-pixel">
                  <Gem className="w-3.5 h-3.5" />
                  <RollingCounter value={shards} suffix=" Meta Shards" reducedMotion={reducedMotion} />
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

        {/* Spring Sliding Tabs */}
        <div className="p-2 bg-slate-950/90 border-b border-slate-800 shrink-0">
          <SpringTabBar
            layoutGroupId="meta-tabs"
            activeId={tab}
            reducedMotion={reducedMotion}
            onChange={(id) => {
              audio.playBlip();
              setTab(id);
            }}
            tabs={[
              { id: 'skills', label: 'Skill Tree', icon: <Sparkles className="w-3.5 h-3.5" /> },
              {
                id: 'achievements',
                label: 'Awards',
                icon: <Award className="w-3.5 h-3.5" />,
                badge: `${unlockedCount}/${ACHIEVEMENT_LIST.length}`,
              },
              {
                id: 'history',
                label: 'History',
                icon: <History className="w-3.5 h-3.5" />,
                badge: runHistory.length,
              },
              {
                id: 'mastery',
                label: 'Mastery',
                icon: <Star className="w-3.5 h-3.5" />,
                badge: masteryEntries.length,
              },
            ]}
          />
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
          {tab === 'skills' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* Branching Skill Tree Graph (2 cols on desktop) */}
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {branches.map((branch) => (
                  <div
                    key={branch.key}
                    className={`rounded-xl border ${branch.meta.border} bg-gradient-to-b ${branch.meta.bg} p-2.5 flex flex-col gap-2`}
                  >
                    <div className={`font-pixel text-[10px] uppercase text-center pb-1 border-b border-slate-800 ${branch.meta.accent}`}>
                      {branch.meta.label}
                    </div>
                    <div className="flex flex-col items-stretch">
                      {branch.nodes.map((skill, idx) => {
                        const rank = getSkillRank(meta, skill.id);
                        const maxed = rank >= skill.maxRank;
                        const cost = getSkillNextCost(skill, rank);
                        const canAfford = !maxed && shards >= cost;
                        const isSelected = selectedSkill?.id === skill.id;
                        const isJustUpgraded = justUpgradedId === skill.id;
                        const prevNode = idx > 0 ? branch.nodes[idx - 1] : null;
                        const prevRank = prevNode ? getSkillRank(meta, prevNode.id) : 1;

                        return (
                          <React.Fragment key={skill.id}>
                            {/* Animated Branch Connector Line between tiers */}
                            {idx > 0 && (
                              <div className="flex justify-center py-0.5" aria-hidden="true">
                                <svg width="24" height="20" viewBox="0 0 24 20">
                                  <line
                                    x1="12"
                                    y1="0"
                                    x2="12"
                                    y2="20"
                                    stroke={prevRank > 0 ? branch.meta.line : '#334155'}
                                    strokeWidth={prevRank > 0 ? '3' : '2'}
                                    strokeDasharray={prevRank > 0 ? undefined : '4 3'}
                                    opacity={prevRank > 0 ? 0.9 : 0.45}
                                  />
                                </svg>
                              </div>
                            )}
                            <motion.button
                              type="button"
                              animate={
                                isJustUpgraded && !reducedMotion
                                  ? { scale: [1, 1.06, 1] }
                                  : { scale: 1 }
                              }
                              transition={{ duration: 0.3 }}
                              onClick={() => {
                                audio.playBlip();
                                setSelectedSkillId(skill.id);
                              }}
                              className={`text-left rounded-xl border-2 p-2.5 transition relative ${
                                isSelected
                                  ? 'ring-2 ring-amber-300 border-white bg-slate-900'
                                  : maxed
                                    ? 'bg-emerald-950/45 border-emerald-400/75'
                                    : canAfford
                                      ? 'bg-slate-950/90 border-indigo-400/80 hover:border-amber-300'
                                      : 'bg-slate-950/65 border-slate-800 opacity-80'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-pixel text-[11px] text-white flex items-center gap-1.5 min-w-0">
                                  <span className="text-base shrink-0">{skill.icon}</span>
                                  <span className="truncate">{skill.name}</span>
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded font-pixel text-[8px] shrink-0 ${
                                    maxed
                                      ? 'bg-emerald-500 text-slate-950'
                                      : canAfford
                                        ? 'bg-indigo-500 text-white'
                                        : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {maxed ? 'MAX' : `${rank}/${skill.maxRank}`}
                                </span>
                              </div>
                              {/* Rank Pips */}
                              <div className="flex items-center gap-1 mt-1.5" aria-hidden="true">
                                {Array.from({ length: skill.maxRank }).map((_, pip) => (
                                  <span
                                    key={pip}
                                    className={`h-1.5 flex-1 rounded-full ${
                                      pip < rank
                                        ? 'bg-emerald-400'
                                        : pip === rank && canAfford
                                          ? 'bg-amber-400/70'
                                          : 'bg-slate-800'
                                    }`}
                                  />
                                ))}
                              </div>
                              <div className="mt-1 flex items-center justify-between text-[9px] font-pixel">
                                <span className={maxed ? 'text-emerald-300' : canAfford ? 'text-amber-300' : 'text-slate-500'}>
                                  {maxed ? '✓ Unlocked Max' : canAfford ? `● Ready (${cost} Shards)` : `🔒 Need ${cost} Shards`}
                                </span>
                              </div>
                            </motion.button>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Right Column: Upgrade Preview Inspector (Issue #126) */}
              {selectedSkill && (
                <div className="bg-slate-950/90 border-2 border-indigo-400/60 rounded-xl p-3.5 flex flex-col justify-between gap-3 h-fit lg:sticky lg:top-0">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{selectedSkill.icon}</span>
                        <div>
                          <div className="font-pixel text-[9px] text-indigo-300 uppercase">
                            {BRANCH_META[selectedSkill.branch].label}
                          </div>
                          <h3 className="font-pixel text-sm text-white">{selectedSkill.name}</h3>
                        </div>
                      </div>
                      <span className="font-pixel text-xs text-amber-300">
                        Rank {selectedRank}/{selectedSkill.maxRank}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{selectedSkill.description}</p>

                    {/* Current -> Next Rank Preview */}
                    <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 space-y-1.5">
                      <div className="font-pixel text-[9px] text-slate-400 uppercase">Upgrade Preview</div>
                      <div className="flex items-center justify-between gap-2 text-xs font-pixel">
                        <span className="text-slate-300">Rank {selectedRank}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className={selectedMaxed ? 'text-emerald-300' : 'text-amber-300'}>
                          {selectedMaxed ? 'MAXED' : `Rank ${selectedRank + 1}`}
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-300">
                        {selectedMaxed
                          ? 'Maximum permanent bonus active across all future runs.'
                          : `Grants +1 permanent rank immediately for ${selectedCost} Meta Shards.`}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] bg-slate-900/60 rounded px-2.5 py-1.5 border border-slate-800">
                      <span className="text-slate-400">Your Shards</span>
                      <span className="font-pixel text-cyan-300">{shards}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!selectedCanAfford}
                    onClick={() => handleBuySkill(selectedSkill.id)}
                    className={`pixel-btn w-full rounded-lg font-pixel text-xs border-2 flex items-center justify-center gap-1.5 ${
                      selectedMaxed
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                        : selectedCanAfford
                          ? 'bg-indigo-600 hover:bg-indigo-500 border-indigo-300 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-500'
                    }`}
                  >
                    {selectedMaxed ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> MAX RANK UNLOCKED
                      </>
                    ) : selectedCanAfford ? (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" /> Upgrade ({selectedCost} Shards)
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" /> Need {selectedCost} Shards
                      </>
                    )}
                  </button>
                </div>
              )}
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
