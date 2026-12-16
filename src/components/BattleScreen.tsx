import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Swords,
  CircleDot,
  Users,
  Footprints,
  Info,
  Volume2,
  VolumeX,
  Pause,
  FastForward,
  Sparkles,
  Shield,
  FileJson,
  Home,
  X,
} from 'lucide-react';
import {
  ActiveTransformation,
  BattleAction,
  BattleEvent,
  MetaSave,
  MoveDef,
  PokemonInstance,
  RunState,
  TransformationType,
} from '../types/pokemon';
import { BIOMES } from '../data/biomes';
import { getSpecies } from '../data/species';
import { getMove } from '../data/moves';
import { getItem, ITEMS } from '../data/items';
import { getCustomForm } from '../data/customForms';
import { getCustomShinyStyle } from '../data/sprites';
import { EXCEPTIONAL_TRAITS } from '../data/exceptionalCreatures';
import { ASYMMETRIC_COOP_ROLES } from '../engine/qolAndPresets';
import { TRANSFORM_LABELS } from '../data/transformations';
import { getAvailableTransformations } from '../engine/transformationEngine';
import { getEffectivenessLabel, getTypeEffectiveness, TYPE_COLORS } from '../data/typesChart';
import { estimateMoveDamageRange } from '../engine/battleEngine';
import { BIOME_MODIFIERS } from '../data/contentExpansion';
import { expForLevel, getEffectiveTypes } from '../engine/stats';
import { SpriteImage } from './SpriteImage';
import { TypeBadge } from './TypeBadge';
import { BattleBackdrop, BattlePad } from './BattleBackdrop';
import { ActiveMoveAnim, MoveAnimationLayer } from './MoveAnimationLayer';
import { getEffectiveMoveAnimMs } from '../data/moveAnimations';
import { MoveInspectModal, PokemonInspectModal } from './InspectModal';
import { audio } from '../services/audio';
import { haptics } from '../services/haptics';
import { useKeyboardNav } from '../hooks/useKeyboardNav';

type BattleMenuTab = 'fight' | 'ball' | 'party' | 'run';

interface FloatingHitText {
  id: number;
  side: 'player' | 'enemy';
  text: string;
  color: string;
}

function getTransformShortBadge(t: ActiveTransformation): { label: string; colorClass: string } {
  switch (t.type) {
    case 'mega':
      return { label: 'MEGA', colorClass: 'bg-fuchsia-600 border-fuchsia-300 text-white' };
    case 'gigantamax':
      return {
        label: `G-MAX${t.turnsRemaining ? ` ${t.turnsRemaining}T` : ''}`,
        colorClass: 'bg-rose-600 border-rose-300 text-white',
      };
    case 'dynamax':
      return {
        label: `D-MAX${t.turnsRemaining ? ` ${t.turnsRemaining}T` : ''}`,
        colorClass: 'bg-red-600 border-red-300 text-white',
      };
    case 'tera':
      return {
        label: `TERA ${(t.teraType ?? '').toUpperCase()}`.trim(),
        colorClass: 'bg-cyan-500 border-cyan-200 text-slate-950',
      };
    case 'z_move':
      return { label: 'Z-POWER', colorClass: 'bg-amber-400 border-amber-200 text-slate-950' };
    case 'primal':
      return { label: 'PRIMAL', colorClass: 'bg-orange-600 border-orange-300 text-white' };
    case 'ultra_burst':
      return { label: 'ULTRA', colorClass: 'bg-yellow-400 border-yellow-200 text-slate-950' };
    case 'species_form':
      return { label: 'FORM', colorClass: 'bg-emerald-600 border-emerald-300 text-white' };
    case 'bond_surge':
      return { label: 'BOND SURGE', colorClass: 'bg-sky-500 border-sky-200 text-slate-950' };
  }
}

const TransformVisualOverlay: React.FC<{ transform: ActiveTransformation; compact?: boolean }> = ({
  transform,
  compact = false,
}) => {
  const isMax = transform.type === 'gigantamax' || transform.type === 'dynamax';
  const isTera = transform.type === 'tera';
  const teraHex = transform.teraType ? TYPE_COLORS[transform.teraType]?.hex ?? transform.auraColor : transform.auraColor;

  return (
    <>
      {/* Pulsing transformation energy aura */}
      <motion.div
        animate={{ scale: isMax ? [1.02, 1.16, 1.02] : [0.94, 1.1, 0.94], opacity: [0.55, 0.92, 0.55] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="absolute inset-0 -m-3 rounded-full pointer-events-none blur-md z-0"
        style={{
          background: `radial-gradient(circle, ${transform.auraColor} 0%, transparent 72%)`,
        }}
      />

      {/* Terastallisation Crystalline Crown Jewel Overlay */}
      {isTera && (
        <motion.div
          animate={{ y: [-1, -4, -1], scale: [0.98, 1.05, 0.98] }}
          transition={{ duration: 1.6, repeat: Infinity }}
          className={`absolute left-1/2 -translate-x-1/2 pointer-events-none z-20 flex flex-col items-center ${
            compact ? '-top-3' : '-top-4'
          }`}
          aria-hidden="true"
        >
          <svg
            width={compact ? 30 : 38}
            height={compact ? 24 : 30}
            viewBox="0 0 40 32"
            className="drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]"
          >
            <polygon
              points="20,1 32,12 27,28 13,28 8,12"
              fill={teraHex}
              fillOpacity="0.92"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <polygon points="20,1 26,12 20,28 14,12" fill="#ffffff" fillOpacity="0.32" />
            <polygon points="4,15 11,11 13,25" fill={teraHex} fillOpacity="0.8" stroke="#ffffff" strokeWidth="1.5" />
            <polygon points="36,15 29,11 27,25" fill={teraHex} fillOpacity="0.8" stroke="#ffffff" strokeWidth="1.5" />
          </svg>
        </motion.div>
      )}

      {/* Gigantamax / Dynamax Floating Crimson Clouds */}
      {isMax && (
        <motion.div
          animate={{ y: [-1, -5, -1], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 1.8, repeat: Infinity }}
          className={`absolute left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-1 ${
            compact ? '-top-4' : '-top-6'
          }`}
          aria-hidden="true"
        >
          <span className="w-5 h-2 rounded-full bg-rose-500/90 border border-rose-200/80 shadow-[0_0_8px_rgba(244,63,94,0.95)]" />
          <span className="w-7 h-2.5 rounded-full bg-red-500/95 border border-rose-100/90 shadow-[0_0_10px_rgba(239,68,68,0.95)] -mt-1.5" />
          <span className="w-5 h-2 rounded-full bg-rose-500/90 border border-rose-200/80 shadow-[0_0_8px_rgba(244,63,94,0.95)]" />
        </motion.div>
      )}
    </>
  );
};

interface BattleScreenProps {
  run: RunState;
  meta: MetaSave;
  pendingEvents: BattleEvent[];
  requiresForcedSwitch: boolean;
  onAction: (action: BattleAction) => void;
  onTransform?: (type: TransformationType) => void;
  onEventsFinished: () => void;
  onToggleMute: () => void;
  onToggleSpeed: () => void;
  onOpenBackup: () => void;
  onReturnToTitle: () => void;
}

export const BattleScreen: React.FC<BattleScreenProps> = ({
  run,
  meta,
  pendingEvents,
  requiresForcedSwitch,
  onAction,
  onTransform,
  onEventsFinished,
  onToggleMute,
  onToggleSpeed,
  onOpenBackup,
  onReturnToTitle,
}) => {
  const [tab, setTab] = useState<BattleMenuTab>('fight');
  const [selectedMoveIdx, setSelectedMoveIdx] = useState(0);
  const [autoBattle, setAutoBattle] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [inspectMon, setInspectMon] = useState<{ mon: PokemonInstance; label: string } | null>(null);
  const [inspectMove, setInspectMove] = useState<{ move: MoveDef; pp: number; maxPp: number } | null>(null);

  // Visual playback state driven sequentially by BattleEvent[]
  const [isAnimating, setIsAnimating] = useState(false);
  const [logText, setLogText] = useState('');
  const [playerLunge, setPlayerLunge] = useState(false);
  const [enemyLunge, setEnemyLunge] = useState(false);
  const [playerHit, setPlayerHit] = useState(false);
  const [enemyHit, setEnemyHit] = useState(false);
  const [screenShake, setScreenShake] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingHitText[]>([]);
  const [ballAnim, setBallAnim] = useState<{ active: boolean; ballId: string; shakes: number; caught: boolean } | null>(null);
  const [activeMoveAnim, setActiveMoveAnim] = useState<ActiveMoveAnim | null>(null);
  const floatIdRef = useRef(1);

  const biome = BIOMES[run.biomeId];
  const player = run.party[run.activePartyIndex] ?? run.party[0];
  const enemy = run.encounter.enemies[run.encounter.activeEnemyIndex] ?? run.encounter.enemies[0];
  const playerSp = getSpecies(player.speciesId);
  const enemySp = getSpecies(enemy.speciesId);
  const playerForm = getCustomForm(player.customFormId);
  const enemyForm = getCustomForm(enemy.customFormId);
  const playerTypes = getEffectiveTypes(player);
  const enemyTypes = getEffectiveTypes(enemy);
  const playerBaseName = playerForm ? `${playerForm.name} ${playerSp.name}` : playerSp.name;
  const enemyBaseName = enemyForm ? `${enemyForm.name} ${enemySp.name}` : enemySp.name;
  const usesDistinctFormTitle = (t?: ActiveTransformation) =>
    t?.type === 'mega' || t?.type === 'primal' || t?.type === 'ultra_burst' || t?.type === 'species_form';
  const playerDisplayName = usesDistinctFormTitle(player.activeTransform)
    ? player.activeTransform!.formName
    : playerBaseName;
  const enemyDisplayName = usesDistinctFormTitle(enemy.activeTransform)
    ? enemy.activeTransform!.formName
    : enemyBaseName;
  const playerTransformBadge = player.activeTransform ? getTransformShortBadge(player.activeTransform) : null;
  const enemyTransformBadge = enemy.activeTransform ? getTransformShortBadge(enemy.activeTransform) : null;
  const playerIsMax =
    player.activeTransform?.type === 'gigantamax' || player.activeTransform?.type === 'dynamax';
  const enemyIsMax =
    enemy.activeTransform?.type === 'gigantamax' || enemy.activeTransform?.type === 'dynamax';

  // Force switch tab if active Pokémon fainted
  useEffect(() => {
    if (requiresForcedSwitch && !isAnimating) {
      setAutoBattle(false);
      setTab('party');
      setLogText(`Choose your next Pokémon!`);
    }
  }, [requiresForcedSwitch, isAnimating]);

  // Optional Auto-Battle for trivial wild encounters (HYP-196): pauses automatically on Boss/Trainer/low HP
  useEffect(() => {
    if (!autoBattle || isAnimating || requiresForcedSwitch || pauseOpen || pendingEvents.length > 0) return;
    if (run.encounter.type !== 'wild' || player.hp / Math.max(1, player.maxHp) < 0.3) {
      setAutoBattle(false);
      return;
    }
    const timer = setTimeout(() => {
      let bestIdx = 0;
      let bestMax = -1;
      player.moves.forEach((slot, idx) => {
        if (slot.pp <= 0) return;
        const est = estimateMoveDamageRange(player, enemy, getMove(slot.moveId), run.biomeId);
        const score = est ? est.max : 1;
        if (score > bestMax) {
          bestMax = score;
          bestIdx = idx;
        }
      });
      onAction({ type: 'MOVE', moveIndex: bestIdx });
    }, 280);
    return () => clearTimeout(timer);
  }, [autoBattle, isAnimating, requiresForcedSwitch, pauseOpen, pendingEvents.length, run.wave, player.hp, enemy.hp]);

  // Set opening wave message when idle and empty
  useEffect(() => {
    if (pendingEvents.length === 0 && !isAnimating) {
      if (run.encounter.type === 'trainer') {
        setLogText(`${run.encounter.trainerTitle} ${run.encounter.trainerName} challenges you!`);
      } else if (run.encounter.type === 'boss') {
        setLogText(`A Boss ${enemyDisplayName} appeared! Break its shields!`);
      } else {
        setLogText(`A wild ${enemyDisplayName} appeared! What will ${playerDisplayName} do?`);
      }
    }
  }, [run.wave, run.encounter.activeEnemyIndex]);

  // Low-HP beep management
  useEffect(() => {
    const lowHp = player.hp > 0 && player.hp / Math.max(1, player.maxHp) <= 0.22;
    audio.setLowHpBeep(meta.settings.lowHpBeep && lowHp && !pauseOpen);
    return () => audio.stopLowHpBeep();
  }, [player.hp, player.maxHp, meta.settings.lowHpBeep, pauseOpen]);

  // Sequential BattleEvent animation queue consumer
  useEffect(() => {
    if (pendingEvents.length === 0) return;
    let cancelled = false;
    setIsAnimating(true);

    const speedDiv =
      meta.settings.battleSpeed === 4 ? 0.22 : meta.settings.battleSpeed === 2 ? 0.52 : 1;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, Math.max(35, ms * speedDiv)));

    const pushFloat = (side: 'player' | 'enemy', text: string, color: string) => {
      const id = ++floatIdRef.current;
      setFloatingTexts((prev) => [...prev, { id, side, text, color }]);
      setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((f) => f.id !== id));
      }, 900);
    };

    (async () => {
      for (const ev of pendingEvents) {
        if (cancelled) return;

        switch (ev.type) {
          case 'MESSAGE':
            setLogText(ev.text);
            await wait(520);
            break;

          case 'MOVE_USED': {
            const animMs = getEffectiveMoveAnimMs(
              ev.moveId,
              meta.settings.battleSpeed,
              Boolean(meta.settings.reducedMotion),
              Boolean(meta.settings.skipAnimations)
            );
            setLogText(`${ev.side === 'player' ? playerDisplayName : enemyDisplayName} used ${ev.moveName}!`);
            if (!meta.settings.skipAnimations) {
              setActiveMoveAnim({ key: ++floatIdRef.current, moveId: ev.moveId, side: ev.side });
            }
            const lungeMs = Math.max(90, Math.round(animMs * 0.36));
            const restMs = Math.max(40, animMs - lungeMs);
            if (ev.side === 'player') {
              setPlayerLunge(true);
              await new Promise((r) => setTimeout(r, lungeMs));
              if (cancelled) return;
              setPlayerLunge(false);
            } else {
              setEnemyLunge(true);
              await new Promise((r) => setTimeout(r, lungeMs));
              if (cancelled) return;
              setEnemyLunge(false);
            }
            // Wait for the full move animation to finish recognisably before advancing (HYP-142)
            await new Promise((r) => setTimeout(r, restMs + 35));
            if (cancelled) return;
            setActiveMoveAnim(null);
            break;
          }

          case 'ITEM_TRIGGER':
            setLogText(ev.text);
            audio.playBlip();
            pushFloat(ev.side, ev.itemName.toUpperCase(), 'text-amber-300');
            await wait(340);
            break;

          case 'TRANSFORM':
            audio.playEvolve();
            pushFloat(ev.side, ev.formName.toUpperCase(), 'text-fuchsia-300');
            await wait(520);
            break;

          case 'AWAKENED':
            audio.playLevelUp();
            pushFloat('player', `⚡ ${ev.passiveName.toUpperCase()}`, 'text-amber-300');
            await wait(500);
            break;

          case 'BOND_UNLOCKED':
            audio.playEvolve();
            pushFloat('player', '💠 BOND SURGE READY!', 'text-sky-300');
            await wait(500);
            break;

          case 'EXCEPTIONAL_REVEAL':
            audio.playSuperEffective();
            pushFloat('enemy', `${ev.label.toUpperCase()}!`, 'text-rose-300');
            await wait(480);
            break;

          case 'DAMAGE': {
            if (ev.effectiveness >= 2 || ev.isCrit) {
              audio.playSuperEffective();
              haptics.superEffective();
              setScreenShake(true);
              setTimeout(() => setScreenShake(false), 260);
            } else if (ev.effectiveness < 1) {
              audio.playNotVeryEffective();
              haptics.hit();
            } else {
              audio.playHit();
              haptics.hit();
            }

            if (ev.targetSide === 'enemy') {
              setEnemyHit(true);
              setTimeout(() => setEnemyHit(false), 260);
            } else {
              setPlayerHit(true);
              setTimeout(() => setPlayerHit(false), 260);
            }

            const tag = ev.shieldBroken
              ? `-${ev.amount} SHIELD!`
              : ev.isCrit
                ? `-${ev.amount} CRIT!`
                : `-${ev.amount}`;
            const color =
              ev.effectiveness >= 2 || ev.isCrit
                ? 'text-amber-300'
                : ev.effectiveness < 1
                  ? 'text-slate-300'
                  : 'text-rose-400';
            pushFloat(ev.targetSide, tag, color);
            await wait(420);
            break;
          }

          case 'HEAL':
            audio.playHeal();
            pushFloat(ev.targetSide, `+${ev.amount} HP`, 'text-emerald-300');
            await wait(320);
            break;

          case 'STAT_STAGE':
            if (ev.delta > 0) {
              audio.playStatUp();
              pushFloat(ev.targetSide, `▲ ${ev.stat.toUpperCase()} +${ev.delta}`, 'text-sky-300');
            } else {
              audio.playStatDown();
              pushFloat(ev.targetSide, `▼ ${ev.stat.toUpperCase()} ${ev.delta}`, 'text-orange-300');
            }
            await wait(320);
            break;

          case 'STATUS_APPLIED':
            audio.playStatus();
            pushFloat(ev.targetSide, ev.status.toUpperCase(), 'text-fuchsia-300');
            await wait(320);
            break;

          case 'BALL_THROW':
            audio.playBallThrow();
            setBallAnim({ active: true, ballId: ev.ballId, shakes: 0, caught: false });
            await wait(450);
            break;

          case 'BALL_SHAKE':
            audio.playBallShake();
            haptics.ballShake();
            setBallAnim((prev) => ({
              active: true,
              ballId: prev?.ballId ?? 'poke_ball',
              shakes: ev.shakeNumber,
              caught: false,
            }));
            await wait(520);
            break;

          case 'CAUGHT':
            audio.playBallCatch();
            haptics.caught();
            setBallAnim((prev) => ({
              active: true,
              ballId: prev?.ballId ?? 'poke_ball',
              shakes: 3,
              caught: true,
            }));
            await wait(750);
            setBallAnim(null);
            break;

          case 'BALL_BROKE_FREE':
            audio.playCancel();
            setBallAnim(null);
            await wait(300);
            break;

          case 'FAINT':
            audio.playFaint();
            await wait(450);
            break;

          case 'LEVEL_UP':
            audio.playLevelUp();
            haptics.levelUp();
            pushFloat('player', `LV. ${ev.newLevel}!`, 'text-amber-300');
            await wait(500);
            break;

          case 'VICTORY':
            audio.playVictory();
            await wait(500);
            break;

          default:
            break;
        }
      }

      if (!cancelled) {
        setIsAnimating(false);
        onEventsFinished();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pendingEvents]);

  // Keyboard navigation for Windows desktop
  useKeyboardNav({
    enabled: !isAnimating && !pauseOpen && !inspectMon && !inspectMove,
    onLeft: () => {
      if (tab === 'fight') {
        audio.playBlip();
        setSelectedMoveIdx((i) => (i % 2 === 1 ? i - 1 : Math.min(player.moves.length - 1, i + 1)));
      }
    },
    onRight: () => {
      if (tab === 'fight') {
        audio.playBlip();
        setSelectedMoveIdx((i) => (i % 2 === 0 && i + 1 < player.moves.length ? i + 1 : i - (i % 2)));
      }
    },
    onUp: () => {
      if (tab === 'fight') {
        audio.playBlip();
        setSelectedMoveIdx((i) => (i >= 2 ? i - 2 : i));
      }
    },
    onDown: () => {
      if (tab === 'fight') {
        audio.playBlip();
        setSelectedMoveIdx((i) => (i + 2 < player.moves.length ? i + 2 : i));
      }
    },
    onConfirm: () => {
      if (tab === 'fight' && !requiresForcedSwitch) {
        const slot = player.moves[selectedMoveIdx];
        if (slot && slot.pp > 0) {
          audio.unlock();
          audio.playConfirm();
          onAction({ type: 'MOVE', moveIndex: selectedMoveIdx });
        }
      }
    },
    onBack: () => {
      if (tab !== 'fight' && !requiresForcedSwitch) {
        audio.playCancel();
        setTab('fight');
      }
    },
  });

  const playerHpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
  const prevLvExp = expForLevel(player.level);
  const nextLvExp = expForLevel(player.level + 1);
  const expPct =
    player.level >= run.levelCap
      ? 100
      : Math.max(0, Math.min(100, ((player.exp - prevLvExp) / Math.max(1, nextLvExp - prevLvExp)) * 100));

  const hpBarColor = (pct: number) =>
    pct > 50 ? 'bg-emerald-400' : pct > 22 ? 'bg-amber-400' : 'bg-rose-500';

  const allBallIds = [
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
  // Only show Pokéballs currently owned in inventory!
  const ownedBallIds = allBallIds.filter((id) => (run.bag[id] ?? 0) > 0);

  // Active stackable Enchantments on player Pokémon (for visible battle aura & rune icons!)
  const playerEnchants = player.heldItems
    .map((h) => ({ item: ITEMS[h.itemId], count: h.count }))
    .filter((x) => x.item?.category === 'enchant');
  const primaryEnchantAura = playerEnchants[0]?.item.enchantAuraColor;

  const playerShinyStyle = getCustomShinyStyle(player.speciesId, player.shinyTier ?? (player.shiny ? 1 : 0));
  const enemyShinyStyle = getCustomShinyStyle(enemy.speciesId, enemy.shinyTier ?? (enemy.shiny ? 1 : 0));
  const availableTransforms =
    onTransform && !requiresForcedSwitch ? getAvailableTransformations(run, player) : [];

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-slate-950 safe-top safe-bottom safe-x overflow-hidden select-none">
      {/* Compact Top Wave Header */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-900/95 border-b border-slate-800 shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-pixel text-[11px] sm:text-xs bg-amber-500 text-slate-950 px-2 py-0.5 rounded-sm shrink-0">
            W{run.wave}
          </span>
          <div className="min-w-0">
            <div className="font-pixel text-[11px] sm:text-xs text-white truncate">
              {biome.name} <span className="text-slate-400">({run.biomeWave}/10)</span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-2">
              <span>Cap Lv.{run.levelCap}</span>
              <span className="text-amber-300 font-mono">{run.gold}G</span>
              {run.lureWavesRemaining > 0 && (
                <span className="text-cyan-300">🧲{run.lureWavesRemaining}w</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {run.encounter.type === 'wild' && (
            <button
              type="button"
              onClick={() => {
                audio.playBlip();
                setAutoBattle((v) => !v);
              }}
              className={`min-h-[38px] px-2 rounded border font-pixel text-[10px] ${
                autoBattle
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 animate-pulse'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
              title="Toggle Auto-Battle for trivial wild encounters (pauses on low HP / Boss)"
            >
              AUTO
            </button>
          )}
          <button
            onClick={() => {
              audio.unlock();
              audio.playBlip();
              onToggleSpeed();
            }}
            className={`min-h-[38px] px-2 rounded border font-pixel text-[10px] flex items-center gap-1 ${
              meta.settings.battleSpeed === 4
                ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200'
                : meta.settings.battleSpeed === 2
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title="Cycle Battle Speed (1x / 2x / 4x)"
          >
            <FastForward className="w-3.5 h-3.5" />
            {meta.settings.battleSpeed}x
          </button>
          <button
            onClick={() => {
              audio.unlock();
              onToggleMute();
            }}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded border bg-slate-800 border-slate-700 text-amber-300"
            title="Mute / Unmute"
          >
            {meta.settings.muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => {
              audio.playBlip();
              setPauseOpen(true);
            }}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded border bg-slate-800 border-slate-700 text-slate-200"
            title="Pause Menu"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Responsive Layout: Portrait = Stacked (Top Stage / Bottom Controls); Landscape/Desktop = Widescreen */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* === BATTLE STAGE === */}
        <motion.div
          animate={screenShake ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.25 }}
          className="relative flex-1 min-h-[46%] lg:min-h-0 overflow-hidden flex flex-col justify-between p-2.5 sm:p-4"
        >
          {/* Authentic GBA/DS Layered Biome Background */}
          <BattleBackdrop biomeId={run.biomeId} />

          {/* Explicit 100%-Coverage Move Animation Layer */}
          <MoveAnimationLayer
            active={activeMoveAnim}
            reducedMotion={Boolean(meta.settings.reducedMotion)}
            speedMultiplier={meta.settings.battleSpeed}
          />
          {/* Trainer Party Pips (if trainer battle) */}
          {run.encounter.type === 'trainer' && (
            <div className="absolute top-2 right-2.5 z-10 flex items-center gap-1 bg-slate-950/75 border border-slate-700 px-2 py-1 rounded text-[10px] font-pixel text-amber-300">
              <span>{run.encounter.trainerTitle} {run.encounter.trainerName}</span>
              <div className="flex gap-1 ml-1">
                {run.encounter.enemies.map((e) => (
                  <span
                    key={e.uid}
                    className={`w-2.5 h-2.5 rounded-full border ${
                      e.hp > 0 ? 'bg-rose-500 border-rose-200' : 'bg-slate-700 border-slate-500'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ENEMY HUD PLATE (Top-Left, z-20 above sprites so HP is never obscured — HYP-143) */}
          <div className="relative z-20 shrink-0 max-w-[275px] sm:max-w-[320px] w-[78%] sm:w-[72%]">
            {run.playerMode === 'coop' && run.asymmetricRole && (
              <div className="mb-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-indigo-950/90 border border-indigo-400/70 text-[9px] font-pixel text-indigo-200">
                <span>ROLE: {ASYMMETRIC_COOP_ROLES[run.asymmetricRole].name.toUpperCase()}</span>
                <span className="text-slate-300 font-sans">
                  ({ASYMMETRIC_COOP_ROLES[run.asymmetricRole].description})
                </span>
              </div>
            )}
            <div className="hud-plate-enemy bg-slate-950/92 border-l-4 border-y-2 border-r-2 border-rose-500/85 pl-2.5 pr-4 py-1.5 sm:py-2 shadow-lg">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="font-pixel text-xs sm:text-sm text-white truncate">{enemyDisplayName}</span>
                  {enemyShinyStyle && (
                    <span className={`font-pixel text-[10px] shrink-0 ${enemyShinyStyle.colorClass}`} title={enemyShinyStyle.label}>
                      {enemyShinyStyle.stars}
                    </span>
                  )}
                  {enemy.isBoss && (
                    <span className="px-1 py-0.5 bg-rose-600 text-white font-pixel text-[8px] rounded-sm shrink-0">
                      BOSS
                    </span>
                  )}
                  {enemy.exceptionalTrait && (
                    <span
                      className="px-1 py-0.5 bg-amber-500 text-slate-950 font-pixel text-[8px] rounded-sm shrink-0"
                      title={EXCEPTIONAL_TRAITS[enemy.exceptionalTrait].description}
                    >
                      {EXCEPTIONAL_TRAITS[enemy.exceptionalTrait].icon} {EXCEPTIONAL_TRAITS[enemy.exceptionalTrait].label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-pixel text-[11px] text-amber-300">Lv.{enemy.level}</span>
                  <button
                    onClick={() => setInspectMon({ mon: enemy, label: enemy.isBoss ? 'Enemy Biome Boss' : 'Enemy Foe' })}
                    className="p-1 text-slate-300 hover:text-amber-300"
                    aria-label="Inspect foe"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Types + Form + Transform + Status */}
              <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                {enemyTransformBadge && (
                  <span className={`px-1 py-0.5 font-pixel text-[8px] rounded-sm border ${enemyTransformBadge.colorClass}`}>
                    {enemyTransformBadge.label}
                  </span>
                )}
                {enemyForm && (
                  <span className={`px-1 py-0.5 font-pixel text-[8px] rounded-sm border ${enemyForm.badgeClass}`}>
                    {enemyForm.badgeText}
                  </span>
                )}
                {enemyTypes.map((t) => (
                  <TypeBadge key={t} type={t} />
                ))}
                {enemy.status && (
                  <span className="px-1.5 py-0.5 bg-fuchsia-600 text-white font-pixel text-[8px] rounded-sm">
                    {enemy.status}
                  </span>
                )}
              </div>

              {/* Enemy HP Bar with Boss Multi-Segment Shield Dividers */}
              <div className="relative mt-1.5 h-3 bg-slate-900 rounded-sm border border-slate-600 overflow-hidden">
                <motion.div
                  className={`h-full ${hpBarColor(enemyHpPct)}`}
                  animate={{ width: `${enemyHpPct}%` }}
                  transition={{ duration: 0.35 }}
                />
                {enemy.isBoss &&
                  enemy.bossMaxShields &&
                  Array.from({ length: enemy.bossMaxShields }).map((_, idx) => {
                    const leftPct = ((idx + 1) / (enemy.bossMaxShields! + 1)) * 100;
                    return (
                      <div
                        key={idx}
                        className="absolute top-0 bottom-0 w-[2px] bg-slate-950/90"
                        style={{ left: `${leftPct}%` }}
                      />
                    );
                  })}
              </div>

              {/* Enemy Pixel-Font HP Readout + Visible Held Items (HYP-143 & HYP-163) */}
              <div className="flex items-center justify-between gap-2 text-[10px] font-pixel text-slate-100 mt-1">
                <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
                  <span className="text-slate-300 shrink-0">HP</span>
                  {enemy.heldItems.slice(0, 4).map((h) => (
                    <span
                      key={h.itemId}
                      title={`Foe holds ${getItem(h.itemId).name} x${h.count}: ${getItem(h.itemId).description}`}
                      className="text-[10px] shrink-0"
                    >
                      {getItem(h.itemId).icon}
                      {h.count > 1 ? h.count : ''}
                    </span>
                  ))}
                </div>
                <span className="shrink-0 tabular-nums">{enemy.hp}/{enemy.maxHp}</span>
              </div>

              {/* Boss Shield Pips */}
              {enemy.isBoss && enemy.bossMaxShields ? (
                <div className="flex items-center gap-1 mt-1 text-[9px] font-pixel text-rose-300">
                  <Shield className="w-3 h-3" />
                  <span>
                    {(enemy.bossShields ?? 0) > 0
                      ? `${enemy.bossShields} Shield${enemy.bossShields === 1 ? '' : 's'} Active`
                      : 'Shields Broken — Catchable!'}
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          {/* SPRITE ARENA (Middle, strictly bounded between HUD plates) */}
          <div className="relative flex-1 min-h-0 flex items-center justify-between px-3 sm:px-10 py-1">
            {/* Player Platform & Back Sprite (Bottom-Left) + Visible Enchantment Aura */}
            <div className="relative self-end pb-1 sm:pb-3">
              <BattlePad biomeId={run.biomeId} size="player" />
              {primaryEnchantAura && !player.activeTransform && player.hp > 0 && (
                <motion.div
                  animate={{ scale: [0.95, 1.08, 0.95], opacity: [0.55, 0.9, 0.55] }}
                  transition={{ duration: 1.8, repeat: Infinity }}
                  className="absolute inset-0 -m-2 rounded-full pointer-events-none blur-md z-0"
                  style={{
                    background: `radial-gradient(circle, ${primaryEnchantAura} 0%, transparent 70%)`,
                  }}
                />
              )}
              {player.activeTransform && player.hp > 0 && (
                <TransformVisualOverlay transform={player.activeTransform} />
              )}
              <motion.div
                key={`${player.uid}_${player.activeTransform?.type ?? 'base'}`}
                initial={{ x: -50, opacity: 0 }}
                animate={{
                  x: playerLunge ? 34 : playerHit ? -14 : 0,
                  y: playerLunge ? -16 : 0,
                  scale: playerIsMax ? 1.24 : 1,
                  opacity: player.hp <= 0 ? 0.15 : playerHit ? 0.5 : 1,
                }}
                transition={{ duration: 0.18 }}
                className="relative z-10 cursor-pointer origin-bottom"
                onClick={() => setInspectMon({ mon: player, label: 'Your Active Pokémon' })}
              >
                <SpriteImage
                  speciesId={player.speciesId}
                  variant="back"
                  shiny={player.shiny}
                  shinyTier={player.shinyTier}
                  customFormId={player.customFormId}
                  activeTransform={player.activeTransform}
                  fusion={player.fusion}
                  reducedMotion={Boolean(meta.settings.reducedMotion)}
                  className="w-24 h-24 sm:w-36 sm:h-36 md:w-40 md:h-40 drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]"
                />
              </motion.div>
              {/* Visible Enchantment Rune Strip under Player Sprite */}
              {playerEnchants.length > 0 && player.hp > 0 && (
                <div className="relative z-20 flex items-center justify-center gap-1 mt-0.5 flex-wrap max-w-[170px]">
                  {playerEnchants.map(({ item, count }) => (
                    <span
                      key={item.id}
                      title={`${item.name} x${count}: ${item.description}`}
                      className="px-1 py-0.5 rounded bg-slate-950/85 border text-[9px] font-pixel text-white flex items-center gap-0.5 shadow"
                      style={{ borderColor: item.color }}
                    >
                      <span>{item.icon}</span>
                      <span>{count > 1 ? `x${count}` : item.enchantShortTag}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Floating Damage / Stat Texts for Player */}
              <AnimatePresence>
                {floatingTexts
                  .filter((f) => f.side === 'player')
                  .map((f) => (
                    <motion.div
                      key={f.id}
                      initial={{ y: 0, opacity: 1, scale: 0.8 }}
                      animate={{ y: -42, opacity: 0, scale: 1.15 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.85 }}
                      className={`absolute -top-4 left-1/2 -translate-x-1/2 font-pixel text-xs sm:text-sm whitespace-nowrap drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] z-30 ${f.color}`}
                    >
                      {f.text}
                    </motion.div>
                  ))}
              </AnimatePresence>
            </div>

            {/* Enemy Platform & Front Sprite (Top-Right) */}
            <div className="relative self-start pt-1 sm:pt-3">
              <BattlePad biomeId={run.biomeId} size="enemy" />
              {ballAnim?.active ? (
                <motion.div
                  animate={
                    ballAnim.caught
                      ? { scale: [1, 1.25, 1], rotate: 0 }
                      : { rotate: [0, -24, 24, -16, 16, 0] }
                  }
                  transition={{ duration: 0.45 }}
                  className="w-24 h-24 sm:w-32 sm:h-32 flex flex-col items-center justify-center relative z-20"
                >
                  {getItem(ballAnim.ballId).spriteUrl ? (
                    <img
                      src={getItem(ballAnim.ballId).spriteUrl}
                      alt={getItem(ballAnim.ballId).name}
                      className="w-14 h-14 sm:w-16 sm:h-16 pixelated drop-shadow-lg"
                    />
                  ) : (
                    <div className="text-4xl sm:text-5xl drop-shadow-lg">{getItem(ballAnim.ballId).icon}</div>
                  )}
                  {ballAnim.caught && (
                    <div className="font-pixel text-xs text-amber-300 mt-1 flex items-center gap-1">
                      <Sparkles className="w-4 h-4" /> CAUGHT!
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="relative">
                  {enemy.activeTransform && enemy.hp > 0 && (
                    <TransformVisualOverlay transform={enemy.activeTransform} compact />
                  )}
                  <motion.div
                    key={`${enemy.uid}_${enemy.activeTransform?.type ?? 'base'}`}
                    initial={{ x: 50, opacity: 0 }}
                    animate={{
                      x: enemyLunge ? -34 : enemyHit ? 14 : 0,
                      y: enemyLunge ? 16 : 0,
                      scale: enemyIsMax ? 1.24 : 1,
                      opacity: enemy.hp <= 0 ? 0.15 : enemyHit ? 0.5 : 1,
                    }}
                    transition={{ duration: 0.18 }}
                    className="relative z-10 cursor-pointer origin-bottom"
                    onClick={() => setInspectMon({ mon: enemy, label: enemy.isBoss ? 'Biome Boss' : 'Foe' })}
                  >
                    <SpriteImage
                      speciesId={enemy.speciesId}
                      variant="front"
                      shiny={enemy.shiny}
                      shinyTier={enemy.shinyTier}
                      customFormId={enemy.customFormId}
                      activeTransform={enemy.activeTransform}
                      fusion={enemy.fusion}
                      reducedMotion={Boolean(meta.settings.reducedMotion)}
                      className="w-24 h-24 sm:w-34 sm:h-34 md:w-38 md:h-38 drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]"
                    />
                  </motion.div>
                </div>
              )}

              {/* Floating Damage / Stat Texts for Enemy */}
              <AnimatePresence>
                {floatingTexts
                  .filter((f) => f.side === 'enemy')
                  .map((f) => (
                    <motion.div
                      key={f.id}
                      initial={{ y: 0, opacity: 1, scale: 0.8 }}
                      animate={{ y: -42, opacity: 0, scale: 1.15 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.85 }}
                      className={`absolute -top-4 left-1/2 -translate-x-1/2 font-pixel text-xs sm:text-sm whitespace-nowrap drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] z-30 ${f.color}`}
                    >
                      {f.text}
                    </motion.div>
                  ))}
              </AnimatePresence>
            </div>
          </div>

          {/* PLAYER HUD PLATE (Bottom-Right, z-20 above sprites so HP is never obscured — HYP-143) */}
          <div className="relative z-20 shrink-0 self-end max-w-[290px] sm:max-w-[335px] w-[82%] sm:w-[78%]">
            <div className="hud-plate-player bg-slate-950/94 border-r-4 border-y-2 border-l-2 border-emerald-400/85 pl-4 pr-2.5 py-1.5 sm:py-2 shadow-lg">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="font-pixel text-xs sm:text-sm text-white truncate">{playerDisplayName}</span>
                  {playerShinyStyle && (
                    <span className={`font-pixel text-[10px] shrink-0 ${playerShinyStyle.colorClass}`} title={playerShinyStyle.label}>
                      {playerShinyStyle.stars}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-pixel text-[11px] text-emerald-300">Lv.{player.level}</span>
                  <button
                    onClick={() => setInspectMon({ mon: player, label: 'Your Active Pokémon' })}
                    className="p-1 text-slate-300 hover:text-amber-300"
                    aria-label="Inspect your Pokémon"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Player Badges & Active Types (reflects Mega/Tera/G-Max/Primal/Custom Form/Status) */}
              {(playerTransformBadge || playerForm || player.status) && (
                <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                  {playerTransformBadge && (
                    <span className={`px-1 py-0.5 font-pixel text-[8px] rounded-sm border shrink-0 ${playerTransformBadge.colorClass}`}>
                      {playerTransformBadge.label}
                    </span>
                  )}
                  {playerForm && (
                    <span className={`px-1 py-0.5 font-pixel text-[8px] rounded-sm border shrink-0 ${playerForm.badgeClass}`}>
                      {playerForm.badgeText}
                    </span>
                  )}
                  {player.activeTransform &&
                    playerTypes.map((t) => <TypeBadge key={t} type={t} />)}
                  {player.status && (
                    <span className="px-1.5 py-0.5 bg-fuchsia-600 text-white font-pixel text-[8px] rounded-sm shrink-0">
                      {player.status}
                    </span>
                  )}
                </div>
              )}

              {/* Player HP Bar */}
              <div className="mt-1 h-3 bg-slate-900 rounded-sm border border-slate-600 overflow-hidden">
                <motion.div
                  className={`h-full ${hpBarColor(playerHpPct)}`}
                  animate={{ width: `${playerHpPct}%` }}
                  transition={{ duration: 0.35 }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-pixel text-slate-200 mt-1">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {player.heldItems.slice(0, 5).map((h) => (
                    <span key={h.itemId} title={`${getItem(h.itemId).name} x${h.count}`} className="text-[10px]">
                      {getItem(h.itemId).icon}
                      {h.count > 1 ? h.count : ''}
                    </span>
                  ))}
                </div>
                <span>
                  {player.hp}/{player.maxHp} HP
                </span>
              </div>

              {/* XP Bar */}
              <div className="mt-1 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-sky-400"
                  animate={{ width: `${expPct}%` }}
                  transition={{ duration: 0.4 }}
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* === BATTLE CONTROL DECK (Bottom Half on Portrait, Right Panel on Desktop) === */}
        <div className="lg:w-[420px] xl:w-[460px] bg-slate-900 border-t-2 lg:border-t-0 lg:border-l-2 border-slate-700 flex flex-col shrink-0">
          {/* Battle Log Dialogue Box */}
          <div className="px-3 py-2 bg-slate-950 border-b border-slate-800 min-h-[46px] flex items-center justify-between gap-2">
            <p className="font-pixel text-[11px] sm:text-xs text-slate-100 leading-snug">{logText}</p>
            {isAnimating && (
              <span className="text-[10px] font-pixel text-amber-400 animate-pulse shrink-0">...</span>
            )}
          </div>

          {/* Action Tabs (Fight / Ball / Pokémon / Run) */}
          <div className="grid grid-cols-4 gap-1 p-1.5 bg-slate-900 border-b border-slate-800 shrink-0">
            {[
              { id: 'fight' as const, label: 'Fight', icon: Swords, color: 'text-rose-400' },
              { id: 'ball' as const, label: 'Ball', icon: CircleDot, color: 'text-amber-400' },
              { id: 'party' as const, label: 'Party', icon: Users, color: 'text-emerald-400' },
              { id: 'run' as const, label: 'Run', icon: Footprints, color: 'text-sky-400' },
            ].map((t) => {
              const Icon = t.icon;
              const disabled = requiresForcedSwitch && t.id !== 'party';
              return (
                <button
                  key={t.id}
                  disabled={disabled || isAnimating}
                  onClick={() => {
                    audio.unlock();
                    audio.playBlip();
                    setTab(t.id);
                  }}
                  className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded font-pixel text-[11px] border-2 transition ${
                    tab === t.id
                      ? 'bg-slate-800 border-amber-400 text-white'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 disabled:opacity-35'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${t.color}`} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Content */}
          <div className="p-2 flex-1 overflow-y-auto">
            {/* FIGHT TAB: Optional Transformation Bar + 2x2 Move Grid */}
            {tab === 'fight' && (
              <div className="space-y-2">
                {onTransform && availableTransforms.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {availableTransforms.map((tType) => {
                      const tMeta = TRANSFORM_LABELS[tType];
                      return (
                        <button
                          key={tType}
                          disabled={isAnimating}
                          onClick={() => {
                            audio.unlock();
                            audio.playEvolve();
                            onTransform(tType);
                          }}
                          className={`px-2.5 py-1.5 rounded border-2 font-pixel text-[10px] flex items-center gap-1 shrink-0 hover:brightness-110 disabled:opacity-40 ${tMeta.color}`}
                        >
                          <span>{tMeta.icon}</span>
                          <span>{tMeta.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                {player.moves.map((slot, idx) => {
                  const def = getMove(slot.moveId);
                  const tc = TYPE_COLORS[def.type];
                  const eff =
                    def.category !== 'status' ? getTypeEffectiveness(def.type, enemyTypes) : null;
                  const effBadge = eff !== null ? getEffectivenessLabel(eff) : null;
                  const dmgPreview = estimateMoveDamageRange(player, enemy, def, run.biomeId);
                  const isSelected = idx === selectedMoveIdx;

                  return (
                    <div
                      key={slot.moveId}
                      className={`relative rounded-lg border-2 overflow-hidden transition ${
                        isSelected ? 'ring-2 ring-amber-300 border-white' : tc.border
                      } bg-slate-950/90`}
                    >
                      <button
                        disabled={isAnimating || slot.pp <= 0 || requiresForcedSwitch}
                        onMouseEnter={() => setSelectedMoveIdx(idx)}
                        onClick={() => {
                          audio.unlock();
                          audio.playConfirm();
                          onAction({ type: 'MOVE', moveIndex: idx });
                        }}
                        className="pixel-btn w-full h-full p-2.5 pr-8 text-left flex flex-col justify-between gap-1 hover:bg-slate-800/80 disabled:opacity-40"
                      >
                        <div className="font-pixel text-xs text-white leading-tight truncate flex items-center justify-between gap-1">
                          <span className="truncate">{def.name}</span>
                          {dmgPreview && dmgPreview.max > 0 && (
                            <span
                              className="text-[9px] font-mono text-amber-300 shrink-0"
                              title={`Estimated damage (${BIOME_MODIFIERS[run.biomeId]?.name ?? ''})`}
                            >
                              ~{dmgPreview.min}-{dmgPreview.max}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1 flex-wrap">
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

                      {/* Touch-friendly (i) Inspect Button — zero hover-only traps */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          audio.playBlip();
                          setInspectMove({ move: def, pp: slot.pp, maxPp: slot.maxPp });
                        }}
                        aria-label={`Inspect ${def.name}`}
                        className="absolute top-1 right-1 w-7 h-7 flex items-center justify-center rounded bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-amber-300"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
                </div>
              </div>
            )}

            {/* BALL TAB (Only owned Pokéballs shown, using real PokéAPI item sprites!) */}
            {tab === 'ball' && (
              <div className="space-y-2">
                {run.encounter.type === 'trainer' && (
                  <div className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded p-2">
                    You cannot catch another Trainer&apos;s Pokémon!
                  </div>
                )}
                {enemy.isBoss && (enemy.bossShields ?? 0) > 0 && (
                  <div className="text-xs text-amber-300 bg-amber-950/60 border border-amber-500/40 rounded p-2">
                    Break all {enemy.bossShields} remaining Boss Shield(s) before throwing a Pokéball!
                  </div>
                )}
                {ownedBallIds.length === 0 ? (
                  <div className="text-xs text-slate-400 bg-slate-950/80 border border-slate-800 rounded p-3 text-center font-pixel">
                    No Pokéballs in inventory — buy some at the Poké Mart!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {ownedBallIds.map((bId) => {
                      const b = getItem(bId);
                      const count = run.bag[bId] ?? 0;
                      return (
                        <button
                          key={bId}
                          disabled={isAnimating || run.encounter.type === 'trainer'}
                          onClick={() => {
                            audio.unlock();
                            audio.playConfirm();
                            onAction({ type: 'BALL', ballId: bId });
                          }}
                          title={b.description}
                          className="pixel-btn bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border-2 border-slate-700 hover:border-amber-400 rounded-lg p-2 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {b.spriteUrl ? (
                              <img src={b.spriteUrl} alt={b.name} className="w-8 h-8 pixelated shrink-0" />
                            ) : (
                              <span className="text-2xl">{b.icon}</span>
                            )}
                            <div className="text-left min-w-0">
                              <div className="font-pixel text-[11px] text-white truncate">{b.name}</div>
                              <div className="text-[9px] text-slate-400 truncate">
                                {b.id === 'quick_ball'
                                  ? '4x Turn 1'
                                  : b.id === 'dusk_ball'
                                    ? '3.2x Dark'
                                    : b.id === 'net_ball'
                                      ? '3.5x Wtr/Bug'
                                      : b.id === 'timer_ball'
                                        ? 'Up to 4x'
                                        : b.ballMultiplier === 255
                                          ? '100% Catch'
                                          : `${b.ballMultiplier}x Rate`}
                              </div>
                            </div>
                          </div>
                          <span className="font-pixel text-xs text-amber-300 shrink-0">x{count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* PARTY TAB (Switch & Inspect) */}
            {tab === 'party' && (
              <div className="grid grid-cols-2 gap-2">
                {run.party.map((mon, idx) => {
                  const sp = getSpecies(mon.speciesId);
                  const isActive = idx === run.activePartyIndex;
                  const hpPct = Math.round((mon.hp / Math.max(1, mon.maxHp)) * 100);
                  return (
                    <div
                      key={mon.uid}
                      className={`relative rounded-lg border-2 p-2 ${
                        isActive
                          ? 'bg-emerald-950/50 border-emerald-400'
                          : mon.hp <= 0
                            ? 'bg-slate-950/60 border-rose-900 opacity-55'
                            : 'bg-slate-950/90 border-slate-700 hover:border-amber-400'
                      }`}
                    >
                      <button
                        disabled={isAnimating || isActive || mon.hp <= 0}
                        onClick={() => {
                          audio.unlock();
                          audio.playConfirm();
                          onAction({ type: 'SWITCH', partyIndex: idx });
                          setTab('fight');
                        }}
                        className="w-full text-left pr-6"
                      >
                        <div className="flex items-center gap-1.5">
                          <SpriteImage
                            speciesId={mon.speciesId}
                            variant="icon"
                            shiny={mon.shiny}
                            shinyTier={mon.shinyTier}
                            customFormId={mon.customFormId}
                            activeTransform={mon.activeTransform}
                            className="w-8 h-8 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-pixel text-[11px] text-white truncate">{sp.name}</div>
                            <div className="text-[10px] text-slate-400">
                              Lv.{mon.level} {isActive ? '· ACTIVE' : ''}
                            </div>
                          </div>
                        </div>
                        <div className="mt-1.5 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                          <div className={`h-full ${hpBarColor(hpPct)}`} style={{ width: `${hpPct}%` }} />
                        </div>
                        <div className="flex justify-between text-[9px] font-pixel text-slate-300 mt-0.5">
                          <span>{mon.hp}/{mon.maxHp}</span>
                          {mon.status && <span className="text-fuchsia-300 font-pixel">{mon.status}</span>}
                        </div>
                      </button>
                      <button
                        onClick={() => setInspectMon({ mon, label: 'Party Member' })}
                        className="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center rounded bg-slate-800 text-slate-300 hover:text-amber-300"
                        aria-label={`Inspect ${sp.name}`}
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* RUN TAB */}
            {tab === 'run' && (
              <div className="space-y-2 p-1">
                <p className="text-xs text-slate-300">
                  {run.encounter.type === 'trainer'
                    ? 'You cannot flee from a Trainer battle!'
                    : 'Attempt to escape this wild encounter and advance to the next wave without earning gold or EXP.'}
                </p>
                <button
                  disabled={isAnimating || run.encounter.type === 'trainer'}
                  onClick={() => {
                    audio.unlock();
                    audio.playConfirm();
                    onAction({ type: 'RUN' });
                  }}
                  className="pixel-btn w-full bg-sky-600 hover:bg-sky-500 disabled:opacity-40 border-2 border-sky-300 rounded-lg font-pixel text-xs text-white"
                >
                  Confirm Run Away
                </button>
              </div>
            )}
          </div>

          {/* Desktop Keyboard Shortcut Hint Bar */}
          <div className="hidden lg:flex items-center justify-between px-3 py-1.5 bg-slate-950 border-t border-slate-800 text-[10px] text-slate-500 font-pixel">
            <span>WASD/Arrows: Select</span>
            <span>Enter/Z: Attack</span>
            <span>Esc/X: Back</span>
          </div>
        </div>
      </div>

      {/* Pause Overlay */}
      {pauseOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPauseOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-slate-900 pixel-panel rounded-lg p-4 space-y-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <h2 className="font-pixel text-sm text-white">PAUSED</h2>
              <button
                onClick={() => setPauseOpen(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Your run is auto-saved after every turn & wave.
            </p>
            <button
              onClick={() => {
                setPauseOpen(false);
                onOpenBackup();
              }}
              className="pixel-btn w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-pixel text-xs rounded border-2 border-emerald-300"
            >
              <FileJson className="w-4 h-4" /> Export / Import Save (.json)
            </button>
            <button
              onClick={() => {
                audio.playCancel();
                setPauseOpen(false);
                onReturnToTitle();
              }}
              className="pixel-btn w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-pixel text-xs rounded border-2 border-slate-600"
            >
              <Home className="w-4 h-4" /> Save & Return to Title
            </button>
          </div>
        </div>
      )}

      {/* Inspect Modals */}
      {inspectMon && (
        <PokemonInspectModal
          pokemon={inspectMon.mon}
          label={inspectMon.label}
          onClose={() => setInspectMon(null)}
        />
      )}
      {inspectMove && (
        <MoveInspectModal
          move={inspectMove.move}
          pp={inspectMove.pp}
          maxPp={inspectMove.maxPp}
          defenderTypes={enemy.speciesId}
          onClose={() => setInspectMove(null)}
        />
      )}
    </div>
  );
};
