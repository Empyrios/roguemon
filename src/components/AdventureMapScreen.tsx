import React, { useState } from 'react';
import { Compass, Coins, Sparkles, Dna, Home, Info } from 'lucide-react';
import { AdventureMapNode, PokemonInstance, RunState } from '../types/pokemon';
import { BIOMES } from '../data/biomes';
import { getReachableNodeIds, NODE_META } from '../engine/mapGenerator';
import { getSpecies } from '../data/species';
import { SpriteImage } from './SpriteImage';
import { PokemonInspectModal } from './InspectModal';
import { audio } from '../services/audio';

interface AdventureMapScreenProps {
  run: RunState;
  partnerVoteNodeId?: string | null;
  onSelectNode: (node: AdventureMapNode) => void;
  onSelectLead: (partyIndex: number) => void;
  onOpenFusionLab: () => void;
  onReturnToTitle: () => void;
}

export const AdventureMapScreen: React.FC<AdventureMapScreenProps> = ({
  run,
  partnerVoteNodeId,
  onSelectNode,
  onSelectLead,
  onOpenFusionLab,
  onReturnToTitle,
}) => {
  const [hoveredNode, setHoveredNode] = useState<AdventureMapNode | null>(null);
  const [inspectMon, setInspectMon] = useState<PokemonInstance | null>(null);

  const map = run.adventureMap;
  if (!map) return null;

  const biome = BIOMES[map.biomeId];
  const reachable = getReachableNodeIds(map);
  const completedSet = new Set(map.completedNodeIds);

  // Coordinate projection for 10 rows (bottom = Row 0 start, top = Row 9 biome fork)
  const getNodePos = (node: AdventureMapNode) => {
    const xPct = node.row === 8 ? 50 : node.row === 9 ? 20 + node.col * 30 : 14 + node.col * 24;
    const yPct = 92 - node.row * 9.3; // row 0 at bottom (92%), row 9 at top (8.3%)
    return { xPct, yPct };
  };

  const nodeById = new Map(map.nodes.map((n) => [n.id, n]));

  return (
    <div className="relative h-[100dvh] w-full flex flex-col bg-slate-950 safe-top safe-bottom safe-x overflow-hidden select-none">
      {/* Biome Atmospheric Background */}
      <img
        src={`./backgrounds/${map.biomeId}.jpg`}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-25 pixelated pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-950/65 to-slate-950/95 pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 px-3 py-2 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-pixel text-xs sm:text-sm text-white truncate">
              ACT {map.act} · {biome.name}
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-2 flex-wrap">
              <span>Wave {run.wave}</span>
              <span>Cap Lv.{run.levelCap}</span>
              {run.rival && <span className="text-rose-300">Rival: {run.rival.name}</span>}
              {run.activeQuest && !run.activeQuest.completed && (
                <span className="text-amber-300">
                  📜 {run.activeQuest.title} ({run.activeQuest.progress}/{run.activeQuest.targetCount})
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 bg-amber-500/15 border border-amber-400/60 px-2 py-1 rounded font-pixel text-[11px] text-amber-300">
            <Coins className="w-3.5 h-3.5" />
            {run.gold}G
          </div>
          <button
            onClick={() => {
              audio.playBlip();
              onOpenFusionLab();
            }}
            className="min-h-[38px] px-2.5 rounded bg-fuchsia-950/80 hover:bg-fuchsia-900 border border-fuchsia-400/70 font-pixel text-[10px] text-fuchsia-200 flex items-center gap-1"
            title="Open Fusion Lab"
          >
            <Dna className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Fusion</span>
            <span className="text-amber-300">({run.dnaSplicers ?? 0})</span>
          </button>
          <button
            onClick={() => {
              audio.playCancel();
              onReturnToTitle();
            }}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300"
            title="Save & Return to Title"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Interactive Map Canvas */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex justify-center">
          <div className="relative w-full max-w-2xl min-h-[620px] h-full bg-gradient-to-b from-amber-950/25 via-slate-950/75 to-amber-950/25 border-2 border-amber-500/40 rounded-xl overflow-hidden shadow-[0_0_40px_rgba(245,158,11,0.12)]">
            {/* Illustrated Fantasy Cartographic Compass Watermark (HYP-156) */}
            <div
              className="absolute inset-0 pointer-events-none opacity-10"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 50%, rgba(251,191,36,0.35) 0%, transparent 55%), repeating-linear-gradient(45deg, rgba(251,191,36,0.08) 0px, rgba(251,191,36,0.08) 1px, transparent 1px, transparent 28px)',
              }}
            />
            {/* SVG Connection Paths */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {map.nodes.map((node) => {
                const from = getNodePos(node);
                return node.connections.map((targetId) => {
                  const target = nodeById.get(targetId);
                  if (!target) return null;
                  const to = getNodePos(target);
                  const isActivePath =
                    node.id === map.currentNodeId && reachable.has(target.id);
                  const isCompletedEdge =
                    completedSet.has(node.id) && completedSet.has(target.id);

                  return (
                    <line
                      key={`${node.id}-${target.id}`}
                      x1={`${from.xPct}%`}
                      y1={`${from.yPct}%`}
                      x2={`${to.xPct}%`}
                      y2={`${to.yPct}%`}
                      stroke={
                        isActivePath
                          ? '#facc15'
                          : isCompletedEdge
                            ? '#34d399'
                            : '#475569'
                      }
                      strokeWidth={isActivePath ? 3.5 : isCompletedEdge ? 2.5 : 1.75}
                      strokeDasharray={isActivePath ? '6 4' : undefined}
                      opacity={isActivePath ? 0.95 : isCompletedEdge ? 0.85 : 0.45}
                    />
                  );
                });
              })}
            </svg>

            {/* Interactive Nodes */}
            {map.nodes.map((node) => {
              const { xPct, yPct } = getNodePos(node);
              const meta = NODE_META[node.type];
              const isReachable = reachable.has(node.id);
              const isCurrent = map.currentNodeId === node.id;
              const isDone = completedSet.has(node.id);

              return (
                <button
                  key={node.id}
                  disabled={!isReachable}
                  onMouseEnter={() => setHoveredNode(node)}
                  onFocus={() => setHoveredNode(node)}
                  onClick={() => {
                    if (!isReachable) return;
                    audio.playConfirm();
                    onSelectNode(node);
                  }}
                  style={{
                    left: `${xPct}%`,
                    top: `${yPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute flex flex-col items-center justify-center rounded-xl border-2 transition px-2 py-1 min-w-[54px] min-h-[48px] ${
                    isReachable
                      ? `${meta.color} ${meta.border} ring-2 ring-amber-300/80 shadow-[0_0_16px_rgba(250,204,21,0.45)] hover:scale-110 cursor-pointer z-20`
                      : isCurrent
                        ? 'bg-emerald-900 border-emerald-300 text-white z-20'
                        : isDone
                          ? 'bg-slate-800/80 border-emerald-600/60 text-slate-400 opacity-75 z-10'
                          : `${meta.color} border-slate-700 opacity-50 z-10`
                  }`}
                >
                  <span className="text-lg leading-none">{meta.icon}</span>
                  <span className="font-pixel text-[8px] mt-0.5 max-w-[108px] truncate">
                    {node.label}
                  </span>
                  {isDone && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 font-pixel text-[9px] flex items-center justify-center">
                      ✓
                    </span>
                  )}
                  {partnerVoteNodeId === node.id && (
                    <span className="absolute -top-2 -left-2 px-1 py-0.5 rounded bg-sky-500 text-slate-950 font-pixel text-[7px] border border-sky-200 shadow">
                      P2
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Sidebar / Bottom Bar: Node Preview + Party Status */}
        <div className="lg:w-80 bg-slate-900/95 border-t lg:border-t-0 lg:border-l border-slate-800 p-3 flex flex-col gap-3 shrink-0 max-h-[34dvh] lg:max-h-none overflow-y-auto">
          {/* Selected / Hovered Node Info */}
          <div className="bg-slate-950/90 border border-slate-700 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[10px] text-amber-300 uppercase">
                {hoveredNode ? `${NODE_META[hoveredNode.type].icon} ${hoveredNode.label}` : 'Choose Your Next Route'}
              </span>
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <p className="text-xs text-slate-300">
              {hoveredNode
                ? NODE_META[hoveredNode.type].description
                : 'Tap any highlighted glowing node to advance along the branching route. Plan ahead for Bosses, Rivals, and Poké Centres!'}
            </p>
          </div>

          {/* Party Strip */}
          <div className="space-y-1.5">
            <div className="font-pixel text-[10px] text-slate-400 uppercase">
              Your Party ({run.party.length}/6) · Click healthy to set Lead
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
              {run.party.map((mon, idx) => {
                const sp = getSpecies(mon.speciesId);
                const pct = Math.round((mon.hp / Math.max(1, mon.maxHp)) * 100);
                const isLead = idx === run.activePartyIndex && mon.hp > 0;
                return (
                  <div
                    key={mon.uid}
                    onClick={() => {
                      if (mon.hp > 0) {
                        audio.playBlip();
                        onSelectLead(idx);
                      } else {
                        setInspectMon(mon);
                      }
                    }}
                    className={`cursor-pointer rounded-lg p-1.5 flex items-center justify-between gap-2 border-2 transition ${
                      isLead
                        ? 'bg-emerald-950/50 border-emerald-400'
                        : mon.hp <= 0
                          ? 'bg-slate-950/60 border-rose-900/70 opacity-65'
                          : 'bg-slate-950/80 hover:bg-slate-800 border-slate-800 hover:border-amber-400/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <SpriteImage
                        speciesId={mon.speciesId}
                        variant="icon"
                        shiny={mon.shiny}
                        shinyTier={mon.shinyTier}
                        customFormId={mon.customFormId}
                        className="w-8 h-8 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="font-pixel text-[10px] text-white truncate">
                            {mon.fusion ? mon.fusion.fusedName : sp.name}
                          </span>
                          {isLead && (
                            <span className="px-1 py-0.2 rounded-sm bg-emerald-500/20 border border-emerald-400/70 font-pixel text-[7px] text-emerald-300 shrink-0">
                              LEAD
                            </span>
                          )}
                        </div>
                        <div className="text-[9px] font-pixel text-slate-400">
                          Lv.{mon.level} · {mon.hp}/{mon.maxHp} HP
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <div className="w-10 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${pct > 50 ? 'bg-emerald-400' : pct > 22 ? 'bg-amber-400' : 'bg-rose-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectMon(mon);
                        }}
                        aria-label={`Inspect ${sp.name}`}
                        className="p-0.5 text-slate-400 hover:text-amber-300"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {inspectMon && <PokemonInspectModal pokemon={inspectMon} onClose={() => setInspectMon(null)} />}
    </div>
  );
};
