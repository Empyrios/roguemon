import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getEffectiveMoveAnimMs, getMoveAnimation, MoveAnimationDef } from '../data/moveAnimations';

export interface ActiveMoveAnim {
  key: number;
  moveId: string;
  side: 'player' | 'enemy'; // attacker side
}

export interface ActiveSecondaryFx {
  key: number;
  kind: 'stat_up' | 'stat_down' | 'heal' | 'shield_break' | 'status' | 'recoil';
  side: 'player' | 'enemy';
  color?: string;
  label?: string;
}

interface MoveAnimationLayerProps {
  active: ActiveMoveAnim | null;
  secondaryFx?: ActiveSecondaryFx | null;
  reducedMotion?: boolean;
  screenFlash?: boolean;
  speedMultiplier?: number; // 1, 2, 3, or 4
}

export const MoveAnimationLayer: React.FC<MoveAnimationLayerProps> = ({
  active,
  secondaryFx = null,
  reducedMotion = false,
  screenFlash = true,
  speedMultiplier = 1,
}) => {
  if (!active && !secondaryFx) return null;

  const renderSecondaryFx = () => {
    if (!secondaryFx) return null;
    const fxX = secondaryFx.side === 'player' ? 24 : 76;
    const fxY = secondaryFx.side === 'player' ? 68 : 34;

    if (reducedMotion) {
      return (
        <div
          key={`sec-rm-${secondaryFx.key}`}
          className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-2 opacity-80"
          style={{
            left: `${fxX}%`,
            top: `${fxY}%`,
            borderColor: secondaryFx.color ?? '#38bdf8',
            backgroundColor: `${secondaryFx.color ?? '#38bdf8'}22`,
          }}
        />
      );
    }

    if (secondaryFx.kind === 'stat_up' || secondaryFx.kind === 'stat_down') {
      const up = secondaryFx.kind === 'stat_up';
      const col = secondaryFx.color ?? (up ? '#38bdf8' : '#fb923c');
      return (
        <div key={`sec-stat-${secondaryFx.key}`} className="absolute inset-0 pointer-events-none">
          {[0, 1, 2, 3].map((i) => (
            <motion.span
              key={i}
              initial={{
                left: `${fxX + (i - 1.5) * 4.5}%`,
                top: `${fxY + (up ? 10 : -10)}%`,
                opacity: 0,
              }}
              animate={{
                top: `${fxY + (up ? -14 : 14)}%`,
                opacity: [0, 1, 0],
              }}
              transition={{ duration: 0.48, delay: i * 0.05 }}
              className="absolute font-pixel text-xs font-bold drop-shadow"
              style={{ color: col }}
            >
              {up ? '▲' : '▼'}
            </motion.span>
          ))}
        </div>
      );
    }

    if (secondaryFx.kind === 'heal') {
      return (
        <div key={`sec-heal-${secondaryFx.key}`} className="absolute inset-0 pointer-events-none">
          <motion.div
            initial={{ left: `${fxX}%`, top: `${fxY}%`, scale: 0.5, opacity: 0 }}
            animate={{ scale: [0.6, 1.35], opacity: [0, 0.75, 0] }}
            transition={{ duration: 0.5 }}
            className="absolute w-24 h-24 -ml-12 -mt-12 rounded-full border-2 border-emerald-300 bg-emerald-400/15"
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.span
              key={i}
              initial={{ left: `${fxX + (i - 2) * 4}%`, top: `${fxY + 8}%`, opacity: 0 }}
              animate={{ top: `${fxY - 16}%`, opacity: [0, 1, 0] }}
              transition={{ duration: 0.52, delay: i * 0.04 }}
              className="absolute font-pixel text-xs text-emerald-300 drop-shadow"
            >
              ✚
            </motion.span>
          ))}
        </div>
      );
    }

    if (secondaryFx.kind === 'shield_break') {
      return (
        <div key={`sec-shd-${secondaryFx.key}`} className="absolute inset-0 pointer-events-none">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ang = (i / 8) * Math.PI * 2;
            return (
              <motion.div
                key={i}
                initial={{ left: `${fxX}%`, top: `${fxY}%`, x: 0, y: 0, opacity: 1, rotate: 0 }}
                animate={{
                  x: Math.cos(ang) * 52,
                  y: Math.sin(ang) * 44,
                  opacity: [1, 1, 0],
                  rotate: i % 2 === 0 ? 140 : -140,
                }}
                transition={{ duration: 0.55 }}
                className="absolute w-3.5 h-3.5 -ml-1.5 -mt-1.5 bg-rose-400 border border-amber-200"
                style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }}
              />
            );
          })}
        </div>
      );
    }

    if (secondaryFx.kind === 'status' || secondaryFx.kind === 'recoil') {
      const col = secondaryFx.color ?? (secondaryFx.kind === 'recoil' ? '#f43f5e' : '#e879f9');
      return (
        <motion.div
          key={`sec-st-${secondaryFx.key}`}
          initial={{ left: `${fxX}%`, top: `${fxY}%`, scale: 0.4, opacity: 0.9 }}
          animate={{ scale: [0.5, 1.5], opacity: [0.9, 0] }}
          transition={{ duration: 0.45 }}
          className="absolute w-20 h-20 -ml-10 -mt-10 rounded-full border-4 border-dashed"
          style={{ borderColor: col }}
        />
      );
    }

    return null;
  };

  if (!active) {
    return (
      <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden" aria-hidden="true">
        {renderSecondaryFx()}
      </div>
    );
  }

  const def: MoveAnimationDef = getMoveAnimation(active.moveId);
  const effectiveSpeed: 1 | 2 | 3 | 4 =
    speedMultiplier === 4 ? 4 : speedMultiplier === 3 ? 3 : speedMultiplier === 2 ? 2 : 1;
  const dur = getEffectiveMoveAnimMs(active.moveId, effectiveSpeed, reducedMotion, false) / 1000;
  const fromPlayer = active.side === 'player';

  // Start / End normalized coordinates inside battle arena (%)
  const sx = fromPlayer ? 24 : 76;
  const sy = fromPlayer ? 68 : 34;
  const tx = fromPlayer ? 76 : 24;
  const ty = fromPlayer ? 34 : 68;

  const isSelfStyle =
    def.style === 'sword_dance' || def.style === 'heal_pulse' || def.style === 'protect_shield';

  // Reduced-motion mode: clear, non-flashing targeted ring with zero disorienting travel
  if (reducedMotion) {
    const cx = isSelfStyle ? sx : tx;
    const cy = isSelfStyle ? sy : ty;
    return (
      <div
        key={active.key}
        className="absolute inset-0 pointer-events-none z-30 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute w-20 h-20 -ml-10 -mt-10 rounded-full border-4 opacity-85"
          style={{
            left: `${cx}%`,
            top: `${cy}%`,
            borderColor: def.primaryColor,
            backgroundColor: `${def.secondaryColor}26`,
          }}
        />
        {renderSecondaryFx()}
      </div>
    );
  }

  return (
    <AnimatePresence>
      <div
        key={active.key}
        className="absolute inset-0 pointer-events-none z-30 overflow-hidden"
        aria-hidden="true"
      >
        {/* BEAT 1: ANTICIPATION — Attacker elemental charge ring */}
        <motion.div
          initial={{ left: `${sx}%`, top: `${sy}%`, scale: 1.45, opacity: 0 }}
          animate={{ scale: [1.45, 0.55, 0.2], opacity: [0, 0.85, 0] }}
          transition={{ duration: Math.min(0.22, dur * 0.32), ease: 'easeIn' }}
          className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-[3px]"
          style={{
            borderColor: def.secondaryColor,
            boxShadow: `0 0 12px ${def.primaryColor}`,
          }}
        />

        {/* Optional full-stage flash (strictly gated by screenFlash accessibility setting) */}
        {def.flash && screenFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.28, 0] }}
            transition={{ duration: dur * 0.65, delay: dur * 0.12 }}
            className="absolute inset-0"
            style={{ backgroundColor: def.secondaryColor }}
          />
        )}

        {/* BEAT 2 & 3: MOVEMENT / PROJECTILE TRAVEL / CONTACT */}
        {/* 1. FLAME STREAM / ENERGY BEAM / ICE BEAM */}
        {(def.style === 'flame_stream' || def.style === 'energy_beam' || def.style === 'ice_beam') && (
          <>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              <motion.line
                x1={sx}
                y1={sy}
                x2={tx}
                y2={ty}
                stroke={def.primaryColor}
                strokeWidth={def.style === 'energy_beam' ? '4.8' : '3.6'}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.95 }}
                animate={{ pathLength: [0, 1, 1], opacity: [0.95, 1, 0] }}
                transition={{ duration: dur * 0.9, delay: dur * 0.08 }}
              />
              <motion.line
                x1={sx}
                y1={sy}
                x2={tx}
                y2={ty}
                stroke={def.secondaryColor}
                strokeWidth="1.6"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 1 }}
                animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
                transition={{ duration: dur * 0.9, delay: dur * 0.08 }}
              />
            </svg>
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.div
                key={i}
                initial={{ left: `${sx}%`, top: `${sy}%`, scale: 0.4, opacity: 1 }}
                animate={{
                  left: `${tx + (i - 2) * 3}%`,
                  top: `${ty + ((i % 3) - 1) * 3}%`,
                  scale: [0.5, 1.4, 0.2],
                  opacity: [1, 1, 0],
                }}
                transition={{ duration: dur * 0.88, delay: dur * 0.08 + i * 0.03 }}
                className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full blur-[1px]"
                style={{
                  backgroundColor: i % 2 === 0 ? def.primaryColor : def.secondaryColor,
                  boxShadow: `0 0 10px ${def.primaryColor}`,
                }}
              />
            ))}
          </>
        )}

        {/* 2. LIGHTNING BOLT */}
        {def.style === 'lightning_bolt' && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
            <motion.polyline
              points={`${tx},0 ${tx - 5},${ty * 0.35} ${tx + 4},${ty * 0.55} ${tx - 4},${ty * 0.8} ${tx},${ty}`}
              fill="none"
              stroke={def.primaryColor}
              strokeWidth="3.8"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.35, 1, 0] }}
              transition={{ duration: dur * 0.88, delay: dur * 0.1 }}
            />
            <motion.polyline
              points={`${tx},0 ${tx - 5},${ty * 0.35} ${tx + 4},${ty * 0.55} ${tx - 4},${ty * 0.8} ${tx},${ty}`}
              fill="none"
              stroke={def.secondaryColor}
              strokeWidth="1.5"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.55, 1, 0] }}
              transition={{ duration: dur * 0.88, delay: dur * 0.1 }}
            />
          </svg>
        )}

        {/* 3. TIDAL WAVE */}
        {def.style === 'tidal_wave' && (
          <motion.div
            initial={{ x: fromPlayer ? '-30%' : '30%', opacity: 0 }}
            animate={{ x: fromPlayer ? '35%' : '-35%', opacity: [0, 0.85, 0.85, 0] }}
            transition={{ duration: dur * 0.92, delay: dur * 0.06 }}
            className="absolute inset-x-0 bottom-0 h-2/3 rounded-t-[45%]"
            style={{
              background: `linear-gradient(to top, ${def.primaryColor}cc, ${def.secondaryColor}88, transparent)`,
            }}
          />
        )}

        {/* 4. QUAKE FISSURE */}
        {def.style === 'quake_fissure' && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
            <motion.polyline
              points="10,82 28,74 44,84 62,72 80,83 94,76"
              fill="none"
              stroke={def.primaryColor}
              strokeWidth="3.2"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: [1, 1, 0] }}
              transition={{ duration: dur * 0.92, delay: dur * 0.06 }}
            />
            <motion.polyline
              points="15,82 32,76 48,84 66,74 82,82"
              fill="none"
              stroke={def.secondaryColor}
              strokeWidth="1.3"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: [1, 1, 0] }}
              transition={{ duration: dur * 0.92, delay: dur * 0.06 }}
            />
          </svg>
        )}

        {/* 5. CLAW SLASH */}
        {def.style === 'claw_slash' && (
          <div
            className="absolute w-24 h-24 -ml-12 -mt-12"
            style={{ left: `${tx}%`, top: `${ty}%` }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {[0, 1, 2].map((idx) => (
                <motion.line
                  key={idx}
                  x1={15 + idx * 18}
                  y1={12 + idx * 6}
                  x2={65 + idx * 14}
                  y2={82 + idx * 4}
                  stroke={idx === 1 ? def.secondaryColor : def.primaryColor}
                  strokeWidth="6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 1 }}
                  animate={{ pathLength: [0, 1], opacity: [1, 1, 0] }}
                  transition={{ duration: dur * 0.85, delay: dur * 0.1 + idx * 0.04 }}
                />
              ))}
            </svg>
          </div>
        )}

        {/* 6. DARK ORB / FIRE BURST / TOXIC SPLASH / ROCK BARRAGE / IMPACT RUSH */}
        {(def.style === 'dark_orb' ||
          def.style === 'fire_burst' ||
          def.style === 'toxic_splash' ||
          def.style === 'rock_barrage' ||
          def.style === 'impact_rush') && (
          <>
            <motion.div
              initial={{ left: `${sx}%`, top: `${sy}%`, scale: 0.4, opacity: 1 }}
              animate={{
                left: `${tx}%`,
                top: `${ty}%`,
                scale: [0.5, 1.35, 2.1],
                opacity: [1, 1, 0],
              }}
              transition={{ duration: dur * 0.88, delay: dur * 0.08 }}
              className="absolute w-12 h-12 -ml-6 -mt-6 rounded-full"
              style={{
                background: `radial-gradient(circle, ${def.secondaryColor} 0%, ${def.primaryColor} 65%, transparent 100%)`,
                boxShadow: `0 0 18px ${def.primaryColor}`,
              }}
            />
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const angle = (i / 6) * Math.PI * 2;
              return (
                <motion.div
                  key={i}
                  initial={{ left: `${tx}%`, top: `${ty}%`, x: 0, y: 0, opacity: 0 }}
                  animate={{
                    x: Math.cos(angle) * 36,
                    y: Math.sin(angle) * 36,
                    opacity: [0, 1, 0],
                    scale: [0.5, 1.15, 0.3],
                  }}
                  transition={{ duration: dur * 0.65, delay: dur * 0.32 }}
                  className="absolute w-3.5 h-3.5 -ml-1.5 -mt-1.5 rounded-sm"
                  style={{ backgroundColor: i % 2 === 0 ? def.primaryColor : def.secondaryColor }}
                />
              );
            })}
          </>
        )}

        {/* 7. SWORD DANCE / BUFF FORMATION */}
        {def.style === 'sword_dance' && (
          <div
            className="absolute w-28 h-28 -ml-14 -mt-14 flex items-center justify-center"
            style={{ left: `${sx}%`, top: `${sy}%` }}
          >
            <motion.div
              initial={{ rotate: 0, scale: 0.5, opacity: 0 }}
              animate={{ rotate: 360, scale: [0.6, 1.15, 0.9], opacity: [0, 1, 1, 0] }}
              transition={{ duration: dur }}
              className="w-full h-full relative"
            >
              {[0, 90, 180, 270].map((deg) => (
                <span
                  key={deg}
                  className="absolute left-1/2 top-1/2 text-lg"
                  style={{
                    transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-38px)`,
                    filter: `drop-shadow(0 0 6px ${def.primaryColor})`,
                  }}
                >
                  ⚔️
                </span>
              ))}
            </motion.div>
          </div>
        )}

        {/* 8. HEAL PULSE */}
        {def.style === 'heal_pulse' && (
          <>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <motion.div
                key={i}
                initial={{ left: `${sx + (i - 2.5) * 4}%`, top: `${sy + 8}%`, opacity: 0 }}
                animate={{ top: `${sy - 18}%`, opacity: [0, 1, 0], scale: [0.6, 1.25, 0.5] }}
                transition={{ duration: dur, delay: i * 0.04 }}
                className="absolute font-pixel text-sm"
                style={{ color: i % 2 === 0 ? def.primaryColor : def.secondaryColor }}
              >
                ✦
              </motion.div>
            ))}
          </>
        )}

        {/* 9. PROTECT SHIELD */}
        {def.style === 'protect_shield' && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: [0.6, 1.12, 1], opacity: [0, 0.9, 0] }}
            transition={{ duration: dur }}
            className="absolute w-32 h-32 -ml-16 -mt-16 rounded-full border-4"
            style={{
              left: `${sx}%`,
              top: `${sy}%`,
              borderColor: def.primaryColor,
              backgroundColor: `${def.primaryColor}33`,
              boxShadow: `0 0 20px ${def.secondaryColor}`,
            }}
          />
        )}

        {/* 10. WIND GUST / DEBUFF WAVE */}
        {(def.style === 'wind_gust' || def.style === 'debuff_wave') && (
          <>
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                initial={{ left: `${sx}%`, top: `${sy}%`, scale: 0.3, opacity: 0.9 }}
                animate={{
                  left: `${tx}%`,
                  top: `${ty}%`,
                  scale: [0.4, 1.8],
                  opacity: [0.9, 0],
                }}
                transition={{ duration: dur * 0.9, delay: dur * 0.06 + i * 0.07 }}
                className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-4"
                style={{ borderColor: i % 2 === 0 ? def.primaryColor : def.secondaryColor }}
              />
            ))}
          </>
        )}

        {/* 11. METEOR STORM */}
        {def.style === 'meteor_storm' && (
          <>
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ left: `${tx - 16 + i * 9}%`, top: '-8%', scale: 0.6, opacity: 0 }}
                animate={{
                  left: `${tx + (i - 1.5) * 6}%`,
                  top: `${ty + (i % 2) * 4}%`,
                  scale: [0.6, 1.25, 1.8],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: dur * 0.85, delay: i * (dur * 0.08) }}
                className="absolute w-10 h-10 -ml-5 -mt-5 rounded-full"
                style={{
                  background: `radial-gradient(circle, ${def.secondaryColor} 15%, ${def.primaryColor} 70%, transparent 100%)`,
                  boxShadow: `0 0 18px ${def.primaryColor}`,
                }}
              />
            ))}
            <motion.div
              initial={{ left: `${tx}%`, top: `${ty}%`, scale: 0.2, opacity: 0 }}
              animate={{ scale: [0.2, 2.3], opacity: [0, 0.9, 0] }}
              transition={{ duration: dur * 0.55, delay: dur * 0.38 }}
              className="absolute w-20 h-20 -ml-10 -mt-10 rounded-full border-4"
              style={{ borderColor: def.secondaryColor }}
            />
          </>
        )}

        {/* 12. PSYCHIC RINGS */}
        {def.style === 'psychic_rings' && (
          <>
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ left: `${sx}%`, top: `${sy}%`, scale: 0.25, opacity: 0.95 }}
                animate={{
                  left: `${tx}%`,
                  top: `${ty}%`,
                  scale: [0.3, 1.1 + i * 0.3, 1.9],
                  opacity: [0.9, 0.95, 0],
                }}
                transition={{ duration: dur * 0.88, delay: i * 0.05 }}
                className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-[3px]"
                style={{
                  borderColor: i % 2 === 0 ? def.primaryColor : def.secondaryColor,
                  boxShadow: `0 0 12px ${def.primaryColor}`,
                }}
              />
            ))}
          </>
        )}

        {/* 13. DRAGON SURGE */}
        {def.style === 'dragon_surge' && (
          <>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <motion.div
                key={i}
                initial={{ left: `${sx}%`, top: `${sy}%`, scale: 0.4, opacity: 0 }}
                animate={{
                  left: [`${sx}%`, `${(sx + tx) / 2 + (i % 2 === 0 ? 10 : -10)}%`, `${tx}%`],
                  top: [`${sy}%`, `${(sy + ty) / 2 + (i % 2 === 0 ? -10 : 10)}%`, `${ty}%`],
                  scale: [0.5, 1.4, 0.3],
                  opacity: [0, 1, 0],
                }}
                transition={{ duration: dur * 0.9, delay: i * 0.04 }}
                className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full"
                style={{
                  background: `radial-gradient(circle, ${def.secondaryColor}, ${def.primaryColor})`,
                  boxShadow: `0 0 14px ${def.primaryColor}`,
                }}
              />
            ))}
          </>
        )}

        {/* 14. FROST NOVA */}
        {def.style === 'frost_nova' && (
          <div
            className="absolute w-28 h-28 -ml-14 -mt-14 flex items-center justify-center"
            style={{ left: `${tx}%`, top: `${ty}%` }}
          >
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <motion.div
                key={deg}
                initial={{ scale: 0.2, opacity: 0, rotate: deg }}
                animate={{ scale: [0.3, 1.35, 0.9], opacity: [0, 1, 0], rotate: deg + 30 }}
                transition={{ duration: dur * 0.9, delay: dur * 0.08 }}
                className="absolute w-2.5 h-16 rounded-full"
                style={{
                  background: `linear-gradient(to bottom, ${def.secondaryColor}, ${def.primaryColor})`,
                  boxShadow: `0 0 10px ${def.primaryColor}`,
                }}
              />
            ))}
          </div>
        )}

        {/* 15. BLADE CROSS */}
        {def.style === 'blade_cross' && (
          <div
            className="absolute w-28 h-28 -ml-14 -mt-14"
            style={{ left: `${tx}%`, top: `${ty}%` }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <motion.line
                x1="12"
                y1="14"
                x2="88"
                y2="86"
                stroke={def.primaryColor}
                strokeWidth="7"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 1 }}
                animate={{ pathLength: [0, 1], opacity: [1, 1, 0] }}
                transition={{ duration: dur * 0.75, delay: dur * 0.08 }}
              />
              <motion.line
                x1="88"
                y1="14"
                x2="12"
                y2="86"
                stroke={def.secondaryColor}
                strokeWidth="7"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 1 }}
                animate={{ pathLength: [0, 1], opacity: [1, 1, 0] }}
                transition={{ duration: dur * 0.75, delay: dur * 0.2 }}
              />
            </svg>
          </div>
        )}

        {/* 16. VENOM FANG */}
        {def.style === 'venom_fang' && (
          <div
            className="absolute w-24 h-24 -ml-12 -mt-12 flex flex-col items-center justify-center"
            style={{ left: `${tx}%`, top: `${ty}%` }}
          >
            <motion.div
              initial={{ y: -22, opacity: 0 }}
              animate={{ y: [-22, -2, -8], opacity: [0, 1, 0] }}
              transition={{ duration: dur * 0.9, delay: dur * 0.08 }}
              className="flex gap-2"
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[14px] border-l-transparent border-r-transparent"
                  style={{ borderTopColor: def.secondaryColor }}
                />
              ))}
            </motion.div>
            <motion.div
              initial={{ y: 22, opacity: 0 }}
              animate={{ y: [22, 2, 8], opacity: [0, 1, 0] }}
              transition={{ duration: dur * 0.9, delay: dur * 0.08 }}
              className="flex gap-2 mt-1"
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-0 h-0 border-l-[6px] border-r-[6px] border-b-[14px] border-l-transparent border-r-transparent"
                  style={{ borderBottomColor: def.primaryColor }}
                />
              ))}
            </motion.div>
          </div>
        )}

        {/* BEAT 4 & 5: IMPACT SHOCKWAVE & RECOVERY SPARKS (offensive moves) */}
        {!isSelfStyle && (
          <motion.div
            initial={{ left: `${tx}%`, top: `${ty}%`, scale: 0.25, opacity: 0 }}
            animate={{ scale: [0.3, 1.65], opacity: [0, 0.85, 0] }}
            transition={{ duration: Math.max(0.2, dur * 0.45), delay: dur * 0.42 }}
            className="absolute w-20 h-20 -ml-10 -mt-10 rounded-full border-[3px]"
            style={{
              borderColor: def.secondaryColor,
              boxShadow: `0 0 14px ${def.primaryColor}`,
            }}
          />
        )}

        {renderSecondaryFx()}
      </div>
    </AnimatePresence>
  );
};
