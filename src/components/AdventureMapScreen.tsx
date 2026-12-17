import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, Coins, Sparkles, Dna, Home, Info, ZoomIn, ZoomOut, Map as MapIcon, ShieldAlert } from 'lucide-react';
import { AdventureMapNode, MapNodeType, PokemonInstance, RunState } from '../types/pokemon';
import { BIOMES } from '../data/biomes';
import { getReachableNodeIds, NODE_META } from '../engine/mapGenerator';
import { getSpecies } from '../data/species';
import { SpriteImage } from './SpriteImage';
import { PokemonInspectModal } from './InspectModal';
import { RollingCounter, SaveStatusPill } from './ui/VisualPrimitives';
import { audio } from '../services/audio';

type MapZoomLevel = 'overview' | 'standard' | 'detail';

const NODE_RISK_REWARD: Partial<Record<MapNodeType, { risk: string; reward: string }>> = {
  wild: { risk: 'Low', reward: 'EXP + Catch' },
  trainer: { risk: 'Medium', reward: 'EXP + Gold' },
  elite: { risk: 'High', reward: 'Rare Loot + High EXP' },
  boss: { risk: 'Extreme', reward: 'Act Clear + Boss Chest' },
  rival: { risk: 'High', reward: 'Rival Bounty + EXP' },
  mystery: { risk: 'Variable', reward: 'Choice Outcome' },
  secret: { risk: 'High', reward: 'Secret Discovery' },
  pokecenter: { risk: 'Safe', reward: 'Full Party Heal' },
  rest_camp: { risk: 'Safe', reward: 'Rest & Recovery' },
  shop: { risk: 'Safe', reward: 'Items & Gear' },
  black_market: { risk: 'Risky', reward: 'Rare Deals' },
  treasure: { risk: 'Safe', reward: 'Free Relic / Loot' },
  ancient_vault: { risk: 'Medium', reward: 'Relic Vault' },
  observatory: { risk: 'Safe', reward: 'Route Intel' },
  auction_house: { risk: 'Variable', reward: 'Exclusive Gear' },
  battle_arena: { risk: 'High', reward: 'Arena Rewards' },
  research_facility: { risk: 'Safe', reward: 'Upgrades' },
  biome_fork: { risk: 'Transition', reward: 'Next Biome' },
};

interface AdventureMapScreenProps {
  run: RunState;
  partnerVoteNodeId?: string | null;
  reducedMotion?: boolean;
  onSelectNode: (node: AdventureMapNode) => void;
  onSelectLead: (partyIndex: number) => void;
  onOpenFusionLab: () => void;
  onReturnToTitle: () => void;
}

export const AdventureMapScreen: React.FC<AdventureMapScreenProps> = ({
  run,
  partnerVoteNodeId,
  reducedMotion = false,
  onSelectNode,
  onSelectLead,
  onOpenFusionLab,
  onReturnToTitle,
}) => {
  const [hoveredNode, setHoveredNode] = useState<AdventureMapNode | null>(null);
  const [inspectMon, setInspectMon] = useState<PokemonInstance | null>(null);
  const [zoom, setZoom] = useState<MapZoomLevel>('standard');
  const [travellingTo, setTravellingTo] = useState<AdventureMapNode | null>(null);

  const map = run.adventureMap;
  if (!map) return null;

  const biome = BIOMES[map.biomeId];
  const reachable = getReachableNodeIds(map);
  const completedSet = new Set(map.completedNodeIds);
  const leadMon = run.party[run.activePartyIndex] ?? run.party[0];

  // Coordinate projection for 10 rows (bottom = Row 0 start, top = Row 9 biome fork)
  const getNodePos = (node: AdventureMapNode) => {
    const xPct = node.row === 8 ? 50 : node.row === 9 ? 20 + node.col * 30 : 14 + node.col * 24;
    const yPct = 92 - node.row * 9.3;
    return { xPct, yPct };
  };

  const nodeById = new Map(map.nodes.map((n) => [n.id, n]));
  const currentNode = map.currentNodeId ? nodeById.get(map.currentNodeId) ?? null : null;
  const avatarNode = travellingTo ?? currentNode;
  const avatarPos = avatarNode ? getNodePos(avatarNode) : null;

  const mapHeightClass =
    zoom === 'overview'
      ? 'min-h-[480px]'
      : zoom === 'detail'
        ? 'min-h-[820px]'
        : 'min-h-[640px]';

  const handleNodeClick = (node: AdventureMapNode) => {
    if (!reachable.has(node.id) || travellingTo) return;
    audio.playConfirm();
    if (reducedMotion) {
      onSelectNode(node);
      return;
    }
    setTravellingTo(node);
    window.setTimeout(() => {
      setTravellingTo(null);
      onSelectNode(node);
    }, 280);
  };

  const cycleZoom = (dir: 1 | -1) => {
    const order: MapZoomLevel[] = ['overview', 'standard', 'detail'];
    const idx = order.indexOf(zoom);
    const next = order[Math.max(0, Math.min(order.length - 1, idx + dir))];
    if (next !== zoom) {
      audio.playBlip();
      setZoom(next);
    }
  };

  const actProgressPct = Math.min(100, Math.round((completedSet.size / Math.max(1, 10)) * 100));

  return (
    <div className="relative h-[100dvh] w-full flex flex-col bg-slate-950 safe-top safe-bottom safe-x overflow-hidden select-none">
      {/* Biome Atmospheric Background */}
      <img
        src={`./backgrounds/${map.biomeId}.jpg`}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-28 pixelated pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/88 via-slate-950/60 to-slate-950/94 pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 px-3.5 py-2 bg-[#0a0e1d]/92 backdrop-blur-md border-b border-[#e8b95b]/30 shadow-[0_6px_24px_rgba(2,6,23,0.75)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-pixel text-xs sm:text-sm text-white truncate flex items-center gap-2">
              <span>
                ACT {map.act} · {biome.name}
              </span>
              <span className="hidden md:inline-flex">
                <SaveStatusPill savedAt={run.updatedAt} compact />
              </span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-2 flex-wrap">
              <span>Wave {run.wave}</span>
              <span>Cap Lv.{run.levelCap}</span>
              <span>Progress {actProgressPct}%</span>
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
          {/* Semantic Zoom Controls (Issue #129) */}
          <div
            className="hidden sm:flex items-center bg-slate-950/90 border border-slate-700 rounded-lg p-0.5"
            role="group"
            aria-label="Map semantic zoom"
          >
            <button
              type="button"
              onClick={() => cycleZoom(-1)}
              disabled={zoom === 'overview'}
              className="p-1.5 rounded text-slate-300 hover:text-white disabled:opacity-35"
              aria-label="Zoom out map"
              title="Zoom Out (Overview)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 font-pixel text-[9px] text-amber-300 uppercase">{zoom}</span>
            <button
              type="button"
              onClick={() => cycleZoom(1)}
              disabled={zoom === 'detail'}
              className="p-1.5 rounded text-slate-300 hover:text-white disabled:opacity-35"
              aria-label="Zoom in map"
              title="Zoom In (Detail)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 bg-amber-500/15 border border-amber-400/60 px-2 py-1 rounded font-pixel text-[11px] text-amber-300">
            <Coins className="w-3.5 h-3.5" />
            <RollingCounter value={run.gold} suffix="G" reducedMotion={reducedMotion} />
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
            aria-label="Save and Return to Title"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Interactive Map Canvas */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col items-center gap-2">
          {/* Mobile Semantic Zoom Pill Bar */}
          <div className="flex sm:hidden items-center justify-center gap-1 bg-slate-900/90 border border-slate-700 rounded-lg p-1 w-full max-w-2xl">
            {(['overview', 'standard', 'detail'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => {
                  audio.playBlip();
                  setZoom(level);
                }}
                className={`flex-1 py-1 rounded font-pixel text-[9px] uppercase ${
                  zoom === level ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <div
            className={`relative w-full max-w-2xl ${mapHeightClass} h-full bg-gradient-to-b from-amber-950/30 via-slate-950/78 to-amber-950/30 border-2 border-amber-500/45 rounded-2xl overflow-hidden shadow-[0_0_45px_rgba(245,158,11,0.14)] transition-[min-height] duration-300`}
          >
            {/* Illustrated Fantasy Cartographic Grid & Compass Watermark */}
            <div
              className="absolute inset-0 pointer-events-none opacity-12"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 50%, rgba(251,191,36,0.38) 0%, transparent 58%), repeating-linear-gradient(45deg, rgba(251,191,36,0.09) 0px, rgba(251,191,36,0.09) 1px, transparent 1px, transparent 26px)',
              }}
            />

            {/* Biome & Act Cartographic Banner inside canvas */}
            <div className="absolute top-2 left-3 z-10 pointer-events-none flex items-center gap-1.5 bg-slate-950/80 border border-amber-500/35 rounded-md px-2 py-0.5 text-[9px] font-pixel text-amber-200/90">
              <MapIcon className="w-3 h-3 text-amber-400" />
              <span>{biome.name} Route</span>
            </div>

            {/* SVG Curved Route Paths */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
              {map.nodes.map((node) => {
                const from = getNodePos(node);
                return node.connections.map((targetId) => {
                  const target = nodeById.get(targetId);
                  if (!target) return null;
                  const to = getNodePos(target);
                  const isActivePath =
                    (node.id === map.currentNodeId || (map.currentNodeId === null && node.row === 0)) &&
                    reachable.has(target.id);
                  const isCompletedEdge =
                    completedSet.has(node.id) && completedSet.has(target.id);
                  const midY = (from.yPct + to.yPct) / 2;
                  const d = `M ${from.xPct} ${from.yPct} C ${from.xPct} ${midY}, ${to.xPct} ${midY}, ${to.xPct} ${to.yPct}`;

                  return (
                    <path
                      key={`${node.id}-${target.id}`}
                      d={d}
                      fill="none"
                      stroke={
                        isActivePath
                          ? '#facc15'
                          : isCompletedEdge
                            ? '#34d399'
                            : '#475569'
                      }
                      strokeWidth={isActivePath ? 0.75 : isCompletedEdge ? 0.55 : 0.35}
                      strokeDasharray={isActivePath ? '2.2 1.4' : undefined}
                      className={isActivePath ? 'animate-map-dash' : undefined}
                      opacity={isActivePath ? 0.96 : isCompletedEdge ? 0.85 : 0.42}
                    />
                  );
                });
              })}
            </svg>

            {/* Animated Player Lead Avatar Marker */}
            {avatarPos && leadMon && (
              <motion.div
                initial={false}
                animate={{ left: `${avatarPos.xPct}%`, top: `${avatarPos.yPct}%` }}
                transition={
                  reducedMotion
                    ? { duration: 0.01 }
                    : { type: 'spring', stiffness: 260, damping: 24 }
                }
                className="absolute z-30 pointer-events-none -translate-x-1/2 -translate-y-[125%]"
              >
                <div className="relative flex flex-col items-center">
                  <div className="w-9 h-9 rounded-full bg-slate-950/90 border-2 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.75)] flex items-center justify-center overflow-hidden">
                    <SpriteImage
                      speciesId={leadMon.speciesId}
                      variant="icon"
                      shiny={leadMon.shiny}
                      shinyTier={leadMon.shinyTier}
                      customFormId={leadMon.customFormId}
                      className="w-8 h-8"
                    />
                  </div>
                  <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-emerald-400 -mt-0.5" />
                </div>
              </motion.div>
            )}

            {/* Interactive Nodes (Semantic Zoom Aware) */}
            {map.nodes.map((node) => {
              const { xPct, yPct } = getNodePos(node);
              const meta = NODE_META[node.type];
              const isReachable = reachable.has(node.id);
              const isCurrent = map.currentNodeId === node.id;
              const isDone = completedSet.has(node.id);
              const rr = NODE_RISK_REWARD[node.type];

              return (
                <button
                  key={node.id}
                  disabled={!isReachable || Boolean(travellingTo)}
                  onMouseEnter={() => setHoveredNode(node)}
                  onFocus={() => setHoveredNode(node)}
                  onClick={() => handleNodeClick(node)}
                  style={{
                    left: `${xPct}%`,
                    top: `${yPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  aria-label={`${node.label} (${isReachable ? 'Available' : isDone ? 'Completed' : 'Locked'})`}
                  className={`absolute flex flex-col items-center justify-center rounded-xl border-2 transition ${
                    zoom === 'overview'
                      ? 'px-1.5 py-1 min-w-[38px] min-h-[36px]'
                      : zoom === 'detail'
                        ? 'px-2.5 py-1.5 min-w-[82px] min-h-[58px]'
                        : 'px-2 py-1 min-w-[54px] min-h-[48px]'
                  } ${
                    isReachable
                      ? `${meta.color} ${meta.border} ring-2 ring-amber-300/85 shadow-[0_0_18px_rgba(250,204,21,0.48)] hover:scale-110 cursor-pointer z-20`
                      : isCurrent
                        ? 'bg-emerald-900 border-emerald-300 text-white z-20'
                        : isDone
                          ? 'bg-slate-800/80 border-emerald-600/60 text-slate-400 opacity-75 z-10'
                          : `${meta.color} border-slate-700 opacity-50 z-10`
                  }`}
                >
                  <span className={zoom === 'overview' ? 'text-sm leading-none' : 'text-lg leading-none'}>
                    {meta.icon}
                  </span>
                  {zoom !== 'overview' && (
                    <span className="font-pixel text-[8px] mt-0.5 max-w-[108px] truncate">
                      {node.label}
                    </span>
                  )}
                  {zoom === 'detail' && rr && (
                    <span className="text-[8px] text-amber-200/90 leading-tight mt-0.5 truncate max-w-[115px]">
                      {rr.risk} · {rr.reward}
                    </span>
                  )}
                  {isDone && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 font-pixel text-[9px] flex items-center justify-center">
                      ✓
                    </span>
                  )}
                  {partnerVoteNodeId === node.id && (
                    <span className="absolute -top-2 -left-2 px-1 py-0.5 rounded bg-sky-500 text-slate-950 font-pixel text-[7px] border border-sky-200 shadow">
                      P2 VOTE
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Sidebar / Bottom Bar: Node Preview + Party Status */}
        <div className="lg:w-80 bg-[#0a0e1d]/94 backdrop-blur-md border-t lg:border-t-0 lg:border-l border-[#e8b95b]/25 p-3 flex flex-col gap-3 shrink-0 max-h-[34dvh] lg:max-h-none overflow-y-auto">
          {/* Selected / Hovered Node Info */}
          <div className="rpg-window rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="font-pixel text-[10px] text-amber-300 uppercase truncate">
                {hoveredNode ? `${NODE_META[hoveredNode.type].icon} ${hoveredNode.label}` : 'Choose Your Next Route'}
              </span>
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            </div>
            <p className="text-xs text-slate-300 leading-snug">
              {hoveredNode
                ? NODE_META[hoveredNode.type].description
                : 'Select any highlighted glowing node to travel along the branching route. Use Overview / Standard / Detail zoom to inspect risk & rewards.'}
            </p>
            {hoveredNode && NODE_RISK_REWARD[hoveredNode.type] && (
              <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-950/70 border border-rose-500/40 font-pixel text-[8px] text-rose-200">
                  <ShieldAlert className="w-2.5 h-2.5" />
                  RISK: {NODE_RISK_REWARD[hoveredNode.type]!.risk}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/40 font-pixel text-[8px] text-emerald-200">
                  REWARD: {NODE_RISK_REWARD[hoveredNode.type]!.reward}
                </span>
              </div>
            )}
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
