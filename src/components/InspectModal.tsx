import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles, Shield } from 'lucide-react';
import { MoveDef, PokemonInstance } from '../types/pokemon';
import { getSpecies } from '../data/species';
import { getAbility } from '../data/abilities';
import { NATURES } from '../data/natures';
import { getItem } from '../data/items';
import { getMove } from '../data/moves';
import { getCustomForm } from '../data/customForms';
import { getEffectiveTypes } from '../engine/stats';
import { explainPokemonInteractionsStructured } from '../engine/qolAndPresets';
import { EXCEPTIONAL_TRAITS } from '../data/exceptionalCreatures';
import { getEffectivenessLabel, getTypeEffectiveness, TYPE_COLORS } from '../data/typesChart';
import { SpriteImage } from './SpriteImage';
import { TypeBadge } from './TypeBadge';
import { RarityBadge } from './ui/VisualPrimitives';

interface PokemonInspectProps {
  pokemon: PokemonInstance;
  label?: string;
  onClose: () => void;
}

export const PokemonInspectModal: React.FC<PokemonInspectProps> = ({ pokemon, label, onClose }) => {
  const sp = getSpecies(pokemon.speciesId);
  const form = getCustomForm(pokemon.customFormId);
  const effectiveTypes = getEffectiveTypes(pokemon);
  const ability = getAbility(pokemon.abilityId);
  const passive = getAbility(sp.passiveAbility);
  const nature = NATURES[pokemon.natureId];
  const isEnemy = Boolean(label && label.toLowerCase().includes('enemy'));
  const interactions = explainPokemonInteractionsStructured(pokemon, { isEnemy });
  const traitDef = pokemon.exceptionalTrait ? EXCEPTIONAL_TRAITS[pokemon.exceptionalTrait] : null;

  const stageEntries = Object.entries(pokemon.statStages).filter(([, v]) => v !== 0);
  const primaryTypeHex = TYPE_COLORS[effectiveTypes[0]]?.hex ?? '#38bdf8';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const statRows: Array<{ key: 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe'; label: string; value: number; color: string }> = [
    { key: 'hp', label: 'HP', value: pokemon.maxHp, color: 'bg-emerald-400' },
    { key: 'atk', label: 'ATK', value: pokemon.stats.atk, color: 'bg-rose-400' },
    { key: 'def', label: 'DEF', value: pokemon.stats.def, color: 'bg-amber-400' },
    { key: 'spa', label: 'SPA', value: pokemon.stats.spa, color: 'bg-fuchsia-400' },
    { key: 'spd', label: 'SPD', value: pokemon.stats.spd, color: 'bg-teal-400' },
    { key: 'spe', label: 'SPE', value: pokemon.stats.spe, color: 'bg-sky-400' },
  ];
  const maxStatRef = Math.max(120, ...statRows.map((s) => s.value));

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${sp.name}`}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-md max-h-[88dvh] overflow-y-auto rpg-window rounded-2xl p-4 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-700 pb-2.5">
          <div className="flex items-center gap-3">
            <div
              className="relative w-18 h-18 rounded-xl border-2 border-slate-600 flex items-center justify-center overflow-hidden shrink-0"
              style={{
                background: `radial-gradient(circle at 50% 45%, ${primaryTypeHex}38 0%, #0f172a 78%)`,
              }}
            >
              <SpriteImage
                speciesId={pokemon.speciesId}
                shiny={pokemon.shiny}
                shinyTier={pokemon.shinyTier}
                customFormId={pokemon.customFormId}
                activeTransform={pokemon.activeTransform}
                fusion={pokemon.fusion}
                className="w-16 h-16"
              />
            </div>
            <div>
              {label && <div className="text-[10px] font-pixel text-amber-400 uppercase">{label}</div>}
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-pixel text-base text-white">{form ? `${form.name} ${sp.name}` : sp.name}</h3>
                {pokemon.shiny && <Sparkles className="w-4 h-4 text-amber-300" />}
                <span className="text-xs font-pixel text-slate-400">Lv.{pokemon.level}</span>
              </div>
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                {form && (
                  <span className={`px-1.5 py-0.5 text-[9px] font-pixel rounded-sm border ${form.badgeClass}`}>
                    {form.badgeText}
                  </span>
                )}
                {effectiveTypes.map((t) => (
                  <TypeBadge key={t} type={t} />
                ))}
                {pokemon.status && (
                  <span className="px-1.5 py-0.5 text-[9px] font-pixel bg-rose-600 text-white rounded-sm">
                    {pokemon.status}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
            aria-label="Close inspect"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visual Stat Breakdown with Nature Indicators (Issue #127) */}
        <div className="space-y-1.5 bg-slate-950/75 p-2.5 rounded-lg border border-slate-800">
          <div className="flex items-center justify-between text-[10px] font-pixel text-slate-400">
            <span>COMBAT STATS</span>
            <span className="text-emerald-300">
              HP {pokemon.hp}/{pokemon.maxHp}
            </span>
          </div>
          {statRows.map((row) => {
            const isUp = nature?.up === row.key;
            const isDown = nature?.down === row.key;
            const pct = Math.max(8, Math.min(100, Math.round((row.value / maxStatRef) * 100)));
            return (
              <div key={row.key} className="flex items-center gap-2 text-[11px]">
                <span className="w-11 font-pixel text-[9px] text-slate-300 flex items-center gap-0.5 shrink-0">
                  {row.label}
                  {isUp && <span className="text-emerald-400" title="Boosted by Nature">▲</span>}
                  {isDown && <span className="text-rose-400" title="Reduced by Nature">▼</span>}
                </span>
                <div className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                  <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                </div>
                <span className="w-9 text-right font-mono font-bold text-slate-100 tabular-nums shrink-0">
                  {row.value}
                </span>
              </div>
            );
          })}
        </div>

        {/* Active Stat Stages */}
        {stageEntries.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {stageEntries.map(([k, v]) => (
              <span
                key={k}
                className={`px-2 py-0.5 rounded text-[11px] font-pixel border ${
                  v > 0
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                    : 'bg-rose-950 text-rose-300 border-rose-500/60'
                }`}
              >
                {k.toUpperCase()} {v > 0 ? `+${v}` : v}
              </span>
            ))}
          </div>
        )}

        {/* Boss Shields */}
        {pokemon.isBoss && pokemon.bossMaxShields && (
          <div className="flex items-center gap-2 text-xs bg-rose-950/60 border border-rose-500/40 rounded px-2.5 py-1.5 text-rose-200">
            <Shield className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              Boss Shields: <strong>{pokemon.bossShields ?? 0} / {pokemon.bossMaxShields}</strong> remaining
            </span>
          </div>
        )}

        {/* Fusion Lineage Details */}
        {pokemon.fusion && (
          <div className="bg-indigo-950/60 border border-fuchsia-400/60 rounded p-2 text-xs text-fuchsia-100 flex items-center justify-between gap-2">
            <div>
              <div className="font-pixel text-[11px] text-fuchsia-300">
                DNA Fusion: {pokemon.fusion.fusedName}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {sp.name} + {pokemon.fusion.secondaryName} · Inherited Ability: <strong>{getAbility(pokemon.fusion.secondaryAbilityId).name}</strong>
              </div>
            </div>
            <SpriteImage speciesId={pokemon.fusion.secondarySpeciesId} variant="icon" className="w-9 h-9 shrink-0" />
          </div>
        )}

        {/* Active Transformation Details */}
        {pokemon.activeTransform && (
          <div className="bg-cyan-950/60 border border-cyan-400/60 rounded p-2 text-xs text-cyan-100">
            <div className="font-pixel text-[11px] text-cyan-300">
              Active Transformation: {pokemon.activeTransform.formName}
            </div>
            {pokemon.activeTransform.turnsRemaining !== undefined && (
              <div className="text-[11px] text-slate-300">
                Turns remaining: {pokemon.activeTransform.turnsRemaining}
              </div>
            )}
          </div>
        )}

        {/* Custom Form Bonus Details */}
        {form && (
          <div className="bg-fuchsia-950/40 border border-fuchsia-500/40 rounded p-2 text-xs text-fuchsia-100">
            <div className="font-pixel text-[11px] text-amber-300">Custom Variant Form: {form.name}</div>
            <p className="text-slate-300 mt-0.5">{form.description}</p>
          </div>
        )}

        {/* Ability, Passive & Nature */}
        <div className="space-y-1.5 text-xs">
          <div className="bg-slate-800/70 rounded p-2 border border-slate-700/70">
            <div className="flex justify-between">
              <span className="font-pixel text-amber-300">Ability: {ability.name}</span>
              <span className="text-slate-400">Nature: <strong className="text-slate-200">{nature?.name ?? pokemon.natureId}</strong></span>
            </div>
            <p className="text-slate-300 mt-1">{ability.description}</p>
          </div>

          {pokemon.passiveUnlocked && (
            <div className="bg-fuchsia-950/40 rounded p-2 border border-fuchsia-500/40">
              <div className="font-pixel text-fuchsia-300">Passive: {passive.name}</div>
              <p className="text-slate-300 mt-0.5">{passive.description}</p>
            </div>
          )}
        </div>

        {/* Held Items */}
        <div>
          <div className="text-[11px] font-pixel text-slate-400 uppercase mb-1">Held Items</div>
          {pokemon.heldItems.length === 0 ? (
            <div className="text-xs text-slate-500 italic">No held items equipped.</div>
          ) : (
            <div className="space-y-1">
              {pokemon.heldItems.map((h) => {
                const it = getItem(h.itemId);
                return (
                  <div key={h.itemId} className="flex items-center justify-between gap-2 bg-slate-800/75 px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{it.icon}</span>
                        <span className="font-semibold text-white">{it.name}</span>
                        <RarityBadge rarity={it.rarity} compact />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{it.description}</div>
                    </div>
                    <span className="font-pixel text-amber-300 ml-2 shrink-0">x{h.count}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Item, Ability & Synergy Interaction Breakdown (HYP-192) */}
        <div className="bg-slate-950/70 border border-indigo-500/40 rounded p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-pixel text-indigo-300 uppercase">Active Rules &amp; Interactions</span>
            {traitDef && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-pixel bg-amber-950 border border-amber-400 text-amber-200">
                {traitDef.icon} {traitDef.label}
              </span>
            )}
          </div>
          {pokemon.bondPoints !== undefined && !isEnemy && (
            <div className="text-[11px] text-sky-300 flex items-center justify-between bg-sky-950/40 border border-sky-500/30 rounded px-2 py-1">
              <span>Run Bond: {pokemon.bondPoints}/100</span>
              <span className="font-pixel text-[9px] text-sky-200">
                {pokemon.bondTransformUnlocked ? '💠 BOND SURGE READY' : 'Reach 100 for Bond Surge'}
              </span>
            </div>
          )}
          <div className="space-y-1">
            {interactions.map((item, idx) => (
              <div
                key={`${item.category}_${idx}`}
                className={`text-[11px] px-2 py-1 rounded border ${
                  item.active
                    ? 'bg-slate-900/80 border-emerald-500/30 text-slate-200'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">
                    <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${item.active ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                    {item.title}
                  </span>
                  {item.stackInfo && (
                    <span className="font-pixel text-[9px] text-amber-300 shrink-0">{item.stackInfo}</span>
                  )}
                </div>
                <div className="text-[10px] text-slate-300 mt-0.5">{item.detail}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Known Moves */}
        <div>
          <div className="text-[11px] font-pixel text-slate-400 uppercase mb-1">Moves</div>
          <div className="grid grid-cols-2 gap-1.5">
            {pokemon.moves.map((m) => {
              const def = getMove(m.moveId);
              return (
                <div key={m.moveId} className="bg-slate-800/60 border border-slate-700 rounded p-1.5 text-xs">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-white truncate">{def.name}</span>
                    <TypeBadge type={def.type} />
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 flex justify-between">
                    <span>{def.category.toUpperCase()} {def.power > 0 ? `PWR ${def.power}` : 'STATUS'}</span>
                    <span>PP {m.pp}/{m.maxPp}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

interface MoveInspectProps {
  move: MoveDef;
  pp: number;
  maxPp: number;
  defenderTypes?: PokemonInstance['speciesId'];
  onClose: () => void;
}

export const MoveInspectModal: React.FC<MoveInspectProps> = ({
  move,
  pp,
  maxPp,
  defenderTypes,
  onClose,
}) => {
  const defSp = defenderTypes ? getSpecies(defenderTypes) : null;
  const eff =
    defSp && move.category !== 'status' ? getTypeEffectiveness(move.type, defSp.types) : null;
  const effBadge = eff !== null ? getEffectivenessLabel(eff) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-slate-900 pixel-panel rounded-lg p-4 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <div className="flex items-center gap-2">
            <h3 className="font-pixel text-base text-white">{move.name}</h3>
            <TypeBadge type={move.type} size="sm" />
          </div>
          <button
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950/60 p-2.5 rounded border border-slate-800">
          <div>Category: <strong className="uppercase text-sky-300">{move.category}</strong></div>
          <div>PP: <strong className="text-amber-300">{pp} / {maxPp}</strong></div>
          <div>Power: <strong>{move.power > 0 ? move.power : '—'}</strong></div>
          <div>Accuracy: <strong>{move.accuracy > 0 ? `${move.accuracy}%` : 'Always'}</strong></div>
          {move.priority ? <div className="col-span-2 text-emerald-300">Priority: +{move.priority}</div> : null}
        </div>

        {effBadge && defSp && (
          <div className={`text-xs font-pixel px-2.5 py-1.5 rounded border text-center ${effBadge.colorClass}`}>
            vs {defSp.name}: {effBadge.label}
          </div>
        )}

        <p className="text-xs text-slate-300 leading-relaxed">{move.description}</p>
      </div>
    </div>
  );
};
