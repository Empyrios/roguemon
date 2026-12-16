import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { EvolutionBranchOption, MoveDef, PendingEvolution, PendingMoveLearn, PokemonInstance } from '../types/pokemon';
import { getMove } from '../data/moves';
import { getSpecies } from '../data/species';
import { getEffectiveTypes } from '../engine/stats';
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
  onConfirmEvolve: (chosenBranch?: EvolutionBranchOption) => void;
  onCancelEvolve: () => void;
}

export const EvolutionModal: React.FC<EvolutionModalProps> = ({
  pokemon,
  pending,
  onConfirmEvolve,
  onCancelEvolve,
}) => {
  const [evolved, setEvolved] = useState(false);
  const [branchIdx, setBranchIdx] = useState(0);
  const branches = pending.branches && pending.branches.length > 1 ? pending.branches : null;
  const activeBranch = branches ? branches[branchIdx] ?? branches[0] : undefined;
  const fromSp = getSpecies(pending.fromSpeciesId);
  const toSp = getSpecies(activeBranch?.targetSpeciesId ?? pending.toSpeciesId);

  // Reset local state whenever the next queued evolution arrives (prevents soft-lock!)
  useEffect(() => {
    setEvolved(false);
    setBranchIdx(0);
  }, [pending.pokemonUid, pending.fromSpeciesId, pending.toSpeciesId]);

  const handleTrigger = () => {
    audio.playEvolve();
    setEvolved(true);
  };

  const handleContinue = () => {
    audio.playConfirm();
    onConfirmEvolve(activeBranch);
  };

  const statDelta = (key: keyof typeof fromSp.baseStats) => toSp.baseStats[key] - fromSp.baseStats[key];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Evolution"
    >
      <div className="w-full max-w-md bg-slate-900 pixel-panel rounded-xl p-5 text-center space-y-4 max-h-[92dvh] overflow-y-auto">
        <div className="font-pixel text-xs text-amber-300 uppercase flex items-center justify-center gap-1.5">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{evolved ? 'EVOLUTION COMPLETE!' : `WHAT? ${fromSp.name.toUpperCase()} IS EVOLVING!`}</span>
        </div>

        <div className="relative h-36 flex items-center justify-center bg-gradient-to-b from-indigo-950 to-slate-950 rounded-lg border border-indigo-500/40 overflow-hidden">
          <motion.div
            key={evolved ? `to_${toSp.id}` : `from_${fromSp.id}`}
            initial={{ scale: 0.6, opacity: 0, filter: 'brightness(4)' }}
            animate={{ scale: 1.12, opacity: 1, filter: 'brightness(1)' }}
            transition={{ duration: 0.55 }}
          >
            <SpriteImage
              speciesId={evolved ? toSp.id : fromSp.id}
              shiny={pokemon.shiny}
              shinyTier={pokemon.shinyTier}
              customFormId={evolved && activeBranch?.customFormId ? activeBranch.customFormId : pokemon.customFormId}
              className="w-28 h-28"
            />
          </motion.div>
        </div>

        <div className="flex items-center justify-center gap-2 font-pixel text-sm text-white">
          <span>{fromSp.name}</span>
          <ArrowRight className="w-4 h-4 text-amber-400" />
          <span className="text-emerald-300">{activeBranch?.label ?? toSp.name}</span>
        </div>

        {/* Branching Custom Evolution Selector (HYP-203) */}
        {!evolved && branches && (
          <div className="space-y-1.5 text-left">
            <div className="font-pixel text-[10px] text-amber-300 uppercase text-center">
              Choose Evolution Branch ({branches.length} Eligible)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {branches.map((br, idx) => (
                <button
                  key={`${br.targetSpeciesId}_${br.customFormId ?? 'std'}_${idx}`}
                  type="button"
                  onClick={() => {
                    audio.playBlip();
                    setBranchIdx(idx);
                  }}
                  className={`rounded-lg border-2 p-2 text-left transition ${
                    branchIdx === idx
                      ? 'bg-emerald-950/60 border-emerald-400 text-white'
                      : 'bg-slate-950/70 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[11px]">{br.label}</span>
                    <span className="text-[10px] text-amber-300">{br.requirement}</span>
                  </div>
                  {br.bonusDesc && <div className="text-[10px] text-slate-400 mt-0.5">{br.bonusDesc}</div>}
                </button>
              ))}
            </div>
          </div>
        )}

        {evolved && (
          <div className="bg-slate-950/80 border border-emerald-500/40 rounded-lg p-2.5 space-y-1.5">
            <div className="font-pixel text-[11px] text-emerald-300">
              Congratulations! {fromSp.name} evolved into {toSp.name}!
            </div>
            <div className="grid grid-cols-3 gap-1 text-[10px] font-mono text-slate-300">
              {(['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const).map((k) => {
                const d = statDelta(k);
                return (
                  <div key={k} className="bg-slate-900 rounded px-1.5 py-0.5 flex items-center justify-between">
                    <span className="uppercase text-slate-400">{k}</span>
                    <span className={d > 0 ? 'text-emerald-300' : d < 0 ? 'text-rose-300' : 'text-slate-400'}>
                      {d > 0 ? `+${d}` : d}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!evolved ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                audio.playCancel();
                onCancelEvolve();
              }}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded font-pixel text-xs text-slate-300"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleTrigger}
              className="pixel-btn bg-gradient-to-r from-amber-500 to-emerald-400 hover:brightness-110 border-2 border-amber-200 rounded font-pixel text-xs text-slate-950"
            >
              Evolve!
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleContinue}
            className="pixel-btn w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-cyan-400 hover:brightness-110 border-2 border-emerald-200 rounded font-pixel text-xs text-slate-950"
          >
            <CheckCircle2 className="w-4 h-4" />
            Continue
          </button>
        )}
      </div>
    </div>
  );
};

interface PartyReplacementModalProps {
  caughtPokemon: PokemonInstance;
  party: PokemonInstance[];
  activePartyIndex: number;
  onReplace: (replaceIndex: number) => void;
  onDecline: () => void;
}

export const PartyReplacementModal: React.FC<PartyReplacementModalProps> = ({
  caughtPokemon,
  party,
  activePartyIndex,
  onReplace,
  onDecline,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const caughtSp = getSpecies(caughtPokemon.speciesId);
  const caughtTypes = getEffectiveTypes(caughtPokemon);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Party Full — Choose Replacement"
    >
      <div className="w-full max-w-lg bg-slate-900 pixel-panel rounded-xl p-4 space-y-3 max-h-[92dvh] overflow-y-auto">
        <div className="border-b border-slate-700 pb-2.5">
          <div className="font-pixel text-[11px] text-amber-300 uppercase">Party Full (6/6)</div>
          <h2 className="font-pixel text-sm text-white mt-0.5">
            Replace a Party Member with {caughtSp.name}?
          </h2>
        </div>

        {/* Newly Caught Pokémon Card */}
        <div className="bg-emerald-950/50 border-2 border-emerald-400/70 rounded-lg p-3 flex items-center gap-3">
          <SpriteImage
            speciesId={caughtPokemon.speciesId}
            variant="icon"
            shiny={caughtPokemon.shiny}
            shinyTier={caughtPokemon.shinyTier}
            customFormId={caughtPokemon.customFormId}
            className="w-16 h-16 shrink-0"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-pixel text-xs text-emerald-200">{caughtSp.name}</span>
              <span className="font-pixel text-[10px] text-amber-300">Lv.{caughtPokemon.level}</span>
              {caughtPokemon.shiny && <span className="font-pixel text-[10px] text-amber-300">★</span>}
              {caughtTypes.map((t) => (
                <TypeBadge key={t} type={t} />
              ))}
            </div>
            <div className="text-[10px] font-mono text-slate-300 flex flex-wrap gap-2">
              <span>HP {caughtPokemon.maxHp}</span>
              <span>ATK {caughtPokemon.stats.atk}</span>
              <span>SPA {caughtPokemon.stats.spa}</span>
              <span>SPE {caughtPokemon.stats.spe}</span>
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              Moves: {caughtPokemon.moves.map((m) => getMove(m.moveId).name).join(', ')}
            </div>
          </div>
        </div>

        <div className="font-pixel text-[10px] text-slate-400 uppercase">
          Select a party member to replace (its held items will be preserved on the newcomer):
        </div>

        {/* Current 6 Party Members */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {party.map((mon, idx) => {
            const sp = getSpecies(mon.speciesId);
            const isSelected = selectedIdx === idx;
            const isLead = idx === activePartyIndex;
            return (
              <button
                key={mon.uid}
                type="button"
                onClick={() => {
                  audio.playBlip();
                  setSelectedIdx(idx);
                }}
                className={`pixel-btn text-left p-2 rounded-lg border-2 flex items-center gap-2 transition ${
                  isSelected
                    ? 'bg-amber-950/60 border-amber-400 ring-2 ring-amber-300/50'
                    : 'bg-slate-800/90 border-slate-700 hover:border-slate-500'
                }`}
              >
                <SpriteImage
                  speciesId={mon.speciesId}
                  variant="icon"
                  shiny={mon.shiny}
                  shinyTier={mon.shinyTier}
                  customFormId={mon.customFormId}
                  className="w-11 h-11 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="font-pixel text-[11px] text-white truncate">{sp.name}</span>
                    {isLead && (
                      <span className="px-1 py-0.5 bg-sky-600 text-white font-pixel text-[7px] rounded-sm shrink-0">
                        LEAD
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-300 font-mono">
                    Lv.{mon.level} · HP {mon.hp}/{mon.maxHp}
                  </div>
                  {mon.heldItems.length > 0 && (
                    <div className="text-[9px] text-amber-300 truncate">
                      {mon.heldItems.reduce((s, h) => s + h.count, 0)} held item(s)
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              audio.playCancel();
              onDecline();
            }}
            className="pixel-btn flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded font-pixel text-xs text-slate-300"
          >
            <XCircle className="w-4 h-4" />
            Release {caughtSp.name}
          </button>
          <button
            type="button"
            disabled={selectedIdx === null}
            onClick={() => {
              if (selectedIdx === null) return;
              audio.playConfirm();
              onReplace(selectedIdx);
            }}
            className="pixel-btn flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-500 to-emerald-400 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed border-2 border-amber-200 rounded font-pixel text-xs text-slate-950"
          >
            <RefreshCw className="w-4 h-4" />
            {selectedIdx !== null
              ? `Replace ${getSpecies(party[selectedIdx].speciesId).name}`
              : 'Select a Member'}
          </button>
        </div>
      </div>
    </div>
  );
};
