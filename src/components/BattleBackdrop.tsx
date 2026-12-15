import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BiomeId } from '../types/pokemon';

interface BattleBackdropProps {
  biomeId: BiomeId;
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

export const BattleBackdrop: React.FC<BattleBackdropProps> = ({ biomeId }) => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none bg-slate-950">
      <AnimatePresence mode="sync">
        <motion.img
          key={biomeId}
          src={BIOME_BG_PATHS[biomeId]}
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="absolute inset-0 w-full h-full object-cover object-center pixelated"
          draggable={false}
        />
      </AnimatePresence>

      {/* Subtle atmospheric vignette so HUD plates and Pokémon sprites pop cleanly */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/35" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_62%,rgba(2,6,23,0.42)_100%)]" />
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
        style={{ background: 'rgba(2, 6, 23, 0.62)' }}
      />
      {/* 3D platform underside / cliff rim */}
      <div
        className="absolute inset-x-0 top-[22%] bottom-[-4px] rounded-[50%] border border-slate-950/70"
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
            background: 'radial-gradient(ellipse at center, rgba(2,6,23,0.48) 0%, transparent 75%)',
          }}
        />
      </div>
    </div>
  );
};
