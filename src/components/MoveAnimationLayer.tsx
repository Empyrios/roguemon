import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getMoveAnimation, MoveAnimationDef } from '../data/moveAnimations';

export interface ActiveMoveAnim {
  key: number;
  moveId: string;
  side: 'player' | 'enemy'; // attacker side
}

interface MoveAnimationLayerProps {
  active: ActiveMoveAnim | null;
  reducedMotion?: boolean;
  speedMultiplier?: number; // 1, 2, or 4
}

export const MoveAnimationLayer: React.FC<MoveAnimationLayerProps> = ({
  active,
  reducedMotion = false,
  speedMultiplier = 1,
}) => {
  if (!active || reducedMotion) return null;

  const def: MoveAnimationDef = getMoveAnimation(active.moveId);
  const dur = Math.max(0.16, (def.durationMs / 1000) / (speedMultiplier === 4 ? 2.5 : speedMultiplier === 2 ? 1.5 : 1));
  const fromPlayer = active.side === 'player';

  // Start / End normalized coordinates inside battle arena (%)
  const sx = fromPlayer ? 24 : 76;
  const sy = fromPlayer ? 68 : 34;
  const tx = fromPlayer ? 76 : 24;
  const ty = fromPlayer ? 34 : 68;

  return (
    <AnimatePresence>
      <div
        key={active.key}
        className="absolute inset-0 pointer-events-none z-30 overflow-hidden"
      >
        {/* Optional full-stage flash */}
        {def.flash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.35, 0] }}
            transition={{ duration: dur * 0.7 }}
            className="absolute inset-0"
            style={{ backgroundColor: def.secondaryColor }}
          />
        )}

        {/* 1. FLAME STREAM / ENERGY BEAM / ICE BEAM (Travelling beam + particles) */}
        {(def.style === 'flame_stream' || def.style === 'energy_beam' || def.style === 'ice_beam') && (
          <>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              <motion.line
                x1={sx}
                y1={sy}
                x2={tx}
                y2={ty}
                stroke={def.primaryColor}
                strokeWidth={def.style === 'energy_beam' ? '4.5' : '3.5'}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.95 }}
                animate={{ pathLength: [0, 1, 1], opacity: [0.95, 1, 0] }}
                transition={{ duration: dur }}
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
                transition={{ duration: dur }}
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
                transition={{ duration: dur, delay: i * 0.03 }}
                className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full blur-[1px]"
                style={{
                  backgroundColor: i % 2 === 0 ? def.primaryColor : def.secondaryColor,
                  boxShadow: `0 0 10px ${def.primaryColor}`,
                }}
              />
            ))}
          </>
        )}

        {/* 2. LIGHTNING BOLT (Vertical sky bolt onto target) */}
        {def.style === 'lightning_bolt' && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
            <motion.polyline
              points={`${tx},0 ${tx - 5},${ty * 0.35} ${tx + 4},${ty * 0.55} ${tx - 4},${ty * 0.8} ${tx},${ty}`}
              fill="none"
              stroke={def.primaryColor}
              strokeWidth="3.5"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.3, 1, 0] }}
              transition={{ duration: dur }}
            />
            <motion.polyline
              points={`${tx},0 ${tx - 5},${ty * 0.35} ${tx + 4},${ty * 0.55} ${tx - 4},${ty * 0.8} ${tx},${ty}`}
              fill="none"
              stroke={def.secondaryColor}
              strokeWidth="1.4"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.5, 1, 0] }}
              transition={{ duration: dur }}
            />
          </svg>
        )}

        {/* 3. TIDAL WAVE (Travelling cresting wave across stage) */}
        {def.style === 'tidal_wave' && (
          <motion.div
            initial={{ x: fromPlayer ? '-30%' : '30%', opacity: 0 }}
            animate={{ x: fromPlayer ? '35%' : '-35%', opacity: [0, 0.85, 0.85, 0] }}
            transition={{ duration: dur }}
            className="absolute inset-x-0 bottom-0 h-2/3 rounded-t-[45%]"
            style={{
              background: `linear-gradient(to top, ${def.primaryColor}cc, ${def.secondaryColor}88, transparent)`,
            }}
          />
        )}

        {/* 4. QUAKE FISSURE (Ground cracks + rising rock shards) */}
        {def.style === 'quake_fissure' && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
            <motion.polyline
              points={`10,82 28,74 44,84 62,72 80,83 94,76`}
              fill="none"
              stroke={def.primaryColor}
              strokeWidth="3"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: [1, 1, 0] }}
              transition={{ duration: dur }}
            />
            <motion.polyline
              points={`15,82 32,76 48,84 66,74 82,82`}
              fill="none"
              stroke={def.secondaryColor}
              strokeWidth="1.2"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: [1, 1, 0] }}
              transition={{ duration: dur }}
            />
          </svg>
        )}

        {/* 5. CLAW SLASH (Triple glowing diagonal slash marks on target) */}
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
                  transition={{ duration: dur, delay: idx * 0.04 }}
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
                scale: [0.5, 1.3, 2.1],
                opacity: [1, 1, 0],
              }}
              transition={{ duration: dur }}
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
                    x: Math.cos(angle) * 34,
                    y: Math.sin(angle) * 34,
                    opacity: [0, 1, 0],
                    scale: [0.5, 1.1, 0.3],
                  }}
                  transition={{ duration: dur * 0.75, delay: dur * 0.25 }}
                  className="absolute w-3.5 h-3.5 -ml-1.5 -mt-1.5 rounded-sm"
                  style={{ backgroundColor: i % 2 === 0 ? def.primaryColor : def.secondaryColor }}
                />
              );
            })}
          </>
        )}

        {/* 7. SWORD DANCE / BUFF FORMATION (Orbiting swords/rings around attacker) */}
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

        {/* 8. HEAL PULSE (Rising restorative sparkles on attacker) */}
        {def.style === 'heal_pulse' && (
          <>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <motion.div
                key={i}
                initial={{ left: `${sx + (i - 2.5) * 4}%`, top: `${sy + 8}%`, opacity: 0 }}
                animate={{ top: `${sy - 18}%`, opacity: [0, 1, 0], scale: [0.6, 1.2, 0.5] }}
                transition={{ duration: dur, delay: i * 0.04 }}
                className="absolute font-pixel text-sm"
                style={{ color: i % 2 === 0 ? def.primaryColor : def.secondaryColor }}
              >
                ✦
              </motion.div>
            ))}
          </>
        )}

        {/* 9. PROTECT SHIELD (Hexagonal translucent barrier around attacker) */}
        {def.style === 'protect_shield' && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: [0.6, 1.1, 1], opacity: [0, 0.9, 0] }}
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

        {/* 10. WIND GUST / DEBUFF WAVE (Sweeping crescent or expanding rings) */}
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
                transition={{ duration: dur, delay: i * 0.07 }}
                className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-4"
                style={{ borderColor: i % 2 === 0 ? def.primaryColor : def.secondaryColor }}
              />
            ))}
          </>
        )}
      </div>
    </AnimatePresence>
  );
};
