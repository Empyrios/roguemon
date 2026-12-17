import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BiomeId } from '../types/pokemon';

interface BattleBackdropProps {
  biomeId: BiomeId;
  reducedMotion?: boolean;
}

const BIOME_BG_PATHS: Record<BiomeId, string> = {
  town: './backgrounds/town.jpg',
  plains: './backgrounds/plains.jpg',
  forest: './backgrounds/forest.jpg',
  beach: './backgrounds/beach.jpg',
  lake: './backgrounds/lake.jpg',
  swamp: './backgrounds/swamp.jpg',
  desert: './backgrounds/desert.jpg',
  cave: './backgrounds/cave.jpg',
  dojo: './backgrounds/dojo.jpg',
  snowfield: './backgrounds/snowfield.jpg',
  volcano: './backgrounds/volcano.jpg',
  power_plant: './backgrounds/power_plant.jpg',
  graveyard: './backgrounds/graveyard.jpg',
  fairy_glade: './backgrounds/fairy_glade.jpg',
  abyss: './backgrounds/abyss.jpg',
  space: './backgrounds/space.jpg',
};

interface BiomeAtmosphereSpec {
  tintGradient: string;
  particleKind: 'leaves' | 'snow' | 'embers' | 'fireflies' | 'water' | 'mist' | 'sparks' | 'stars' | 'petals' | 'dust';
  particleColor: string;
  secondaryColor: string;
  mistColor?: string;
}

const BIOME_ATMOSPHERE: Record<BiomeId, BiomeAtmosphereSpec> = {
  town: {
    tintGradient: 'linear-gradient(180deg, rgba(254, 243, 199, 0.12) 0%, transparent 45%, rgba(15, 23, 42, 0.35) 100%)',
    particleKind: 'petals',
    particleColor: '#fef08a',
    secondaryColor: '#fbcfe8',
  },
  plains: {
    tintGradient: 'linear-gradient(180deg, rgba(253, 224, 71, 0.12) 0%, transparent 50%, rgba(20, 83, 45, 0.25) 100%)',
    particleKind: 'petals',
    particleColor: '#fde68a',
    secondaryColor: '#bbf7d0',
  },
  forest: {
    tintGradient: 'linear-gradient(180deg, rgba(22, 101, 52, 0.24) 0%, transparent 45%, rgba(2, 44, 34, 0.42) 100%)',
    particleKind: 'leaves',
    particleColor: '#4ade80',
    secondaryColor: '#a3e635',
    mistColor: 'rgba(134, 239, 172, 0.12)',
  },
  beach: {
    tintGradient: 'linear-gradient(180deg, rgba(56, 189, 248, 0.14) 0%, transparent 48%, rgba(217, 119, 6, 0.2) 100%)',
    particleKind: 'water',
    particleColor: '#e0f2fe',
    secondaryColor: '#7dd3fc',
  },
  lake: {
    tintGradient: 'linear-gradient(180deg, rgba(14, 165, 233, 0.16) 0%, transparent 50%, rgba(12, 74, 110, 0.38) 100%)',
    particleKind: 'water',
    particleColor: '#bae6fd',
    secondaryColor: '#38bdf8',
    mistColor: 'rgba(186, 230, 253, 0.14)',
  },
  swamp: {
    tintGradient: 'linear-gradient(180deg, rgba(54, 83, 20, 0.28) 0%, transparent 45%, rgba(15, 23, 42, 0.5) 100%)',
    particleKind: 'mist',
    particleColor: '#a3e635',
    secondaryColor: '#86efac',
    mistColor: 'rgba(163, 230, 53, 0.16)',
  },
  desert: {
    tintGradient: 'linear-gradient(180deg, rgba(251, 191, 36, 0.18) 0%, transparent 48%, rgba(120, 53, 15, 0.34) 100%)',
    particleKind: 'dust',
    particleColor: '#fde68a',
    secondaryColor: '#f59e0b',
  },
  cave: {
    tintGradient: 'linear-gradient(180deg, rgba(15, 23, 42, 0.45) 0%, transparent 50%, rgba(28, 25, 23, 0.55) 100%)',
    particleKind: 'dust',
    particleColor: '#d6d3d1',
    secondaryColor: '#fbbf24',
  },
  dojo: {
    tintGradient: 'linear-gradient(180deg, rgba(153, 27, 27, 0.18) 0%, transparent 50%, rgba(24, 24, 27, 0.42) 100%)',
    particleKind: 'petals',
    particleColor: '#fda4af',
    secondaryColor: '#fef08a',
  },
  snowfield: {
    tintGradient: 'linear-gradient(180deg, rgba(186, 230, 253, 0.22) 0%, transparent 50%, rgba(15, 23, 42, 0.32) 100%)',
    particleKind: 'snow',
    particleColor: '#f8fafc',
    secondaryColor: '#bae6fd',
    mistColor: 'rgba(224, 242, 254, 0.14)',
  },
  volcano: {
    tintGradient: 'linear-gradient(180deg, rgba(124, 45, 18, 0.26) 0%, transparent 45%, rgba(234, 88, 12, 0.24) 100%)',
    particleKind: 'embers',
    particleColor: '#fb923c',
    secondaryColor: '#fef08a',
  },
  power_plant: {
    tintGradient: 'linear-gradient(180deg, rgba(30, 41, 59, 0.35) 0%, transparent 50%, rgba(250, 204, 21, 0.14) 100%)',
    particleKind: 'sparks',
    particleColor: '#fde047',
    secondaryColor: '#38bdf8',
  },
  graveyard: {
    tintGradient: 'linear-gradient(180deg, rgba(49, 46, 129, 0.34) 0%, transparent 48%, rgba(15, 23, 42, 0.55) 100%)',
    particleKind: 'mist',
    particleColor: '#c4b5fd',
    secondaryColor: '#818cf8',
    mistColor: 'rgba(167, 139, 250, 0.16)',
  },
  fairy_glade: {
    tintGradient: 'linear-gradient(180deg, rgba(190, 24, 93, 0.16) 0%, transparent 48%, rgba(88, 28, 135, 0.3) 100%)',
    particleKind: 'fireflies',
    particleColor: '#f9a8d4',
    secondaryColor: '#fde047',
  },
  abyss: {
    tintGradient: 'linear-gradient(180deg, rgba(88, 28, 135, 0.35) 0%, transparent 48%, rgba(2, 6, 23, 0.6) 100%)',
    particleKind: 'stars',
    particleColor: '#d8b4fe',
    secondaryColor: '#38bdf8',
    mistColor: 'rgba(192, 132, 252, 0.14)',
  },
  space: {
    tintGradient: 'linear-gradient(180deg, rgba(15, 23, 42, 0.38) 0%, transparent 50%, rgba(30, 58, 138, 0.35) 100%)',
    particleKind: 'stars',
    particleColor: '#e0f2fe',
    secondaryColor: '#f472b6',
  },
};

// Deterministic lightweight particle layout (zero Math.random in render)
const AMBIENT_SEEDS = [
  { left: 7, top: 18, dur: 6.8, delay: -1.2, size: 5 },
  { left: 19, top: 62, dur: 5.4, delay: -3.1, size: 4 },
  { left: 31, top: 28, dur: 7.5, delay: -0.6, size: 6 },
  { left: 44, top: 72, dur: 6.1, delay: -4.4, size: 4 },
  { left: 57, top: 22, dur: 5.9, delay: -2.0, size: 5 },
  { left: 69, top: 58, dur: 7.2, delay: -5.1, size: 6 },
  { left: 82, top: 34, dur: 5.2, delay: -1.8, size: 4 },
  { left: 91, top: 68, dur: 6.6, delay: -3.9, size: 5 },
  { left: 14, top: 44, dur: 8.1, delay: -2.7, size: 4 },
  { left: 63, top: 42, dur: 6.3, delay: -0.9, size: 5 },
];

export const BattleBackdrop: React.FC<BattleBackdropProps> = ({ biomeId, reducedMotion = false }) => {
  const atmo = BIOME_ATMOSPHERE[biomeId] ?? BIOME_ATMOSPHERE.town;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none bg-slate-950" aria-hidden="true">
      <AnimatePresence mode="sync">
        <motion.img
          key={biomeId}
          src={BIOME_BG_PATHS[biomeId]}
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.05 : 0.45 }}
          className="absolute inset-0 w-full h-full object-cover object-center pixelated"
          draggable={false}
        />
      </AnimatePresence>

      {/* Biome-matched atmospheric lighting gradient */}
      <div className="absolute inset-0" style={{ background: atmo.tintGradient }} />

      {/* Living Biome Atmospheric Layers (automatically paused in Reduced Motion) */}
      {!reducedMotion && (
        <div className="absolute inset-0 overflow-hidden">
          {/* Drifting atmospheric mist for forest / lake / swamp / snowfield / graveyard / abyss */}
          {atmo.mistColor && (
            <div
              className="env-mist-pan absolute -inset-x-12 bottom-0 h-2/5 blur-2xl"
              style={{
                background: `radial-gradient(ellipse at 50% 85%, ${atmo.mistColor} 0%, transparent 72%)`,
              }}
            />
          )}

          {/* Water shimmer lines for beach / lake */}
          {atmo.particleKind === 'water' &&
            [0, 1, 2, 3, 4].map((i) => (
              <div
                key={`water-${i}`}
                className="env-water-shimmer absolute h-[2px] rounded-full"
                style={
                  {
                    left: `${12 + i * 17}%`,
                    top: `${54 + (i % 3) * 9}%`,
                    width: `${28 + (i % 2) * 20}px`,
                    backgroundColor: i % 2 === 0 ? atmo.particleColor : atmo.secondaryColor,
                    '--env-delay': `${-i * 0.65}s`,
                  } as React.CSSProperties
                }
              />
            ))}

          {/* Falling leaves / snow / petals */}
          {(atmo.particleKind === 'leaves' || atmo.particleKind === 'snow' || atmo.particleKind === 'petals') &&
            AMBIENT_SEEDS.map((p, idx) => (
              <span
                key={`fall-${idx}`}
                className={`env-drift-down absolute ${
                  atmo.particleKind === 'snow'
                    ? 'rounded-full'
                    : 'rounded-tl-full rounded-br-full'
                }`}
                style={
                  {
                    left: `${p.left}%`,
                    top: `-6%`,
                    width: `${atmo.particleKind === 'leaves' ? p.size + 3 : p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: idx % 2 === 0 ? atmo.particleColor : atmo.secondaryColor,
                    boxShadow: atmo.particleKind === 'snow' ? '0 0 6px rgba(255,255,255,0.65)' : undefined,
                    '--env-dur': `${p.dur}s`,
                    '--env-delay': `${p.delay}s`,
                  } as React.CSSProperties
                }
              />
            ))}

          {/* Rising volcanic embers / ghostly mist wisps / electric sparks */}
          {(atmo.particleKind === 'embers' || atmo.particleKind === 'mist' || atmo.particleKind === 'sparks') &&
            AMBIENT_SEEDS.map((p, idx) => (
              <span
                key={`rise-${idx}`}
                className="env-rise-up absolute rounded-full"
                style={
                  {
                    left: `${p.left}%`,
                    bottom: `-5%`,
                    width: `${atmo.particleKind === 'mist' ? p.size + 4 : p.size}px`,
                    height: `${atmo.particleKind === 'sparks' ? p.size + 3 : p.size}px`,
                    backgroundColor: idx % 2 === 0 ? atmo.particleColor : atmo.secondaryColor,
                    boxShadow: `0 0 8px ${idx % 2 === 0 ? atmo.particleColor : atmo.secondaryColor}`,
                    '--env-dur': `${atmo.particleKind === 'sparks' ? p.dur * 0.6 : p.dur}s`,
                    '--env-delay': `${p.delay}s`,
                  } as React.CSSProperties
                }
              />
            ))}

          {/* Floating fireflies / dust motes / cosmic stars */}
          {(atmo.particleKind === 'fireflies' || atmo.particleKind === 'dust' || atmo.particleKind === 'stars') &&
            AMBIENT_SEEDS.map((p, idx) => (
              <span
                key={`mote-${idx}`}
                className="env-float-mote absolute rounded-full"
                style={
                  {
                    left: `${p.left}%`,
                    top: `${p.top}%`,
                    width: `${atmo.particleKind === 'stars' ? p.size - 1 : p.size}px`,
                    height: `${atmo.particleKind === 'stars' ? p.size - 1 : p.size}px`,
                    backgroundColor: idx % 2 === 0 ? atmo.particleColor : atmo.secondaryColor,
                    boxShadow: `0 0 ${atmo.particleKind === 'fireflies' ? 10 : 6}px ${atmo.particleColor}`,
                    '--env-dur': `${p.dur * 0.85}s`,
                    '--env-delay': `${p.delay}s`,
                  } as React.CSSProperties
                }
              />
            ))}
        </div>
      )}

      {/* Subtle atmospheric vignette so HUD plates and Pokémon sprites pop cleanly */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/38" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_60%,rgba(2,6,23,0.44)_100%)]" />
    </div>
  );
};

interface PadPalette {
  top: string;
  mid: string;
  rim: string;
  side: string;
}

const PAD_PALETTES: Record<BiomeId, PadPalette> = {
  town: { top: '#86efac', mid: '#3f8f47', rim: '#dcfce7', side: '#5c4028' },
  plains: { top: '#bef264', mid: '#65a30d', rim: '#ecfccb', side: '#713f12' },
  forest: { top: '#4ade80', mid: '#15803d', rim: '#bbf7d0', side: '#422006' },
  beach: { top: '#fde68a', mid: '#d97706', rim: '#fef3c7', side: '#92400e' },
  lake: { top: '#7dd3fc', mid: '#0284c7', rim: '#e0f2fe', side: '#0c4a6e' },
  swamp: { top: '#a3e635', mid: '#4d7c0f', rim: '#d9f99d', side: '#365314' },
  desert: { top: '#fcd34d', mid: '#b45309', rim: '#fef08a', side: '#78350f' },
  cave: { top: '#a8a29e', mid: '#57534e', rim: '#e7e5e4', side: '#292524' },
  dojo: { top: '#fca5a5', mid: '#991b1b', rim: '#fee2e2', side: '#450a0a' },
  snowfield: { top: '#e0f2fe', mid: '#38bdf8', rim: '#f8fafc', side: '#0369a1' },
  volcano: { top: '#78716c', mid: '#292524', rim: '#fb923c', side: '#7c2d12' },
  power_plant: { top: '#94a3b8', mid: '#334155', rim: '#fde047', side: '#0f172a' },
  graveyard: { top: '#a5b4fc', mid: '#4338ca', rim: '#e0e7ff', side: '#1e1b4b' },
  fairy_glade: { top: '#fbcfe8', mid: '#db2777', rim: '#fdf2f8', side: '#831843' },
  abyss: { top: '#c084fc', mid: '#581c87', rim: '#f3e8ff', side: '#2e1065' },
  space: { top: '#67e8f9', mid: '#1e3a8a', rim: '#cffafe', side: '#0f172a' },
};

// Classic GBA/DS-inspired 3D elliptical ground platform beneath each Pokémon
export const BattlePad: React.FC<{
  biomeId: BiomeId;
  size: 'player' | 'enemy' | 'coop-player' | 'coop-enemy';
}> = ({ biomeId, size }) => {
  const pal = PAD_PALETTES[biomeId] ?? PAD_PALETTES.town;

  const sizeCls =
    size === 'player'
      ? 'w-40 sm:w-56 h-10 sm:h-13 -bottom-2.5 sm:-bottom-3'
      : size === 'enemy'
        ? 'w-32 sm:w-44 h-8 sm:h-10 -bottom-2'
        : size === 'coop-player'
          ? 'w-32 sm:w-44 h-8 sm:h-10 -bottom-2'
          : 'w-28 sm:w-36 h-7 sm:h-9 -bottom-1.5';

  return (
    <div
      className={`absolute left-1/2 -translate-x-1/2 pointer-events-none z-0 ${sizeCls}`}
      aria-hidden="true"
    >
      {/* Ground drop shadow beneath the platform */}
      <div
        className="absolute inset-x-1 -bottom-1.5 h-[70%] rounded-[50%] blur-[3px]"
        style={{ background: 'rgba(2, 6, 23, 0.65)' }}
      />
      {/* 3D platform underside / cliff rim */}
      <div
        className="absolute inset-x-0 top-[22%] bottom-[-4px] rounded-[50%] border border-slate-950/75"
        style={{ background: pal.side }}
      />
      {/* Main elliptical platform surface */}
      <div
        className="absolute inset-0 rounded-[50%] border-2 shadow-inner"
        style={{
          background: `radial-gradient(ellipse at 50% 38%, ${pal.top} 0%, ${pal.mid} 76%, ${pal.side} 100%)`,
          borderColor: pal.rim,
        }}
      >
        {/* Inner decorative ring */}
        <div
          className="absolute inset-[16%] rounded-[50%] border opacity-45"
          style={{ borderColor: pal.rim }}
        />
        {/* Soft Pokémon contact shadow */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[58%] h-[46%] rounded-[50%]"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(2,6,23,0.5) 0%, transparent 75%)',
          }}
        />
      </div>
    </div>
  );
};
