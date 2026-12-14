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

// Subtle translucent ground shadow + biome-tinted aura pad beneath each Pokémon
export const BattlePad: React.FC<{ biomeId: BiomeId; size: 'player' | 'enemy' }> = ({
  biomeId,
  size,
}) => {
  const glowColor: Record<BiomeId, string> = {
    town: 'rgba(132, 204, 22, 0.28)',
    plains: 'rgba(163, 230, 53, 0.28)',
    forest: 'rgba(34, 197, 94, 0.28)',
    beach: 'rgba(251, 191, 36, 0.3)',
    lake: 'rgba(56, 189, 248, 0.38)',
    swamp: 'rgba(163, 230, 53, 0.3)',
    desert: 'rgba(245, 158, 11, 0.32)',
    cave: 'rgba(120, 113, 108, 0.32)',
    dojo: 'rgba(251, 113, 133, 0.32)',
    snowfield: 'rgba(103, 232, 249, 0.38)',
    volcano: 'rgba(249, 115, 22, 0.36)',
    power_plant: 'rgba(250, 204, 21, 0.32)',
    graveyard: 'rgba(129, 140, 248, 0.36)',
    fairy_glade: 'rgba(244, 114, 182, 0.38)',
    abyss: 'rgba(192, 132, 252, 0.38)',
    space: 'rgba(103, 232, 249, 0.4)',
  };

  const cls =
    size === 'player'
      ? 'w-36 sm:w-48 h-8 sm:h-11 -bottom-1.5'
      : 'w-28 sm:w-40 h-7 sm:h-9 -bottom-1';

  return (
    <div
      className={`absolute left-1/2 -translate-x-1/2 rounded-full pointer-events-none ${cls}`}
      style={{
        background: `radial-gradient(ellipse at center, rgba(2,6,23,0.58) 0%, ${glowColor[biomeId]} 55%, transparent 78%)`,
      }}
    />
  );
};
