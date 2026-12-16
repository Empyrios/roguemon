import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Swords, CircleDot, Users, Shield, Crosshair, CheckCircle2, Clock } from 'lucide-react';
import { RunState } from '../types/pokemon';
import { CoopBattleState, CoopTurnAction } from '../engine/multiplayerEngine';
import { ASYMMETRIC_COOP_ROLES } from '../engine/qolAndPresets';
import { BIOMES } from '../data/biomes';
import { getSpecies } from '../data/species';
import { getMove } from '../data/moves';
import { getItem } from '../data/items';
import { getEffectivenessLabel, getTypeEffectiveness, TYPE_COLORS } from '../data/typesChart';
import { getEffectiveTypes } from '../engine/stats';
import { BattleBackdrop, BattlePad } from './BattleBackdrop';
import { SpriteImage } from './SpriteImage';
import { TypeBadge } from './TypeBadge';
import { audio } from '../services/audio';

interface CoopBattleScreenProps {
  run: RunState;
  battle: CoopBattleState;
  myRole: 'host' | 'guest';
  mySubmitted: boolean;
  partnerSubmitted: boolean;
  onSubmitAction: (action: CoopTurnAction) => void;
  onFinishBattle: () => void;
}

type CoopTab = 'fight' | 'ball' | 'party';

const ALL_BALL_IDS = [
  'poke_ball',
  'premier_ball',
  'great_ball',
  'net_ball',
  'dusk_ball',
  'quick_ball',
  'timer_ball',
  'luxury_ball',
  'ultra_ball',
  'master_ball',
] as const;

export const CoopBattleScreen: React.FC<CoopBattleScreenProps> = ({
  run,
  battle,
  myRole,
  mySubmitted,
  partnerSubmitted,
  onSubmitAction,
  onFinishBattle,
}) => {
  const [tab, setTab] = useState<CoopTab>('fight');
  const firstAliveEnemyIdx =
    battle.activeEnemyIndices.find((idx) => battle.enemies[idx]?.hp > 0) ??
    battle.activeEnemyIndices[0] ??
    0;
  const [targetEnemyIdx, setTargetEnemyIdx] = useState<number>(firstAliveEnemyIdx);

  // Keep target pointing to a living active enemy
  useEffect(() => {
    const cur = battle.enemies[targetEnemyIdx];
    if (!cur || cur.hp <= 0 || !battle.activeEnemyIndices.includes(targetEnemyIdx)) {
      setTargetEnemyIdx(firstAliveEnemyIdx);
    }
  }, [battle.turn, battle.activeEnemyIndices, firstAliveEnemyIdx, targetEnemyIdx, battle.enemies]);

  const biome = BIOMES[battle.biomeId];
  const myParty = myRole === 'host' ? battle.hostParty : battle.guestParty;
  const myActiveIdx = myRole === 'host' ? battle.hostActiveIndex : battle.guestActiveIndex;
  const myMon = myParty[myActiveIdx] ?? myParty[0];
  const partnerParty = myRole === 'host' ? battle.guestParty : battle.hostParty;
  const partnerActiveIdx = myRole === 'host' ? battle.guestActiveIndex : battle.hostActiveIndex;
  const partnerMon = partnerParty[partnerActiveIdx] ?? partnerParty[0];
  const partnerName = myRole === 'host' ? battle.guestName : battle.hostName;
  const myName = myRole === 'host' ? battle.hostName : battle.guestName;

  const myAlive = myParty.some((p) => p.hp > 0);
  const partnerAlive = partnerParty.some((p) => p.hp > 0);
  const targetedEnemy = battle.enemies[targetEnemyIdx] ?? battle.enemies[firstAliveEnemyIdx];
  const targetedEnemyTypes = targetedEnemy ? getEffectiveTypes(targetedEnemy) : [];
  const ownedBallIds = ALL_BALL_IDS.filter((id) => (run.bag[id] ?? 0) > 0);

  const hpBarColor = (pct: number) =>
    pct > 50 ? 'bg-emerald-400' : pct > 22 ? 'bg-amber-400' : 'bg-rose-500';

  const isRaidBoss = battle.format === '2v1_raid_boss';

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-slate-950 safe-top safe-bottom safe-x overflow-hidden select-none">
      {/* Top Co-op Battle Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-900/95 border-b border-slate-800 shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-pixel text-[10px] sm:text-xs bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-sm shrink-0">
            {isRaidBoss ? '2v1 RAID' : '2v2 CO-OP'}
          </span>
          <div className="min-w-0">
            <div className="font-pixel text-[11px] sm:text-xs text-white truncate">
              {battle.label}
            </div>
            <div className="text-[10px] text-slate-400">
              W{battle.wave} · {biome.name} · Turn {battle.turn}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-pixel shrink-0">
          <span
            className={`px-2 py-0.5 rounded border flex items-center gap-1 ${
              partnerSubmitted
                ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300'
                : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
          >
            {partnerSubmitted ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
            {partnerName}: {partnerSubmitted ? 'READY' : 'THINKING'}
          </span>
        </div>
      </div>

      {/* Main Responsive Stage + Control Deck */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* === 2v2 / 2v1 BATTLE STAGE === */}
        <div className="relative flex-1 min-h-[48%] lg:min-h-0 overflow-hidden flex flex-col justify-between p-2.5 sm:p-4">
          <BattleBackdrop biomeId={battle.biomeId} />

          {/* Asymmetric Co-op Role Pill (HYP-228) */}
          {run.asymmetricRole && (
            <div className="relative z-20 mb-1 self-start inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-400/70 text-[9px] font-pixel text-indigo-200">
              <span>ROLE: {ASYMMETRIC_COOP_ROLES[run.asymmetricRole].name.toUpperCase()}</span>
              <span className="text-slate-300 font-sans hidden sm:inline">
                ({ASYMMETRIC_COOP_ROLES[run.asymmetricRole].description})
              </span>
            </div>
          )}

          {/* ENEMY HUD PLATES (Top-Left, z-20 responsive grid so HP is never clipped on mobile — HYP-143) */}
          <div
            className={`relative z-20 shrink-0 grid gap-1.5 w-full ${
              battle.activeEnemyIndices.length > 1 ? 'grid-cols-2 max-w-[500px]' : 'grid-cols-1 max-w-[270px]'
            }`}
          >
            {battle.activeEnemyIndices.map((eIdx) => {
              const foe = battle.enemies[eIdx];
              if (!foe) return null;
              const foeSp = getSpecies(foe.speciesId);
              const foeTypes = getEffectiveTypes(foe);
              const foePct = Math.max(0, Math.min(100, (foe.hp / Math.max(1, foe.maxHp)) * 100));
              const isTargeted = eIdx === targetEnemyIdx && foe.hp > 0;

              return (
                <button
                  key={foe.uid}
                  type="button"
                  disabled={foe.hp <= 0}
                  onClick={() => {
                    audio.playBlip();
                    setTargetEnemyIdx(eIdx);
                  }}
                  className={`text-left w-full min-w-0 bg-slate-950/94 border-2 rounded-lg p-1.5 sm:p-2 shadow-lg transition ${
                    foe.hp <= 0
                      ? 'opacity-40 border-slate-700'
                      : isTargeted
                        ? 'border-amber-400 ring-2 ring-amber-300/60'
                        : 'border-rose-500/75 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      {isTargeted && <Crosshair className="w-3 h-3 text-amber-300 shrink-0" />}
                      <span className="font-pixel text-[11px] text-white truncate">{foeSp.name}</span>
                      {foe.isBoss && (
                        <span className="px-1 py-0.5 bg-rose-600 text-white font-pixel text-[7px] rounded-sm shrink-0">
                          {isRaidBoss ? 'RAID' : 'BOSS'}
                        </span>
                      )}
                    </div>
                    <span className="font-pixel text-[10px] text-amber-300 shrink-0">Lv.{foe.level}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                    {foeTypes.map((t) => (
                      <TypeBadge key={t} type={t} />
                    ))}
                  </div>
                  <div className="relative mt-1 h-2.5 bg-slate-900 rounded-sm border border-slate-600 overflow-hidden">
                    <motion.div
                      className={`h-full ${hpBarColor(foePct)}`}
                      animate={{ width: `${foePct}%` }}
                      transition={{ duration: 0.3 }}
                    />
                    {foe.isBoss &&
                      foe.bossMaxShields &&
                      Array.from({ length: foe.bossMaxShields }).map((_, idx) => (
                        <div
                          key={idx}
                          className="absolute top-0 bottom-0 w-[2px] bg-slate-950/90"
                          style={{ left: `${((idx + 1) / (foe.bossMaxShields! + 1)) * 100}%` }}
                        />
                      ))}
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[9px] font-pixel text-slate-200 mt-0.5">
                    <span className="truncate">
                      {foe.isBoss && (foe.bossShields ?? 0) > 0 ? (
                        <span className="text-rose-300 inline-flex items-center gap-0.5">
                          <Shield className="w-2.5 h-2.5" /> {foe.bossShields}
                        </span>
                      ) : isTargeted ? (
                        <span className="text-amber-300">TARGET</span>
                      ) : (
                        'HP'
                      )}
                      {foe.heldItems.length > 0 && (
                        <span className="ml-1">
                          {foe.heldItems.slice(0, 2).map((h) => getItem(h.itemId).icon).join('')}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {foe.hp}/{foe.maxHp}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 2v2 / 2v1 SPRITE ARENA WITH VISIBLE BATTLE PLATFORMS */}
          <div className="relative flex-1 min-h-0 flex items-center justify-between px-2 sm:px-8 gap-2">
            {/* Allied Duo Platforms (Bottom-Left: My Mon + Partner Mon) */}
            <div className="self-end flex items-end gap-3 sm:gap-7 pb-2 sm:pb-4">
              {[
                { mon: myMon, label: `${myName} (YOU)`, ring: 'text-emerald-300' },
                { mon: partnerMon, label: partnerName, ring: 'text-sky-300' },
              ].map(({ mon, label, ring }, idx) => {
                if (!mon) return null;
                return (
                  <div key={`${mon.uid}_${idx}`} className="relative flex flex-col items-center">
                    <BattlePad biomeId={battle.biomeId} size="coop-player" />
                    <motion.div
                      animate={{ opacity: mon.hp <= 0 ? 0.2 : 1 }}
                      className="relative z-10"
                    >
                      <SpriteImage
                        speciesId={mon.speciesId}
                        variant="back"
                        shiny={mon.shiny}
                        shinyTier={mon.shinyTier}
                        customFormId={mon.customFormId}
                        className="w-24 h-24 sm:w-36 sm:h-36 drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]"
                      />
                    </motion.div>
                    <span className={`relative z-20 mt-1 px-1.5 py-0.5 rounded bg-slate-950/85 border border-slate-700 font-pixel text-[8px] ${ring}`}>
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Enemy Platform(s) (Top-Right: 1 Raid Boss or 2 Wild/Twin Bosses) */}
            <div className="self-start flex items-end gap-3 sm:gap-6 pt-2 sm:pt-4">
              {battle.activeEnemyIndices.map((eIdx) => {
                const foe = battle.enemies[eIdx];
                if (!foe) return null;
                const isTargeted = eIdx === targetEnemyIdx && foe.hp > 0;
                return (
                  <div
                    key={foe.uid}
                    onClick={() => {
                      if (foe.hp > 0) {
                        audio.playBlip();
                        setTargetEnemyIdx(eIdx);
                      }
                    }}
                    className={`relative flex flex-col items-center cursor-pointer transition ${
                      isTargeted ? 'scale-105' : 'opacity-95 hover:scale-105'
                    }`}
                  >
                    <BattlePad
                      biomeId={battle.biomeId}
                      size={isRaidBoss ? 'enemy' : 'coop-enemy'}
                    />
                    <motion.div
                      animate={{ opacity: foe.hp <= 0 ? 0.15 : 1 }}
                      className="relative z-10"
                    >
                      <SpriteImage
                        speciesId={foe.speciesId}
                        variant="front"
                        shiny={foe.shiny}
                        shinyTier={foe.shinyTier}
                        customFormId={foe.customFormId}
                        className={
                          isRaidBoss
                            ? 'w-32 h-32 sm:w-44 sm:h-44 drop-shadow-[0_8px_10px_rgba(0,0,0,0.75)]'
                            : 'w-24 h-24 sm:w-32 sm:h-32 drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]'
                        }
                      />
                    </motion.div>
                    {isTargeted && (
                      <span className="relative z-20 -mt-1 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-pixel text-[7px] shadow">
                        TARGET
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ALLIED HUD PLATES (Bottom-Right, z-20 responsive 2-col grid so both players' HP stay readable — HYP-143) */}
          <div className="relative z-20 shrink-0 self-end grid grid-cols-2 gap-1.5 w-full max-w-[490px]">
            {[
              { mon: myMon, owner: `${myName} (YOU)`, border: 'border-emerald-400/85' },
              { mon: partnerMon, owner: partnerName, border: 'border-sky-400/80' },
            ].map(({ mon, owner, border }, idx) => {
              if (!mon) return null;
              const sp = getSpecies(mon.speciesId);
              const pct = Math.max(0, Math.min(100, (mon.hp / Math.max(1, mon.maxHp)) * 100));
              return (
                <div
                  key={`${mon.uid}_hud_${idx}`}
                  className={`w-full min-w-0 bg-slate-950/94 border-2 ${border} rounded-lg p-1.5 sm:p-2 shadow-lg`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-pixel text-[10px] text-white truncate">{sp.name}</span>
                    <span className="font-pixel text-[10px] text-emerald-300 shrink-0">Lv.{mon.level}</span>
                  </div>
                  <div className="text-[8px] font-pixel text-slate-400 truncate">{owner}</div>
                  <div className="mt-1 h-2.5 bg-slate-900 rounded-sm border border-slate-600 overflow-hidden">
                    <motion.div
                      className={`h-full ${hpBarColor(pct)}`}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-pixel text-slate-200 mt-0.5">
                    <span>HP</span>
                    <span>
                      {mon.hp}/{mon.maxHp}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* === CO-OP CONTROL DECK === */}
        <div className="lg:w-[420px] xl:w-[460px] bg-slate-900 border-t-2 lg:border-t-0 lg:border-l-2 border-slate-700 flex flex-col shrink-0">
          {/* Battle Log + Active Co-op Objective (HYP-231) */}
          <div className="px-3 py-2 bg-slate-950 border-b border-slate-800 max-h-[148px] overflow-y-auto space-y-1">
            {battle.objectiveLabel && (
              <div
                className={`px-2 py-1 rounded border text-[9px] font-pixel ${
                  battle.objectiveCompleted
                    ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                    : 'bg-indigo-950/70 border-indigo-400/60 text-indigo-200'
                }`}
              >
                {battle.objectiveCompleted ? '✓ OBJECTIVE COMPLETE! (+250G Bonus)' : battle.objectiveLabel}
              </div>
            )}
            {battle.log.map((line, i) => (
              <p key={i} className="font-pixel text-[10px] text-slate-100 leading-snug">
                {line}
              </p>
            ))}
          </div>

          {battle.outcome ? (
            <div className="p-4 flex-1 flex flex-col items-center justify-center gap-3 text-center">
              <div
                className={`font-pixel text-sm ${
                  battle.outcome === 'victory' ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                {battle.outcome === 'victory'
                  ? `CO-OP VICTORY! (+${battle.goldEarned ?? 0}G)`
                  : 'CO-OP DEFEAT'}
              </div>
              <button
                onClick={() => {
                  audio.playConfirm();
                  onFinishBattle();
                }}
                className="pixel-btn px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs rounded-lg border-2 border-amber-200"
              >
                {battle.outcome === 'victory' ? 'Continue to Post-Wave Shop' : 'Continue'}
              </button>
            </div>
          ) : mySubmitted ? (
            <div className="p-4 flex-1 flex flex-col items-center justify-center gap-2 text-center">
              <Clock className="w-7 h-7 text-sky-400 animate-spin" />
              <div className="font-pixel text-xs text-sky-200">ACTION LOCKED IN!</div>
              <p className="text-xs text-slate-400">
                Waiting for <strong>{partnerName}</strong> to choose their move for Turn {battle.turn}...
              </p>
            </div>
          ) : !myAlive ? (
            <div className="p-4 flex-1 flex flex-col items-center justify-center gap-2 text-center">
              <div className="font-pixel text-xs text-rose-300">YOUR TEAM FAINTED!</div>
              <p className="text-xs text-slate-400">
                Cheer on {partnerName} to finish the battle!
              </p>
              <button
                onClick={() => onSubmitAction({ type: 'PASS' })}
                className="pixel-btn px-4 py-2 bg-sky-600 text-white font-pixel text-xs rounded border border-sky-300"
              >
                Pass Turn
              </button>
            </div>
          ) : (
            <>
              {/* Co-op Partner Rescue Button when partner has 0 conscious Pokémon (HYP-180) */}
              {!partnerAlive && myAlive && (
                <div className="px-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      audio.playHeal();
                      onSubmitAction({ type: 'RESCUE' });
                    }}
                    className="pixel-btn w-full bg-gradient-to-r from-rose-500 to-amber-400 hover:brightness-110 text-slate-950 font-pixel text-xs rounded-lg border-2 border-amber-200"
                  >
                    💖 RESCUE {partnerName.toUpperCase()} (Revive Lead at 40% HP)
                  </button>
                </div>
              )}

              {/* Action Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1.5 bg-slate-900 border-b border-slate-800 shrink-0">
                {[
                  { id: 'fight' as const, label: 'Fight', icon: Swords, color: 'text-rose-400' },
                  { id: 'ball' as const, label: 'Ball', icon: CircleDot, color: 'text-amber-400' },
                  { id: 'party' as const, label: 'Party', icon: Users, color: 'text-emerald-400' },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        audio.playBlip();
                        setTab(t.id);
                      }}
                      className={`min-h-[42px] flex items-center justify-center gap-1.5 rounded font-pixel text-[11px] border-2 transition ${
                        tab === t.id
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${t.color}`} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-2 flex-1 overflow-y-auto">
                {tab === 'fight' && myMon && (
                  <div className="grid grid-cols-2 gap-2">
                    {myMon.moves.map((slot, idx) => {
                      const def = getMove(slot.moveId);
                      const tc = TYPE_COLORS[def.type];
                      const eff =
                        def.category !== 'status'
                          ? getTypeEffectiveness(def.type, targetedEnemyTypes)
                          : null;
                      const effBadge = eff !== null ? getEffectivenessLabel(eff) : null;
                      return (
                        <button
                          key={slot.moveId}
                          disabled={slot.pp <= 0}
                          onClick={() => {
                            audio.playConfirm();
                            onSubmitAction({
                              type: 'MOVE',
                              moveIndex: idx,
                              targetEnemyIndex: targetEnemyIdx,
                            });
                          }}
                          className={`pixel-btn rounded-lg border-2 ${tc.border} bg-slate-950/90 hover:bg-slate-800/80 disabled:opacity-40 p-2.5 text-left flex flex-col justify-between gap-1`}
                        >
                          <div className="font-pixel text-xs text-white truncate">{def.name}</div>
                          <div className="flex items-center justify-between gap-1">
                            <TypeBadge type={def.type} />
                            <span className="font-mono text-[10px] text-slate-300">
                              {slot.pp}/{slot.maxPp}
                            </span>
                          </div>
                          {effBadge ? (
                            <span
                              className={`inline-block self-start px-1.5 py-0.5 rounded-sm border font-pixel text-[8px] leading-none ${effBadge.colorClass}`}
                            >
                              {effBadge.shortLabel}
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-400 uppercase font-pixel">
                              {def.category === 'status' ? 'STATUS' : `PWR ${def.power}`}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {tab === 'ball' && (
                  <div className="space-y-2">
                    {!battle.canCatch && (
                      <div className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded p-2">
                        Cannot catch Trainer Pokémon!
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {ownedBallIds.map((bId) => {
                        const b = getItem(bId);
                        const count = run.bag[bId] ?? 0;
                        return (
                          <button
                            key={bId}
                            disabled={!battle.canCatch}
                            onClick={() => {
                              audio.playConfirm();
                              onSubmitAction({
                                type: 'BALL',
                                ballId: bId,
                                targetEnemyIndex: targetEnemyIdx,
                              });
                            }}
                            className="pixel-btn bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border-2 border-slate-700 hover:border-amber-400 rounded-lg p-2 flex items-center justify-between gap-2"
                          >
                            <span className="font-pixel text-[10px] text-white truncate">{b.name}</span>
                            <span className="font-pixel text-xs text-amber-300">x{count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {tab === 'party' && (
                  <div className="grid grid-cols-2 gap-2">
                    {myParty.map((mon, idx) => {
                      const sp = getSpecies(mon.speciesId);
                      const isActive = idx === myActiveIdx;
                      return (
                        <button
                          key={mon.uid}
                          disabled={isActive || mon.hp <= 0}
                          onClick={() => {
                            audio.playConfirm();
                            onSubmitAction({ type: 'SWITCH', partyIndex: idx });
                            setTab('fight');
                          }}
                          className={`rounded-lg border-2 p-2 text-left ${
                            isActive
                              ? 'bg-emerald-950/50 border-emerald-400'
                              : mon.hp <= 0
                                ? 'bg-slate-950/60 border-rose-900 opacity-50'
                                : 'bg-slate-950/90 border-slate-700 hover:border-amber-400'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <SpriteImage speciesId={mon.speciesId} variant="icon" shiny={mon.shiny} className="w-7 h-7" />
                            <div className="min-w-0">
                              <div className="font-pixel text-[10px] text-white truncate">{sp.name}</div>
                              <div className="text-[9px] text-slate-400">
                                Lv.{mon.level} · {mon.hp}/{mon.maxHp}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
