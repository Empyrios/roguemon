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
import { ActiveMoveAnim, ActiveSecondaryFx, MoveAnimationLayer } from './MoveAnimationLayer';
import { CinematicBannerData, CinematicOverlay } from './CinematicOverlay';
import {
  handleSpotlightMove,
  RollingCounter,
  SaveStatusPill,
  SquashSwitch,
} from './ui/VisualPrimitives';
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
  onUpdateSettings?: (patch: Partial<MetaSave['settings']>) => void;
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
  onUpdateSettings,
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
  const [playerPose, setPlayerPose] = useState<'idle' | 'windup' | 'lunge' | 'cast'>('idle');
  const [enemyPose, setEnemyPose] = useState<'idle' | 'windup' | 'lunge' | 'cast'>('idle');
  const [playerHit, setPlayerHit] = useState(false);
  const [enemyHit, setEnemyHit] = useState(false);
  const [screenShake, setScreenShake] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingHitText[]>([]);
  const [ballAnim, setBallAnim] = useState<{ active: boolean; ballId: string; shakes: number; caught: boolean; throwing?: boolean } | null>(null);
  const [activeMoveAnim, setActiveMoveAnim] = useState<ActiveMoveAnim | null>(null);
  const [secondaryFx, setSecondaryFx] = useState<ActiveSecondaryFx | null>(null);
  const [cinematicBanner, setCinematicBanner] = useState<CinematicBannerData | null>(null);
  const [abilityRibbon, setAbilityRibbon] = useState<{ side: 'player' | 'enemy'; title: string; detail: string } | null>(null);
  const floatIdRef = useRef(1);
  const reducedMotion = Boolean(meta.settings.reducedMotion);
  const allowShake = !reducedMotion && meta.settings.screenShake !== false;
  const allowFlash = !reducedMotion && meta.settings.screenFlash !== false;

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

  // Set opening wave message + non-blocking cinematic intro for Boss / Rival / Echo Finale
  useEffect(() => {
    if (pendingEvents.length === 0 && !isAnimating) {
      if (run.encounter.type === 'trainer') {
        const isEcho =
          run.wave === 200 ||
          (run.encounter.trainerTitle ?? '').toLowerCase().includes('echo') ||
          (run.encounter.trainerName ?? '').toLowerCase().includes('echo');
        const isRival = (run.encounter.trainerTitle ?? '').toLowerCase().includes('rival');
        setLogText(`${run.encounter.trainerTitle} ${run.encounter.trainerName} challenges you!`);
        if (run.encounter.activeEnemyIndex === 0) {
          if (isEcho) {
            setCinematicBanner({
              id: ++floatIdRef.current,
              kind: 'echo_finale',
              eyebrow: 'WAVE 200 · ECHO FINALE',
              title: `${run.encounter.trainerTitle ?? 'Champion Echo'} ${run.encounter.trainerName ?? ''}`.trim(),
              subtitle: 'Confront the preserved Echo of your Hall of Fame champion team!',
              durationMs: 2200,
            });
          } else if (isRival) {
            setCinematicBanner({
              id: ++floatIdRef.current,
              kind: 'rival_intro',
              eyebrow: 'PERSISTENT RIVAL ENCOUNTER',
              title: `${run.encounter.trainerTitle} ${run.encounter.trainerName}`,
              subtitle: 'Your rival has adapted their team to counter your journey.',
              durationMs: 1850,
            });
          }
        }
      } else if (run.encounter.type === 'boss') {
        setLogText(`A Boss ${enemyDisplayName} appeared! Break its shields!`);
        if (run.encounter.activeEnemyIndex === 0) {
          setCinematicBanner({
            id: ++floatIdRef.current,
            kind: 'boss_intro',
            eyebrow: `BIOME BOSS · ${biome.name.toUpperCase()}`,
            title: `${enemyDisplayName} Lv.${enemy.level}`,
            subtitle: enemy.bossMaxShields ? `Protected by ${enemy.bossMaxShields} Boss Shield(s)` : undefined,
            durationMs: 1900,
          });
        }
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
            const mvDef = getMove(ev.moveId);
            const isPhysical = mvDef.category === 'physical';
            const setAttackerPose = ev.side === 'player' ? setPlayerPose : setEnemyPose;
            setLogText(`${ev.side === 'player' ? playerDisplayName : enemyDisplayName} used ${ev.moveName}!`);
            if (!meta.settings.skipAnimations) {
              setActiveMoveAnim({ key: ++floatIdRef.current, moveId: ev.moveId, side: ev.side });
            }
            if (reducedMotion || meta.settings.skipAnimations) {
              await new Promise((r) => setTimeout(r, animMs));
              if (cancelled) return;
              setActiveMoveAnim(null);
              break;
            }
            const windupMs = Math.max(55, Math.round(animMs * 0.2));
            const execMs = Math.max(85, Math.round(animMs * 0.36));
            const restMs = Math.max(45, animMs - windupMs - execMs);

            // Beat 1: Anticipation wind-up
            setAttackerPose('windup');
            await new Promise((r) => setTimeout(r, windupMs));
            if (cancelled) return;

            // Beat 2-3: Physical lunge OR Special/Status cast recoil
            setAttackerPose(isPhysical ? 'lunge' : 'cast');
            await new Promise((r) => setTimeout(r, execMs));
            if (cancelled) return;

            // Beat 4-5: Recovery back to idle while impact shockwave finishes
            setAttackerPose('idle');
            await new Promise((r) => setTimeout(r, restMs + 35));
            if (cancelled) return;
            setActiveMoveAnim(null);
            break;
          }

          case 'ITEM_TRIGGER':
            setLogText(ev.text);
            audio.playBlip();
            pushFloat(ev.side, ev.itemName.toUpperCase(), 'text-amber-300');
            setAbilityRibbon({ side: ev.side, title: ev.itemName, detail: ev.text });
            setTimeout(() => setAbilityRibbon(null), 1300);
            await wait(340);
            break;

          case 'TRANSFORM':
            audio.playEvolve();
            pushFloat(ev.side, ev.formName.toUpperCase(), 'text-fuchsia-300');
            setCinematicBanner({
              id: ++floatIdRef.current,
              kind: 'transform',
              eyebrow: 'TRANSFORMATION ACTIVATED',
              title: ev.formName,
              accentColor: ev.auraColor,
              durationMs: 1500,
            });
            await wait(520);
            break;

          case 'AWAKENED':
            audio.playLevelUp();
            pushFloat('player', `⚡ ${ev.passiveName.toUpperCase()}`, 'text-amber-300');
            setAbilityRibbon({ side: 'player', title: `⚡ ${ev.passiveName}`, detail: ev.description });
            setTimeout(() => setAbilityRibbon(null), 1600);
            await wait(500);
            break;

          case 'BOND_UNLOCKED':
            audio.playEvolve();
            pushFloat('player', '💠 BOND SURGE READY!', 'text-sky-300');
            setAbilityRibbon({ side: 'player', title: '💠 Bond Surge Ready', detail: `${ev.name} reached max Bond!` });
            setTimeout(() => setAbilityRibbon(null), 1600);
            await wait(500);
            break;

          case 'EXCEPTIONAL_REVEAL':
            audio.playSuperEffective();
            pushFloat('enemy', `${ev.label.toUpperCase()}!`, 'text-rose-300');
            setCinematicBanner({
              id: ++floatIdRef.current,
              kind: 'exceptional',
              eyebrow: 'EXCEPTIONAL INDIVIDUAL',
              title: ev.label,
              subtitle: 'Defeat or capture to claim rare traits & rewards!',
              durationMs: 1700,
            });
            await wait(480);
            break;

          case 'DAMAGE': {
            const heavyHit = ev.effectiveness >= 2 || ev.isCrit || ev.shieldBroken;
            if (heavyHit) {
              audio.playSuperEffective();
              haptics.superEffective();
              if (allowShake) {
                setScreenShake(true);
                setTimeout(() => setScreenShake(false), 300);
              }
            } else if (ev.effectiveness < 1) {
              audio.playNotVeryEffective();
              haptics.hit();
            } else {
              audio.playHit();
              haptics.hit();
            }

            if (ev.shieldBroken) {
              setSecondaryFx({ key: ++floatIdRef.current, kind: 'shield_break', side: ev.targetSide });
              setTimeout(() => setSecondaryFx(null), 580);
              setCinematicBanner({
                id: ++floatIdRef.current,
                kind: 'boss_phase',
                eyebrow: 'BOSS SHIELD SHATTERED',
                title:
                  ev.remainingShields && ev.remainingShields > 0
                    ? `${ev.remainingShields} Shield${ev.remainingShields === 1 ? '' : 's'} Remaining!`
                    : 'All Shields Broken — Boss Vulnerable!',
                durationMs: 1350,
              });
            }

            if (ev.targetSide === 'enemy') {
              setEnemyHit(true);
              setTimeout(() => setEnemyHit(false), heavyHit ? 340 : 250);
            } else {
              setPlayerHit(true);
              setTimeout(() => setPlayerHit(false), heavyHit ? 340 : 250);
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
            // Brief hitstop freeze on heavy hits for tactile punch
            if (heavyHit && !reducedMotion) {
              await new Promise((r) => setTimeout(r, 75));
              if (cancelled) return;
            }
            await wait(380);
            break;
          }

          case 'HEAL':
            audio.playHeal();
            setSecondaryFx({ key: ++floatIdRef.current, kind: 'heal', side: ev.targetSide });
            setTimeout(() => setSecondaryFx(null), 540);
            pushFloat(ev.targetSide, `+${ev.amount} HP`, 'text-emerald-300');
            await wait(320);
            break;

          case 'STAT_STAGE':
            if (ev.delta > 0) {
              audio.playStatUp();
              setSecondaryFx({ key: ++floatIdRef.current, kind: 'stat_up', side: ev.targetSide });
              setTimeout(() => setSecondaryFx(null), 500);
              pushFloat(ev.targetSide, `▲ ${ev.stat.toUpperCase()} +${ev.delta}`, 'text-sky-300');
            } else {
              audio.playStatDown();
              setSecondaryFx({ key: ++floatIdRef.current, kind: 'stat_down', side: ev.targetSide });
              setTimeout(() => setSecondaryFx(null), 500);
              pushFloat(ev.targetSide, `▼ ${ev.stat.toUpperCase()} ${ev.delta}`, 'text-orange-300');
            }
            await wait(320);
            break;

          case 'STATUS_APPLIED':
            audio.playStatus();
            setSecondaryFx({ key: ++floatIdRef.current, kind: 'status', side: ev.targetSide });
            setTimeout(() => setSecondaryFx(null), 480);
            pushFloat(ev.targetSide, ev.status.toUpperCase(), 'text-fuchsia-300');
            await wait(320);
            break;

          case 'BALL_THROW':
            audio.playBallThrow();
            setBallAnim({ active: true, ballId: ev.ballId, shakes: 0, caught: false, throwing: true });
            await wait(480);
            break;

          case 'BALL_SHAKE':
            audio.playBallShake();
            haptics.ballShake();
            setBallAnim((prev) => ({
              active: true,
              ballId: prev?.ballId ?? 'poke_ball',
              shakes: ev.shakeNumber,
              caught: false,
              throwing: false,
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

  const hpBarGradient = (pct: number) =>
    pct > 50
      ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-lime-300'
      : pct > 22
        ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300'
        : 'bg-gradient-to-r from-rose-600 via-rose-500 to-red-400';

  const hpBarColor = (pct: number) =>
    pct > 50 ? 'bg-emerald-400' : pct > 22 ? 'bg-amber-400' : 'bg-rose-500';
  const playerLowHp = player.hp > 0 && playerHpPct <= 22;
  const enemyPrimaryHex = TYPE_COLORS[enemyTypes[0]]?.hex ?? '#f43f5e';
  const playerPrimaryHex = TYPE_COLORS[playerTypes[0]]?.hex ?? '#34d399';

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
      {/* Sleek Frosted Top Wave Header */}
      <div className="flex items-center justify-between gap-2 px-2.5 sm:px-3.5 py-1.5 bg-slate-950/92 backdrop-blur-md border-b border-amber-400/20 shadow-[0_4px_20px_rgba(2,6,23,0.75)] shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-pixel text-[11px] sm:text-xs bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 px-2.5 py-1 rounded-md shadow-[0_2px_10px_rgba(251,191,36,0.35)] shrink-0">
            W{run.wave}
          </span>
          <div className="min-w-0">
            <div className="font-pixel text-[11px] sm:text-xs text-white truncate flex items-center gap-1.5">
              <span className="truncate">{biome.name}</span>
              <span className="text-[10px] text-amber-300/90 shrink-0">{run.biomeWave}/10</span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-2">
              <span>Cap Lv.{run.levelCap}</span>
              <span className="text-amber-300 font-mono">
                <RollingCounter value={run.gold} suffix="G" reducedMotion={reducedMotion} />
              </span>
              {run.lureWavesRemaining > 0 && (
                <span className="text-cyan-300">🧲{run.lureWavesRemaining}w</span>
              )}
              <span className="hidden sm:inline-flex">
                <SaveStatusPill savedAt={run.updatedAt} compact />
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {run.encounter.type === 'wild' && (
            <button
              type="button"
              onMouseMove={handleSpotlightMove}
              onClick={() => {
                audio.playBlip();
                setAutoBattle((v) => !v);
              }}
              className={`spotlight-surface min-h-[38px] px-2.5 rounded-lg border font-pixel text-[10px] transition ${
                autoBattle
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.35)]'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-300'
              }`}
              title="Toggle Auto-Battle for trivial wild encounters (pauses on low HP / Boss)"
            >
              AUTO
            </button>
          )}
          <button
            onMouseMove={handleSpotlightMove}
            onClick={() => {
              audio.unlock();
              audio.playBlip();
              onToggleSpeed();
            }}
            className={`spotlight-surface min-h-[38px] px-2.5 rounded-lg border font-pixel text-[10px] flex items-center gap-1 transition ${
              meta.settings.battleSpeed === 4
                ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200 shadow-[0_0_12px_rgba(232,121,249,0.3)]'
                : meta.settings.battleSpeed >= 2
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title="Cycle Battle Speed (1x / 2x / 3x / 4x)"
          >
            <FastForward className="w-3.5 h-3.5" />
            {meta.settings.battleSpeed}x
          </button>
          <button
            onMouseMove={handleSpotlightMove}
            onClick={() => {
              audio.unlock();
              onToggleMute();
            }}
            className="spotlight-surface min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg border bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-amber-300 transition"
            title="Mute / Unmute"
            aria-label={meta.settings.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {meta.settings.muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onMouseMove={handleSpotlightMove}
            onClick={() => {
              audio.playBlip();
              setPauseOpen(true);
            }}
            className="spotlight-surface min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg border bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-200 transition"
            title="Pause & Accessibility Menu"
            aria-label="Open Pause and Accessibility Menu"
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
          {/* Authentic GBA/DS Layered Living Biome Background */}
          <BattleBackdrop biomeId={run.biomeId} reducedMotion={reducedMotion} />

          {/* Non-blocking Skippable Cinematic Encounter Banner */}
          <CinematicOverlay
            banner={cinematicBanner}
            reducedMotion={reducedMotion}
            onDismiss={() => setCinematicBanner(null)}
          />

          {/* Diegetic Ability / Held-Item Activation Ribbon */}
          <AnimatePresence>
            {abilityRibbon && (
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: abilityRibbon.side === 'player' ? -24 : 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.05 : 0.2 }}
                className={`absolute z-30 bottom-20 ${
                  abilityRibbon.side === 'player' ? 'left-3' : 'right-3'
                } max-w-[240px] rounded-lg border border-amber-400/80 bg-slate-950/92 px-2.5 py-1.5 shadow-xl pointer-events-none`}
              >
                <div className="font-pixel text-[9px] text-amber-300 uppercase truncate">
                  {abilityRibbon.title}
                </div>
                <div className="text-[10px] text-slate-200 leading-tight line-clamp-2">
                  {abilityRibbon.detail}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Explicit 100%-Coverage Move Animation & Secondary FX Layer */}
          <MoveAnimationLayer
            active={activeMoveAnim}
            secondaryFx={secondaryFx}
            reducedMotion={reducedMotion}
            screenFlash={allowFlash}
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

          {/* ENEMY HUD PLATE (Top-Left, z-20 above sprites, luxury obsidian-glass card with portrait chip) */}
          <motion.div
            initial={reducedMotion ? false : { x: -18, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="relative z-20 shrink-0 max-w-[295px] sm:max-w-[345px] w-[82%] sm:w-[75%]"
          >
            {run.playerMode === 'coop' && run.asymmetricRole && (
              <div className="mb-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-950/90 border border-indigo-400/70 text-[9px] font-pixel text-indigo-200 shadow">
                <span>ROLE: {ASYMMETRIC_COOP_ROLES[run.asymmetricRole].name.toUpperCase()}</span>
                <span className="text-slate-300 font-sans hidden sm:inline">
                  ({ASYMMETRIC_COOP_ROLES[run.asymmetricRole].description})
                </span>
              </div>
            )}
            <div
              className="hud-card-enemy surface-grain px-3 py-2 flex items-center gap-2.5"
              style={{
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.14), 0 10px 26px -6px rgba(2,6,23,0.85), 0 0 24px -8px ${enemyPrimaryHex}66`,
              }}
            >
              {/* Animated Portrait Chip (I74) */}
              <button
                type="button"
                onClick={() => setInspectMon({ mon: enemy, label: enemy.isBoss ? 'Enemy Biome Boss' : 'Enemy Foe' })}
                aria-label={`Inspect ${enemyDisplayName}`}
                className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-rose-400/50 bg-slate-950/80 flex items-center justify-center shrink-0 overflow-hidden transition-transform hover:scale-105 ${
                  enemyHit && !reducedMotion ? 'ring-2 ring-amber-300 scale-95' : ''
                }`}
                style={{
                  background: `radial-gradient(circle at 50% 45%, ${enemyPrimaryHex}44 0%, #090d1a 78%)`,
                }}
              >
                <SpriteImage
                  speciesId={enemy.speciesId}
                  variant="icon"
                  shiny={enemy.shiny}
                  shinyTier={enemy.shinyTier}
                  customFormId={enemy.customFormId}
                  className="w-9 h-9 sm:w-10 sm:h-10"
                />
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="font-pixel text-xs sm:text-sm text-white truncate drop-shadow-sm">
                      {enemyDisplayName}
                    </span>
                    {enemyShinyStyle && (
                      <span className={`font-pixel text-[10px] shrink-0 ${enemyShinyStyle.colorClass}`} title={enemyShinyStyle.label}>
                        {enemyShinyStyle.stars}
                      </span>
                    )}
                    {enemy.isBoss && (
                      <span className="px-1.5 py-0.5 bg-gradient-to-r from-rose-600 to-orange-500 text-white font-pixel text-[8px] rounded shrink-0 shadow">
                        BOSS
                      </span>
                    )}
                    {enemy.exceptionalTrait && (
                      <span
                        className="px-1 py-0.5 bg-amber-400 text-slate-950 font-pixel text-[8px] rounded shrink-0"
                        title={EXCEPTIONAL_TRAITS[enemy.exceptionalTrait].description}
                      >
                        {EXCEPTIONAL_TRAITS[enemy.exceptionalTrait].icon} {EXCEPTIONAL_TRAITS[enemy.exceptionalTrait].label}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-pixel text-[10px] sm:text-[11px] text-amber-300 bg-slate-950/75 px-1.5 py-0.5 rounded border border-amber-400/30">
                      Lv.{enemy.level}
                    </span>
                  </div>
                </div>

                {/* Types + Form + Transform + Status */}
                <div className="flex items-center gap-1 mt-1 flex-wrap">
                  {enemyTransformBadge && (
                    <span className={`px-1 py-0.5 font-pixel text-[8px] rounded border ${enemyTransformBadge.colorClass}`}>
                      {enemyTransformBadge.label}
                    </span>
                  )}
                  {enemyForm && (
                    <span className={`px-1 py-0.5 font-pixel text-[8px] rounded border ${enemyForm.badgeClass}`}>
                      {enemyForm.badgeText}
                    </span>
                  )}
                  {enemyTypes.map((t) => (
                    <TypeBadge key={t} type={t} />
                  ))}
                  {enemy.status && (
                    <span className="px-1.5 py-0.5 bg-fuchsia-600 text-white font-pixel text-[8px] rounded">
                      {enemy.status}
                    </span>
                  )}
                </div>

                {/* Enemy Glossy HP Bar with Delayed Damage Trail & Boss Shield Dividers */}
                <div className="hp-track relative mt-1.5 h-3 rounded-full border border-slate-700/90 overflow-hidden">
                  {!reducedMotion && (
                    <motion.div
                      className="absolute inset-y-0 left-0 bg-amber-200/80 rounded-full"
                      animate={{ width: `${enemyHpPct}%` }}
                      transition={{ duration: 0.72, ease: 'easeOut' }}
                    />
                  )}
                  <motion.div
                    className={`hp-fill-sheen relative h-full rounded-full ${hpBarGradient(enemyHpPct)}`}
                    animate={{ width: `${enemyHpPct}%` }}
                    transition={{ duration: reducedMotion ? 0.05 : 0.28 }}
                  />
                  {enemy.isBoss &&
                    enemy.bossMaxShields &&
                    Array.from({ length: enemy.bossMaxShields }).map((_, idx) => {
                      const leftPct = ((idx + 1) / (enemy.bossMaxShields! + 1)) * 100;
                      return (
                        <div
                          key={idx}
                          className="absolute top-0 bottom-0 w-[2px] bg-slate-950/95"
                          style={{ left: `${leftPct}%` }}
                        />
                      );
                    })}
                </div>

                {/* Enemy HP Readout + Visible Held Items */}
                <div className="flex items-center justify-between gap-2 text-[10px] font-pixel text-slate-200 mt-1">
                  <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
                    <span className="text-slate-300 shrink-0 text-[9px]">HP</span>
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
                  <span className="shrink-0 tabular-nums text-white">
                    <RollingCounter value={enemy.hp} reducedMotion={reducedMotion} />
                    <span className="text-slate-300">/{enemy.maxHp}</span>
                  </span>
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
          </motion.div>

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
                  x:
                    playerPose === 'lunge'
                      ? 48
                      : playerPose === 'windup'
                        ? -12
                        : playerPose === 'cast'
                          ? -6
                          : playerHit
                            ? -18
                            : 0,
                  y:
                    playerPose === 'lunge'
                      ? -22
                      : playerPose === 'windup'
                        ? 4
                        : playerPose === 'cast'
                          ? -8
                          : 0,
                  scaleX: playerIsMax
                    ? 1.24
                    : playerHit
                      ? 0.85
                      : playerPose === 'windup'
                        ? 1.09
                        : playerPose === 'lunge'
                          ? 1.12
                          : 1,
                  scaleY: playerIsMax
                    ? 1.24
                    : playerHit
                      ? 1.15
                      : playerPose === 'windup'
                        ? 0.9
                        : playerPose === 'lunge'
                          ? 0.92
                          : 1,
                  opacity: player.hp <= 0 ? 0.15 : 1,
                  filter: playerHit ? 'brightness(2.5) saturate(0.25)' : 'brightness(1) saturate(1)',
                }}
                transition={{ type: 'spring', stiffness: 460, damping: 24 }}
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
                      initial={{ y: 4, opacity: 1, scale: 0.55 }}
                      animate={{ y: -48, opacity: [1, 1, 0], scale: [1.35, 1.05, 0.95] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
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
                  key={`ball-${ballAnim.shakes}-${ballAnim.caught ? 'c' : 's'}`}
                  initial={
                    ballAnim.throwing && !reducedMotion
                      ? { x: -135, y: 110, scale: 0.55, rotate: -220, opacity: 0.9 }
                      : false
                  }
                  animate={
                    ballAnim.caught
                      ? { x: 0, y: 0, scale: [1, 1.3, 1], rotate: 0, opacity: 1 }
                      : ballAnim.throwing
                        ? { x: 0, y: [110, -28, 0], scale: [0.55, 1.15, 1], rotate: 0, opacity: 1 }
                        : { x: 0, y: 0, rotate: [0, -26, 26, -16, 16, 0], scale: 1, opacity: 1 }
                  }
                  transition={{ duration: ballAnim.throwing ? 0.44 : 0.42, ease: 'easeOut' }}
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
                      x:
                        enemyPose === 'lunge'
                          ? -48
                          : enemyPose === 'windup'
                            ? 12
                            : enemyPose === 'cast'
                              ? 6
                              : enemyHit
                                ? 18
                                : 0,
                      y:
                        enemyPose === 'lunge'
                          ? 22
                          : enemyPose === 'windup'
                            ? -4
                            : enemyPose === 'cast'
                              ? 6
                              : 0,
                      scaleX: enemyIsMax
                        ? 1.24
                        : enemyHit
                          ? 0.85
                          : enemyPose === 'windup'
                            ? 1.09
                            : enemyPose === 'lunge'
                              ? 1.12
                              : 1,
                      scaleY: enemyIsMax
                        ? 1.24
                        : enemyHit
                          ? 1.15
                          : enemyPose === 'windup'
                            ? 0.9
                            : enemyPose === 'lunge'
                              ? 0.92
                              : 1,
                      opacity: enemy.hp <= 0 ? 0.15 : 1,
                      filter: enemyHit ? 'brightness(2.5) saturate(0.25)' : 'brightness(1) saturate(1)',
                    }}
                    transition={{ type: 'spring', stiffness: 460, damping: 24 }}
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
                      initial={{ y: 4, opacity: 1, scale: 0.55 }}
                      animate={{ y: -48, opacity: [1, 1, 0], scale: [1.35, 1.05, 0.95] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                      className={`absolute -top-4 left-1/2 -translate-x-1/2 font-pixel text-xs sm:text-sm whitespace-nowrap drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] z-30 ${f.color}`}
                    >
                      {f.text}
                    </motion.div>
                  ))}
              </AnimatePresence>
            </div>
          </div>

          {/* PLAYER HUD PLATE (Bottom-Right, z-20 above sprites, luxury obsidian-glass card + portrait chip) */}
          <motion.div
            initial={reducedMotion ? false : { x: 18, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="relative z-20 shrink-0 self-end max-w-[305px] sm:max-w-[355px] w-[84%] sm:w-[78%]"
          >
            <div
              className={`hud-card-player surface-grain px-3 py-2 flex items-center gap-2.5 ${
                playerLowHp ? 'hud-low-hp' : ''
              }`}
              style={
                !playerLowHp
                  ? {
                      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.16), 0 10px 26px -6px rgba(2,6,23,0.85), 0 0 24px -8px ${playerPrimaryHex}66`,
                    }
                  : undefined
              }
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="font-pixel text-xs sm:text-sm text-white truncate drop-shadow-sm">
                      {playerDisplayName}
                    </span>
                    {playerShinyStyle && (
                      <span className={`font-pixel text-[10px] shrink-0 ${playerShinyStyle.colorClass}`} title={playerShinyStyle.label}>
                        {playerShinyStyle.stars}
                      </span>
                    )}
                  </div>
                  <span className="font-pixel text-[10px] sm:text-[11px] text-emerald-300 bg-slate-950/75 px-1.5 py-0.5 rounded border border-emerald-400/30 shrink-0">
                    Lv.{player.level}
                  </span>
                </div>

                {/* Player Badges & Active Types */}
                {(playerTransformBadge || playerForm || player.status) && (
                  <div className="flex items-center gap-1 mt-1 flex-wrap">
                    {playerTransformBadge && (
                      <span className={`px-1 py-0.5 font-pixel text-[8px] rounded border shrink-0 ${playerTransformBadge.colorClass}`}>
                        {playerTransformBadge.label}
                      </span>
                    )}
                    {playerForm && (
                      <span className={`px-1 py-0.5 font-pixel text-[8px] rounded border shrink-0 ${playerForm.badgeClass}`}>
                        {playerForm.badgeText}
                      </span>
                    )}
                    {player.activeTransform &&
                      playerTypes.map((t) => <TypeBadge key={t} type={t} />)}
                    {player.status && (
                      <span className="px-1.5 py-0.5 bg-fuchsia-600 text-white font-pixel text-[8px] rounded shrink-0">
                        {player.status}
                      </span>
                    )}
                  </div>
                )}

                {/* Player Glossy HP Bar with Delayed Damage Trail */}
                <div className="hp-track relative mt-1.5 h-3 rounded-full border border-slate-700/90 overflow-hidden">
                  {!reducedMotion && (
                    <motion.div
                      className="absolute inset-y-0 left-0 bg-amber-200/80 rounded-full"
                      animate={{ width: `${playerHpPct}%` }}
                      transition={{ duration: 0.72, ease: 'easeOut' }}
                    />
                  )}
                  <motion.div
                    className={`hp-fill-sheen relative h-full rounded-full ${hpBarGradient(playerHpPct)}`}
                    animate={{ width: `${playerHpPct}%` }}
                    transition={{ duration: reducedMotion ? 0.05 : 0.28 }}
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
                  <span className="tabular-nums text-white">
                    <RollingCounter value={player.hp} reducedMotion={reducedMotion} />
                    <span className="text-slate-400">/{player.maxHp} HP</span>
                  </span>
                </div>

                {/* Luminous XP Bar */}
                <div className="mt-1.5 h-1.5 bg-slate-950/90 rounded-full overflow-hidden border border-slate-800">
                  <motion.div
                    className="h-full bg-gradient-to-r from-sky-500 via-cyan-300 to-indigo-300 rounded-full"
                    animate={{ width: `${expPct}%` }}
                    transition={{ duration: reducedMotion ? 0.05 : 0.45 }}
                  />
                </div>
              </div>

              {/* Animated Player Portrait Chip (I74) */}
              <button
                type="button"
                onClick={() => setInspectMon({ mon: player, label: 'Your Active Pokémon' })}
                aria-label={`Inspect ${playerDisplayName}`}
                className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-emerald-400/50 bg-slate-950/80 flex items-center justify-center shrink-0 overflow-hidden transition-transform hover:scale-105 ${
                  playerHit && !reducedMotion ? 'ring-2 ring-rose-400 scale-95' : ''
                }`}
                style={{
                  background: `radial-gradient(circle at 50% 45%, ${playerPrimaryHex}44 0%, #090d1a 78%)`,
                }}
              >
                <SpriteImage
                  speciesId={player.speciesId}
                  variant="icon"
                  shiny={player.shiny}
                  shinyTier={player.shinyTier}
                  customFormId={player.customFormId}
                  className="w-9 h-9 sm:w-10 sm:h-10"
                />
              </button>
            </div>
          </motion.div>
        </motion.div>

        {/* === BATTLE CONTROL DECK (Bottom Half on Portrait, Right Panel on Desktop) === */}
        <div className="lg:w-[420px] xl:w-[460px] bg-gradient-to-b from-[#0f1426] via-[#0b0f1e] to-[#080b16] border-t-2 lg:border-t-0 lg:border-l-2 border-[#e8b95b]/35 flex flex-col shrink-0 shadow-[0_-10px_34px_rgba(2,6,23,0.85)]">
          {/* Sleek RPG Dialogue Box with Masked Reveal */}
          <div className="px-3.5 py-2.5 bg-[#080b16]/95 border-b border-[#e8b95b]/20 min-h-[52px] flex items-center justify-between gap-2 relative overflow-hidden">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-amber-400 font-pixel text-xs shrink-0" aria-hidden="true">▸</span>
              <motion.p
                key={logText}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="font-pixel text-[11px] sm:text-xs text-slate-100 leading-snug"
              >
                {logText}
              </motion.p>
            </div>
            {isAnimating && (
              <span className="text-[10px] font-pixel text-amber-400 animate-pulse shrink-0">•••</span>
            )}
          </div>

          {/* Sliding Spring Action Tabs (Fight / Ball / Party / Run) */}
          <div className="grid grid-cols-4 gap-1 p-1.5 bg-slate-950/75 border-b border-slate-800/90 shrink-0" role="tablist">
            {[
              { id: 'fight' as const, label: 'Fight', icon: Swords, color: 'text-rose-400' },
              { id: 'ball' as const, label: 'Ball', icon: CircleDot, color: 'text-amber-400' },
              { id: 'party' as const, label: 'Party', icon: Users, color: 'text-emerald-400' },
              { id: 'run' as const, label: 'Run', icon: Footprints, color: 'text-sky-400' },
            ].map((t) => {
              const Icon = t.icon;
              const disabled = requiresForcedSwitch && t.id !== 'party';
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  disabled={disabled || isAnimating}
                  onClick={() => {
                    audio.unlock();
                    audio.playBlip();
                    setTab(t.id);
                  }}
                  className={`relative min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg font-pixel text-[11px] transition-colors z-10 disabled:opacity-35 ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="battle-deck-tabs"
                      transition={
                        reducedMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 460, damping: 32 }
                      }
                      className="absolute inset-0 rounded-lg bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-amber-400/90 shadow-[0_0_14px_rgba(251,191,36,0.22)] -z-10"
                    />
                  )}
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
                    <motion.div
                      key={slot.moveId}
                      whileHover={reducedMotion || isAnimating ? undefined : { y: -2 }}
                      whileTap={reducedMotion || isAnimating ? undefined : { scale: 0.98 }}
                      transition={{ type: 'spring', stiffness: 480, damping: 28 }}
                      className={`relative rounded-xl border-2 overflow-hidden transition ${
                        isSelected
                          ? 'ring-2 ring-amber-300/90 border-white shadow-[0_6px_18px_rgba(251,191,36,0.22)]'
                          : `${tc.border} shadow-md`
                      }`}
                      style={{
                        background: `linear-gradient(145deg, ${tc.hex}24 0%, rgba(11, 17, 32, 0.96) 62%)`,
                      }}
                    >
                      {/* Left elemental glow rail */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-1.5"
                        style={{ backgroundColor: tc.hex }}
                      />
                      <button
                        disabled={isAnimating || slot.pp <= 0 || requiresForcedSwitch}
                        onMouseMove={handleSpotlightMove}
                        onMouseEnter={() => setSelectedMoveIdx(idx)}
                        onClick={() => {
                          audio.unlock();
                          audio.playConfirm();
                          onAction({ type: 'MOVE', moveIndex: idx });
                        }}
                        className="spotlight-surface btn-sheen w-full h-full p-2.5 pl-3.5 pr-9 text-left flex flex-col justify-between gap-1.5 disabled:opacity-40"
                      >
                        <div className="font-pixel text-xs text-white leading-tight truncate drop-shadow-sm">
                          {def.name}
                        </div>
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <div className="flex items-center gap-1">
                            <TypeBadge type={def.type} />
                            <span
                              className="px-1 py-0.5 rounded bg-slate-950/80 border border-slate-700/80 font-pixel text-[8px] text-slate-300"
                              title={`Category: ${def.category}`}
                            >
                              {def.category === 'physical' ? '⚔ PHY' : def.category === 'special' ? '✦ SPC' : '◈ STA'}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-300 tabular-nums">
                            {slot.pp}/{slot.maxPp}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1 min-w-0 flex-wrap">
                            {effBadge ? (
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border font-pixel text-[8px] leading-none ${effBadge.colorClass}`}
                              >
                                <span aria-hidden="true">
                                  {eff !== null && eff >= 2 ? '▲' : eff === 0 ? '✕' : eff !== null && eff < 1 ? '▼' : '•'}
                                </span>
                                <span>{effBadge.shortLabel}</span>
                              </span>
                            ) : (
                              <span className="text-[9px] text-slate-400 uppercase font-pixel">
                                {def.category === 'status' ? 'STATUS' : `PWR ${def.power}`}
                              </span>
                            )}
                            {dmgPreview && dmgPreview.max > 0 && (
                              <span
                                className="text-[9px] font-mono text-amber-300 bg-slate-950/75 px-1 py-0.5 rounded border border-amber-400/25 shrink-0"
                                title={`Estimated damage (${BIOME_MODIFIERS[run.biomeId]?.name ?? ''})`}
                              >
                                ~{dmgPreview.min}-{dmgPreview.max}
                              </span>
                            )}
                          </div>
                          <div className="w-10 h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800 shrink-0" aria-hidden="true">
                            <div
                              className={`h-full ${slot.pp / Math.max(1, slot.maxPp) > 0.35 ? 'bg-sky-400' : 'bg-rose-400'}`}
                              style={{ width: `${Math.round((slot.pp / Math.max(1, slot.maxPp)) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </button>

                      {/* Touch-friendly (i) Inspect Button — cleanly separated from text */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          audio.playBlip();
                          setInspectMove({ move: def, pp: slot.pp, maxPp: slot.maxPp });
                        }}
                        aria-label={`Inspect ${def.name}`}
                        className="absolute top-1.5 right-1.5 w-7 h-7 flex items-center justify-center rounded-lg bg-slate-900/90 hover:bg-slate-700 border border-slate-700/80 text-slate-300 hover:text-amber-300 transition"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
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
                        <motion.button
                          key={bId}
                          whileHover={reducedMotion || isAnimating ? undefined : { y: -2 }}
                          whileTap={reducedMotion || isAnimating ? undefined : { scale: 0.98 }}
                          disabled={isAnimating || run.encounter.type === 'trainer'}
                          onMouseMove={handleSpotlightMove}
                          onClick={() => {
                            audio.unlock();
                            audio.playConfirm();
                            onAction({ type: 'BALL', ballId: bId });
                          }}
                          title={b.description}
                          className="spotlight-surface btn-sheen bg-gradient-to-br from-[#141a30] to-[#0b0f1e] hover:border-[#e8b95b]/80 disabled:opacity-40 border border-[#e8b95b]/25 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-md transition"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {b.spriteUrl ? (
                              <img src={b.spriteUrl} alt={b.name} className="w-8 h-8 pixelated shrink-0 drop-shadow" />
                            ) : (
                              <span className="text-2xl">{b.icon}</span>
                            )}
                            <div className="text-left min-w-0">
                              <div className="font-pixel text-[11px] text-[#faf4e8] truncate">{b.name}</div>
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
                          <span className="font-pixel text-xs text-[#f7d88b] bg-slate-950/70 px-1.5 py-0.5 rounded border border-[#e8b95b]/30 shrink-0">
                            x{count}
                          </span>
                        </motion.button>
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
                    <motion.div
                      key={mon.uid}
                      whileHover={reducedMotion || isAnimating || isActive || mon.hp <= 0 ? undefined : { y: -2 }}
                      className={`relative rounded-xl border p-2.5 transition shadow-md ${
                        isActive
                          ? 'bg-gradient-to-br from-emerald-950/75 to-[#0b1322] border-emerald-400/80 shadow-[0_0_16px_rgba(52,211,153,0.2)]'
                          : mon.hp <= 0
                            ? 'bg-slate-950/60 border-rose-900/70 opacity-55'
                            : 'bg-gradient-to-br from-[#141a30] to-[#0b0f1e] border-[#e8b95b]/25 hover:border-[#e8b95b]/75'
                      }`}
                    >
                      <button
                        disabled={isAnimating || isActive || mon.hp <= 0}
                        onMouseMove={handleSpotlightMove}
                        onClick={() => {
                          audio.unlock();
                          audio.playConfirm();
                          onAction({ type: 'SWITCH', partyIndex: idx });
                          setTab('fight');
                        }}
                        className="spotlight-surface w-full text-left pr-6"
                      >
                        <div className="flex items-center gap-2">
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
                            <div className="font-pixel text-[11px] text-[#faf4e8] truncate">{sp.name}</div>
                            <div className="text-[10px] text-slate-400">
                              Lv.{mon.level} {isActive ? '· ACTIVE' : ''}
                            </div>
                          </div>
                        </div>
                        <div className="hp-track mt-1.5 h-2 rounded-full overflow-hidden border border-slate-800">
                          <div className={`hp-fill-sheen h-full rounded-full ${hpBarGradient(hpPct)}`} style={{ width: `${hpPct}%` }} />
                        </div>
                        <div className="flex justify-between text-[9px] font-pixel text-slate-300 mt-1">
                          <span className="tabular-nums">{mon.hp}/{mon.maxHp}</span>
                          {mon.status && <span className="text-fuchsia-300 font-pixel">{mon.status}</span>}
                        </div>
                      </button>
                      <button
                        onClick={() => setInspectMon({ mon, label: 'Party Member' })}
                        className="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center rounded-lg bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-[#f7d88b]"
                        aria-label={`Inspect ${sp.name}`}
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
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

      {/* Pause & Accessibility Settings Overlay */}
      {pauseOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pause and Accessibility Settings"
          onClick={() => setPauseOpen(false)}
        >
          <div
            className="w-full max-w-sm rpg-window rounded-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <div className="flex items-center gap-2">
                <h2 className="font-pixel text-sm text-white">PAUSED</h2>
                <SaveStatusPill savedAt={run.updatedAt} compact />
              </div>
              <button
                onClick={() => setPauseOpen(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                aria-label="Resume battle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Your run is auto-saved locally after every turn &amp; wave.
            </p>

            {/* Atlas Accessibility & Motion Controls with Squash Switches */}
            {onUpdateSettings && (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                <div className="font-pixel text-[10px] text-amber-300 uppercase px-1">
                  Display, Motion &amp; Accessibility
                </div>
                <SquashSwitch
                  checked={Boolean(meta.settings.reducedMotion)}
                  onToggle={() => onUpdateSettings({ reducedMotion: !meta.settings.reducedMotion })}
                  label="Reduced Motion"
                  description="Minimise animations & ambient motion"
                  accent="emerald"
                  reducedMotion={reducedMotion}
                />
                <SquashSwitch
                  checked={meta.settings.screenShake !== false}
                  onToggle={() => onUpdateSettings({ screenShake: meta.settings.screenShake === false })}
                  label="Screen Shake"
                  description="Impact shake on crits & heavy hits"
                  accent="indigo"
                  reducedMotion={reducedMotion}
                />
                <SquashSwitch
                  checked={meta.settings.screenFlash !== false}
                  onToggle={() => onUpdateSettings({ screenFlash: meta.settings.screenFlash === false })}
                  label="Screen Flash"
                  description="Elemental flash on major attacks"
                  accent="indigo"
                  reducedMotion={reducedMotion}
                />
                <SquashSwitch
                  checked={meta.settings.textScale === 'large'}
                  onToggle={() =>
                    onUpdateSettings({
                      textScale: meta.settings.textScale === 'large' ? 'normal' : 'large',
                    })
                  }
                  label="Large Text"
                  description="Increase interface text scaling"
                  accent="amber"
                  reducedMotion={reducedMotion}
                />
              </div>
            )}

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
              <Home className="w-4 h-4" /> Save &amp; Return to Title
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
