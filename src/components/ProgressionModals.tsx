import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { MoveDef, PendingEvolution, PendingMoveLearn, PokemonInstance } from '../types/pokemon';
import { getMove } from '../data/moves';
import { getSpecies } from '../data/species';
import { SpriteImage } from './SpriteImage';
import { TypeBadge } from './TypeBadge';
import { audio } from '../services/audio';

interface MoveLearnModalProps {
  pokemon: PokemonInstance;
  pending: PendingMoveLearn;
  onReplace: (slotIndex: number) => void;
  onSkip: () => void;
}

export const MoveLearnModal: React.FC<MoveLearnModalProps> = ({
  pokemon,
  pending,
  onReplace,
  onSkip,
}) => {
  const newMove: MoveDef = getMove(pending.moveId);
  const sp = getSpecies(pokemon.speciesId);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-md bg-slate-900 pixel-panel rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-3 border-b border-slate-700 pb-2.5">
          <SpriteImage speciesId={pokemon.speciesId} variant="icon" shiny={pokemon.shiny} className="w-12 h-12" />
          <div>
            <div className="font-pixel text-xs text-amber-300 uppercase">New Move!</div>
            <h2 className="font-pixel text-sm text-white">
              {sp.name} wants to learn {newMove.name}!
            </h2>
          </div>
        </div>

        {/* New move details */}
        <div className="bg-emerald-950/50 border-2 border-emerald-500/60 rounded-lg p-2.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-xs text-emerald-200">{newMove.name}</span>
            <TypeBadge type={newMove.type} size="sm" />
          </div>
          <div className="text-[11px] text-slate-300 flex gap-3">
            <span className="uppercase text-sky-300">{newMove.category}</span>
            <span>PWR {newMove.power || '—'}</span>
            <span>ACC {newMove.accuracy || '∞'}</span>
            <span>PP {newMove.pp}</span>
          </div>
          <p className="text-[11px] text-slate-300">{newMove.description}</p>
        </div>

        <div className="text-[11px] font-pixel text-slate-400 uppercase">
          Tap a move below to replace it:
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {pokemon.moves.map((slot, idx) => {
            const def = getMove(slot.moveId);
            return (
              <button
                key={slot.moveId}
                onClick={() => {
                  audio.playConfirm();
                  onReplace(idx);
                }}
                className="pixel-btn bg-slate-800 hover:bg-slate-700 border border-slate-600 hover:border-amber-400 rounded p-2.5 text-left flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-pixel text-xs text-white">{def.name}</span>
                    <TypeBadge type={def.type} />
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {def.category.toUpperCase()} · PWR {def.power || '—'} · ACC {def.accuracy || '∞'} · PP {def.pp}
                  </div>
                </div>
                <span className="font-pixel text-[10px] text-rose-300 shrink-0">REPLACE</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => {
            audio.playCancel();
            onSkip();
          }}
          className="pixel-btn w-full bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded font-pixel text-xs text-slate-300"
        >
          Keep Old Moves (Don&apos;t Learn {newMove.name})
        </button>
      </div>
    </div>
  );
};

interface EvolutionModalProps {
  pokemon: PokemonInstance;
  pending: PendingEvolution;
  onConfirmEvolve: () => void;
  onCancelEvolve: () => void;
}

export const EvolutionModal: React.FC<EvolutionModalProps> = ({
  pokemon,
  pending,
  onConfirmEvolve,
  onCancelEvolve,
}) => {
  const [evolved, setEvolved] = useState(false);
  const fromSp = getSpecies(pending.fromSpeciesId);
  const toSp = getSpecies(pending.toSpeciesId);

  const handleTrigger = () => {
    audio.playEvolve();
    setEvolved(true);
    setTimeout(() => {
      onConfirmEvolve();
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 pixel-panel rounded-xl p-5 text-center space-y-4">
        <div className="font-pixel text-xs text-amber-300 uppercase flex items-center justify-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          {evolved ? 'EVOLUTION COMPLETE!' : `WHAT? ${fromSp.name.toUpperCase()} IS EVOLVING!`}
        </div>

        <div className="relative h-36 flex items-center justify-center bg-gradient-to-b from-indigo-950 to-slate-950 rounded-lg border border-indigo-500/40 overflow-hidden">
          <motion.div
            key={evolved ? 'to' : 'from'}
            initial={{ scale: 0.6, opacity: 0, filter: 'brightness(4)' }}
            animate={{ scale: 1.15, opacity: 1, filter: 'brightness(1)' }}
            transition={{ duration: 0.6 }}
          >
            <SpriteImage
              speciesId={evolved ? toSp.id : fromSp.id}
              shiny={pokemon.shiny}
              className="w-28 h-28"
            />
          </motion.div>
        </div>

        <div className="flex items-center justify-center gap-2 font-pixel text-sm text-white">
          <span>{fromSp.name}</span>
          <ArrowRight className="w-4 h-4 text-amber-400" />
          <span className="text-emerald-300">{toSp.name}</span>
        </div>

        {!evolved ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                audio.playCancel();
                onCancelEvolve();
              }}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded font-pixel text-xs text-slate-300"
            >
              Cancel
            </button>
            <button
              onClick={handleTrigger}
              className="pixel-btn bg-gradient-to-r from-amber-500 to-emerald-400 hover:brightness-110 border-2 border-amber-200 rounded font-pixel text-xs text-slate-950"
            >
              Evolve!
            </button>
          </div>
        ) : (
          <div className="font-pixel text-xs text-emerald-300 animate-pulse">
            Congratulations! Evolved into {toSp.name}!
          </div>
        )}
      </div>
    </div>
  );
};
