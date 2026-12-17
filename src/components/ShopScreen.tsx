import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, ArrowRightLeft, Coins, Sparkles, ArrowRight, Info, FastForward } from 'lucide-react';
import { MoveUpgradeKind, PokemonInstance, RunState } from '../types/pokemon';
import { getItem, RARITY_META, SHOP_ITEMS } from '../data/items';
import { getMove } from '../data/moves';
import { MOVE_UPGRADE_DEFS } from '../data/exceptionalCreatures';
import { getActiveRelicDefs, getRelic, getTeamSynergySummary, MAX_RELIC_SLOTS } from '../data/relics';
import { getSpecies } from '../data/species';
import { getCustomForm } from '../data/customForms';
import { BIOMES } from '../data/biomes';
import { getRerollCost } from '../engine/runEngine';
import { SpriteImage } from './SpriteImage';
import { PokemonInspectModal } from './InspectModal';
import { handleSpotlightMove, RARITY_VISUALS, RarityBadge, resolveRarityTier, RollingCounter, SaveStatusPill } from './ui/VisualPrimitives';
import { audio } from '../services/audio';

interface ShopScreenProps {
  run: RunState;
  hatchedNotices: Array<{ speciesId: number; shiny: boolean; candies: number }>;
  reducedMotion?: boolean;
  onBuyShopItem: (itemId: string, targetPartyIndex?: number) => { ok: boolean; message: string };
  onClaimLoot: (optionId: string, targetPartyIndex?: number) => { ok: boolean; message: string };
  onReroll: () => boolean;
  onTransferItem: (fromIdx: number, toIdx: number, itemId: string) => void;
  onSelectLead: (partyIndex: number) => void;
  onUpgradeMove?: (partyIdx: number, moveIdx: number, kind: MoveUpgradeKind) => { ok: boolean; message: string };
  onOpenForge?: () => void;
  onSkipToNextWave: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  run,
  hatchedNotices,
  reducedMotion = false,
  onBuyShopItem,
  onClaimLoot,
  onReroll,
  onTransferItem,
  onSelectLead,
  onUpgradeMove,
  onOpenForge,
  onSkipToNextWave,
}) => {
  const [selectedPartyIdx, setSelectedPartyIdx] = useState(run.activePartyIndex);
  const [showMoveForge, setShowMoveForge] = useState(false);
  const [selectedMoveIdx, setSelectedMoveIdx] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [transferMode, setTransferMode] = useState<{ fromIdx: number; itemId: string } | null>(null);
  const [inspectMon, setInspectMon] = useState<PokemonInstance | null>(null);
  const [hoveredLootId, setHoveredLootId] = useState<string | null>(null);
  const [revealSkipped, setRevealSkipped] = useState(reducedMotion);
  const [revealDone, setRevealDone] = useState(reducedMotion);

  const lootSignature = run.lootOptions.map((o) => o.id).join('|');
  useEffect(() => {
    if (reducedMotion) {
      setRevealSkipped(true);
      setRevealDone(true);
      return;
    }
    setRevealSkipped(false);
    setRevealDone(false);
    const maxMs = Math.max(
      260,
      ...run.lootOptions.map((o, i) => (RARITY_VISUALS[resolveRarityTier(o.rarity)]?.revealDurationMs ?? 300) + i * 110)
    );
    const timer = window.setTimeout(() => setRevealDone(true), Math.min(1300, maxMs));
    return () => window.clearTimeout(timer);
  }, [lootSignature, reducedMotion]);

  const biome = BIOMES[run.biomeId];
  const rerollCost = getRerollCost(run);

  const handleBuy = (itemId: string) => {
    const res = onBuyShopItem(itemId, selectedPartyIdx);
    if (res.ok) audio.playConfirm();
    else audio.playCancel();
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleClaim = (optionId: string) => {
    const res = onClaimLoot(optionId, selectedPartyIdx);
    if (res.ok) {
      audio.playLevelUp();
    } else {
      audio.playCancel();
      setFeedback({ ok: false, text: res.message });
    }
  };

  const handleReroll = () => {
    const ok = onReroll();
    if (ok) {
      audio.playConfirm();
      setFeedback({ ok: true, text: 'Rerolled loot rewards!' });
    } else {
      audio.playCancel();
      setFeedback({ ok: false, text: `Need ${rerollCost}G to reroll!` });
    }
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-slate-950 safe-top safe-bottom safe-x overflow-hidden">
      {/* Top Status Bar */}
      <div className="px-3.5 py-2.5 bg-[#0a0e1d]/95 backdrop-blur-md border-b border-[#e8b95b]/30 shadow-[0_6px_22px_rgba(2,6,23,0.75)] flex items-center justify-between gap-2 shrink-0">
        <div>
          <div className="font-pixel text-xs sm:text-sm text-emerald-300 flex items-center gap-2">
            <span>WAVE {run.wave} CLEARED!</span>
            <span className="hidden sm:inline-flex">
              <SaveStatusPill savedAt={run.updatedAt} compact />
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            {biome.name} ({run.biomeWave}/10) · Cap Lv.{run.levelCap}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onOpenForge && (
            <button
              type="button"
              onClick={() => {
                audio.playBlip();
                onOpenForge();
              }}
              className="min-h-[40px] px-2.5 rounded bg-indigo-900/70 hover:bg-indigo-800 border border-indigo-400/60 font-pixel text-[10px] text-indigo-200"
            >
              🔨 Forge
            </button>
          )}
          <div className="flex items-center gap-1.5 bg-amber-500/15 border border-amber-400/60 px-2.5 py-1 rounded font-pixel text-xs text-amber-300">
            <Coins className="w-4 h-4" />
            <RollingCounter value={run.gold} suffix="G" reducedMotion={reducedMotion} />
          </div>
          <button
            onClick={() => {
              audio.playConfirm();
              onSkipToNextWave();
            }}
            className="min-h-[40px] px-3 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-pixel text-[10px] text-slate-200 flex items-center gap-1"
          >
            Skip <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 max-w-5xl w-full mx-auto">
        {/* Egg Hatch Banner */}
        {hatchedNotices.length > 0 && (
          <div className="bg-fuchsia-950/70 border-2 border-fuchsia-400 rounded-lg p-2.5 space-y-1">
            <div className="font-pixel text-xs text-fuchsia-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-300" /> EGG HATCHED!
            </div>
            <div className="flex flex-wrap gap-2">
              {hatchedNotices.map((h, i) => (
                <div key={i} className="flex items-center gap-1.5 bg-slate-900/90 px-2 py-1 rounded border border-fuchsia-500/50 text-xs">
                  <SpriteImage speciesId={h.speciesId} variant="icon" shiny={h.shiny} className="w-7 h-7" />
                  <span className="font-pixel text-white">{getSpecies(h.speciesId).name}</span>
                  {h.shiny && <span className="text-amber-300 font-pixel text-[10px]">SHINY!</span>}
                  <span className="text-amber-300 text-[10px]">+{h.candies}🍬</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Target Party Strip + Held Items */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[10px] text-slate-400 uppercase">
              {transferMode
                ? `Tap destination Pokémon to transfer ${getItem(transferMode.itemId).name}`
                : 'Select Target Pokémon (Click healthy Pokémon to set Lead)'}
            </span>
            {transferMode && (
              <button
                onClick={() => setTransferMode(null)}
                className="text-[10px] font-pixel text-rose-400 underline"
              >
                Cancel Transfer
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {run.party.map((mon, idx) => {
              const sp = getSpecies(mon.speciesId);
              const form = getCustomForm(mon.customFormId);
              const hpPct = Math.round((mon.hp / Math.max(1, mon.maxHp)) * 100);
              const selected = idx === selectedPartyIdx;
              const isLead = idx === run.activePartyIndex && mon.hp > 0;
              const isTransferTarget = transferMode && transferMode.fromIdx !== idx;

              return (
                <div
                  key={mon.uid}
                  onClick={() => {
                    if (isTransferTarget) {
                      audio.playConfirm();
                      onTransferItem(transferMode.fromIdx, idx, transferMode.itemId);
                      setTransferMode(null);
                      setFeedback({ ok: true, text: `Transferred ${getItem(transferMode.itemId).name} to ${sp.name}!` });
                      return;
                    }
                    audio.playBlip();
                    setSelectedPartyIdx(idx);
                    if (mon.hp > 0 && idx !== run.activePartyIndex) {
                      onSelectLead(idx);
                    }
                  }}
                  className={`cursor-pointer rounded-lg border-2 p-2 transition ${
                    isTransferTarget
                      ? 'bg-sky-950/70 border-sky-400 animate-pulse'
                      : selected
                        ? 'bg-slate-800 border-amber-400'
                        : isLead
                          ? 'bg-emerald-950/40 border-emerald-400/80 hover:border-emerald-300'
                          : 'bg-slate-900/90 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <SpriteImage speciesId={mon.speciesId} variant="icon" shiny={mon.shiny} customFormId={mon.customFormId} className="w-8 h-8 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-pixel text-[10px] text-white truncate">
                          {form ? `${form.name} ${sp.name}` : sp.name}
                        </div>
                        <div className="flex items-center gap-1 text-[9px] text-slate-400">
                          <span>Lv.{mon.level}</span>
                          {isLead && (
                            <span className="px-1 py-0.2 rounded-sm bg-emerald-500/20 border border-emerald-400/70 font-pixel text-[7px] text-emerald-300">
                              LEAD
                            </span>
                          )}
                          {mon.hp <= 0 && (
                            <span className="px-1 py-0.2 rounded-sm bg-rose-500/20 border border-rose-500/60 font-pixel text-[7px] text-rose-300">
                              FNT
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectMon(mon);
                      }}
                      className="p-1 text-slate-400 hover:text-amber-300"
                      aria-label={`Inspect ${sp.name}`}
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* HP bar */}
                  <div className="mt-1.5">
                    <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          hpPct > 50 ? 'bg-emerald-400' : hpPct > 20 ? 'bg-amber-400' : 'bg-rose-500'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] font-pixel text-slate-300 mt-0.5">
                      <span>{mon.hp}/{mon.maxHp}</span>
                      {mon.status && <span className="text-rose-400 font-pixel">{mon.status}</span>}
                    </div>
                  </div>

                  {/* Held items icon strip with transfer */}
                  {mon.heldItems.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5 pt-1 border-t border-slate-700/70">
                      {mon.heldItems.map((h) => {
                        const it = getItem(h.itemId);
                        return (
                          <button
                            key={h.itemId}
                            onClick={(e) => {
                              e.stopPropagation();
                              audio.playBlip();
                              setTransferMode({ fromIdx: idx, itemId: h.itemId });
                            }}
                            title={`${it.name} x${h.count} — tap to transfer`}
                            className="inline-flex items-center gap-0.5 bg-slate-950 border border-slate-600 hover:border-sky-400 rounded px-1 py-0.5 text-[9px]"
                          >
                            <span>{it.icon}</span>
                            <span className="font-mono text-amber-300">{h.count}</span>
                            <ArrowRightLeft className="w-2.5 h-2.5 text-slate-400" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

          {/* Team Relics & Full-Party Cohesion Bar (HYP-160 & HYP-202) */}
          {(() => {
            const activeRelics = getActiveRelicDefs(run.relics);
            const synergy = getTeamSynergySummary(run);
            const offPct = Math.round((synergy.offenseMultiplier - 1) * 100);
            const defPct = Math.round((1 - synergy.damageTakenMultiplier) * 100);
            return (
              <div className="bg-slate-900/85 border border-indigo-500/40 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-pixel text-[10px] text-indigo-300 uppercase">
                    Team Relics ({activeRelics.length}/{MAX_RELIC_SLOTS}):
                  </span>
                  {activeRelics.length === 0 ? (
                    <span className="text-[10px] text-slate-400">None yet — earn from waves & treasure rooms</span>
                  ) : (
                    activeRelics.map(({ def, count }) => (
                      <span
                        key={def.id}
                        title={`${def.name} (x${count}/${def.maxStack}): ${def.description}`}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950 border border-indigo-400/50 text-[10px] font-pixel text-slate-100"
                      >
                        <span>{def.icon}</span>
                        <span>{def.name}</span>
                        {count > 1 && <span className="text-amber-300">x{count}</span>}
                      </span>
                    ))
                  )}
                </div>
                <div className="text-[10px] font-pixel text-emerald-300 shrink-0">
                  Team Synergy: +{offPct}% DMG · -{defPct}% Taken ({synergy.qualifiedLeveledCount} ready)
                </div>
              </div>
            );
          })()}

          {/* TOP BAR: PAID GOLD SHOP */}
        <div className="rpg-window rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-pixel text-xs text-amber-300 uppercase">Poké Mart (Spend Gold)</h2>
            <span className="text-[11px] text-slate-400">
              Balls: 🔴{run.bag.poke_ball ?? 0} 🔵{run.bag.great_ball ?? 0} 🟡{run.bag.ultra_ball ?? 0} 🟣{run.bag.master_ball ?? 0}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5">
            {SHOP_ITEMS.map((item) => {
              const canAfford = run.gold >= (item.shopPrice ?? 99999);
              return (
                <button
                  key={item.id}
                  disabled={!canAfford}
                  onClick={() => handleBuy(item.id)}
                  title={item.description}
                  className="pixel-btn flex flex-col justify-between bg-slate-950/80 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 hover:border-amber-400 rounded p-2 text-left"
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    {item.spriteUrl ? (
                      <img src={item.spriteUrl} alt={item.name} className="w-6 h-6 pixelated" />
                    ) : (
                      <span className="text-base leading-none">{item.icon}</span>
                    )}
                    <span className="font-pixel text-[10px] text-amber-300">{item.shopPrice}G</span>
                  </div>
                  <div className="font-pixel text-[10px] text-white mt-1 truncate w-full">{item.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {feedback && (
          <div
            className={`text-xs font-pixel px-3 py-2 rounded border ${
              feedback.ok
                ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* BOTTOM CARDS: FREE LOOT ROLL (1 OF 3) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="font-pixel text-xs sm:text-sm text-white uppercase">
                Choose 1 Free Wave Reward
              </h2>
              {!revealDone && !revealSkipped && (
                <button
                  type="button"
                  onClick={() => {
                    setRevealSkipped(true);
                    setRevealDone(true);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-pixel text-[9px] text-amber-300 inline-flex items-center gap-1"
                >
                  <FastForward className="w-3 h-3" /> Skip Reveal
                </button>
              )}
            </div>
            <button
              disabled={run.gold < rerollCost}
              onClick={handleReroll}
              className="min-h-[40px] px-3 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 border-2 border-indigo-300 font-pixel text-[10px] text-white flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reroll ({rerollCost}G)
            </button>
          </div>

          {/* Move Customisation & Rare Move Upgrades (HYP-208) */}
          {onUpgradeMove && run.party[selectedPartyIdx] && (
            <div className="bg-slate-900/90 border border-cyan-500/40 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-pixel text-[11px] text-cyan-300 uppercase">
                    🔮 Move Customisation Forge ({getSpecies(run.party[selectedPartyIdx].speciesId).name})
                  </span>
                  <div className="text-[10px] text-slate-400">
                    Permanently upgrade a move with Echo Strike, Vital Siphon, Arc Cleave, or PP Mastery.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audio.playBlip();
                    setShowMoveForge((v) => !v);
                  }}
                  className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-400 text-cyan-200 font-pixel text-[10px]"
                >
                  {showMoveForge ? 'Hide Forge' : 'Customize Moves'}
                </button>
              </div>
              {showMoveForge && (
                <div className="space-y-2 pt-1 border-t border-slate-800">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {run.party[selectedPartyIdx].moves.map((slot, mIdx) => {
                      const mv = getMove(slot.moveId);
                      return (
                        <button
                          key={`${slot.moveId}_${mIdx}`}
                          type="button"
                          onClick={() => setSelectedMoveIdx(mIdx)}
                          className={`rounded border p-1.5 text-left text-[10px] ${
                            selectedMoveIdx === mIdx
                              ? 'bg-cyan-950/70 border-cyan-300 text-white'
                              : 'bg-slate-950 border-slate-700 text-slate-300'
                          }`}
                        >
                          <div className="font-pixel truncate">{mv.name}</div>
                          <div className="text-[9px] text-slate-400 flex items-center justify-between mt-0.5">
                            <span>PP {slot.pp}/{slot.maxPp}</span>
                            {slot.upgrade && (
                              <span className="px-1 rounded bg-amber-500/20 text-amber-300 font-pixel">
                                {slot.upgrade.label}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {(Object.values(MOVE_UPGRADE_DEFS)).map((uDef) => {
                      const targetSlot = run.party[selectedPartyIdx].moves[selectedMoveIdx];
                      const targetMove = targetSlot ? getMove(targetSlot.moveId) : null;
                      const eligible =
                        Boolean(targetSlot && targetMove) &&
                        (!uDef.requiresDamage || (targetMove!.category !== 'status' && targetMove!.power > 0)) &&
                        (uDef.kind === 'pp_boost'
                          ? targetSlot!.maxPp < 64
                          : !targetSlot!.upgrade || targetSlot!.upgrade.kind === 'pp_boost');
                      const canAfford = run.gold >= uDef.cost;
                      return (
                        <button
                          key={uDef.kind}
                          type="button"
                          disabled={!eligible || !canAfford}
                          onClick={() => {
                            const res = onUpgradeMove(selectedPartyIdx, selectedMoveIdx, uDef.kind);
                            if (res.ok) audio.playLevelUp();
                            else audio.playCancel();
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="rounded border border-slate-700 bg-slate-950 hover:border-cyan-400 disabled:opacity-40 p-2 text-left text-[10px]"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-pixel text-cyan-200">{uDef.label}</span>
                            <span className="font-mono text-amber-300">{uDef.cost}G</span>
                          </div>
                          <div className="text-slate-400 mt-0.5">{uDef.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {run.lootOptions.map((opt, idx) => {
              const isRelic = opt.itemId.startsWith('relic:');
              const relicDef = isRelic ? getRelic(opt.itemId.slice('relic:'.length)) : undefined;
              const item = isRelic ? null : getItem(opt.itemId);
              const rm = RARITY_META[opt.rarity];
              const rv = RARITY_VISUALS[resolveRarityTier(opt.rarity)] ?? RARITY_VISUALS.normal;
              const highTier = rv.tierRank >= 5;
              const instant = reducedMotion || revealSkipped;

              return (
                <motion.button
                  key={opt.id}
                  initial={
                    instant
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 0, y: highTier ? 18 : 10, scale: highTier ? 0.92 : 0.97 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={
                    instant
                      ? { duration: 0.01 }
                      : {
                          duration: Math.min(0.65, rv.revealDurationMs / 1000),
                          delay: idx * 0.09,
                          type: 'spring',
                          stiffness: highTier ? 240 : 340,
                          damping: 22,
                        }
                  }
                  onMouseMove={handleSpotlightMove}
                  onMouseEnter={() => setHoveredLootId(opt.id)}
                  onFocus={() => setHoveredLootId(opt.id)}
                  onClick={() => handleClaim(opt.id)}
                  style={
                    highTier
                      ? { boxShadow: `0 0 ${rv.tierRank * 3}px ${rv.glowColor}` }
                      : undefined
                  }
                  className={`spotlight-surface btn-sheen pixel-btn bg-gradient-to-b ${rm.bg} border-2 ${rv.borderClass} shadow-lg ${rm.glow} hover:brightness-110 hover:-translate-y-0.5 rounded-2xl p-4 flex flex-col items-center text-center gap-2 relative overflow-hidden`}
                >
                  <div className="flex items-center gap-1 flex-wrap justify-center">
                    <RarityBadge rarity={opt.rarity} />
                    {relicDef && (
                      <span className="px-1.5 py-0.5 rounded font-pixel text-[9px] uppercase bg-indigo-500 text-white">
                        TEAM RELIC
                      </span>
                    )}
                    {item?.category === 'transform' && (
                      <span className="px-1.5 py-0.5 rounded font-pixel text-[9px] uppercase bg-fuchsia-600 text-white">
                        MUTATOR
                      </span>
                    )}
                    {item?.category === 'enchant' && (
                      <span className="px-1.5 py-0.5 rounded font-pixel text-[9px] uppercase bg-cyan-500 text-slate-950">
                        ENCHANT
                      </span>
                    )}
                  </div>
                  {relicDef ? (
                    <>
                      <div className="text-4xl my-1">{relicDef.icon}</div>
                      <div className="font-pixel text-xs sm:text-sm text-white">{relicDef.name}</div>
                      <p className="text-[11px] text-slate-300 leading-snug">{relicDef.description}</p>
                      <span className="text-[9px] font-pixel text-indigo-300">
                        Applies to: {relicDef.beneficiarySummary}
                      </span>
                    </>
                  ) : item ? (
                    <>
                      {item.spriteUrl ? (
                        <img src={item.spriteUrl} alt={item.name} className="w-12 h-12 pixelated my-1" />
                      ) : (
                        <div className="text-4xl my-1">{item.icon}</div>
                      )}
                      <div className="font-pixel text-xs sm:text-sm text-white">
                        {opt.quantity > 1 ? `${opt.quantity}x ` : ''}
                        {item.name}
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">{item.description}</p>
                    </>
                  ) : null}
                </motion.button>
              );
            })}
          </div>

          {/* Side-by-Side Equipment Preview for Hovered Reward (Issue #127) */}
          {(() => {
            const targetMon = run.party[selectedPartyIdx];
            const hoveredOpt = run.lootOptions.find((o) => o.id === hoveredLootId);
            if (!targetMon || !hoveredOpt || hoveredOpt.itemId.startsWith('relic:')) return null;
            const previewItem = getItem(hoveredOpt.itemId);
            const existing = targetMon.heldItems.find((h) => h.itemId === previewItem.id);
            const targetSp = getSpecies(targetMon.speciesId);
            return (
              <div className="bg-slate-950/85 border border-amber-400/45 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <SpriteImage speciesId={targetMon.speciesId} variant="icon" shiny={targetMon.shiny} className="w-8 h-8 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-pixel text-[10px] text-amber-300 uppercase">
                      Equipment Preview · {targetSp.name}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {existing
                        ? `Stacks ${previewItem.name}: x${existing.count} → x${existing.count + hoveredOpt.quantity}`
                        : `Equips / Applies: ${hoveredOpt.quantity > 1 ? `${hoveredOpt.quantity}x ` : ''}${previewItem.name}`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <RarityBadge rarity={hoveredOpt.rarity} compact />
                  <span className="font-pixel text-[9px] text-emerald-300">
                    Held Slots: {targetMon.heldItems.length}
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {inspectMon && <PokemonInspectModal pokemon={inspectMon} onClose={() => setInspectMon(null)} />}
    </div>
  );
};
