import { BaseStats, PokemonInstance, PokemonType, RunState, ShinyTier } from '../types/pokemon';
import { getSpecies } from '../data/species';
import { getMove } from '../data/moves';
import { calculateStats, getEffectiveTypes } from './stats';
import { recalculatePokemonStats } from './pokemonFactory';

/** Generate an iconic PokéRogue/Infinite-Fusion style portmanteau name */
export function buildFusedName(primaryName: string, secondaryName: string): string {
  const p = primaryName.replace(/[^A-Za-z]/g, '');
  const s = secondaryName.replace(/[^A-Za-z]/g, '');
  const pCut = Math.max(2, Math.ceil(p.length * 0.52));
  const sCut = Math.max(2, Math.floor(s.length * 0.45));
  const head = p.slice(0, pCut);
  const tail = s.slice(sCut).toLowerCase();
  const combined = head + tail;
  return combined.length >= 4 ? combined : `${p.slice(0, 3)}${s.slice(-3).toLowerCase()}`;
}

/** Compute balanced fused base stats (50/50 weighted average + 4% synergy, prevents runaway power creep) */
export function computeFusedBaseStats(primarySpeciesId: number, secondarySpeciesId: number): BaseStats {
  const a = getSpecies(primarySpeciesId).baseStats;
  const b = getSpecies(secondarySpeciesId).baseStats;
  const blend = (x: number, y: number) => Math.min(220, Math.round(((x + y) / 2) * 1.04));
  return {
    hp: blend(a.hp, b.hp),
    atk: blend(a.atk, b.atk),
    def: blend(a.def, b.def),
    spa: blend(a.spa, b.spa),
    spd: blend(a.spd, b.spd),
    spe: blend(a.spe, b.spe),
  };
}

export function previewFusion(primary: PokemonInstance, secondary: PokemonInstance): {
  fusedName: string;
  types: PokemonType[];
  baseStats: BaseStats;
  shinyTier: ShinyTier;
  abilities: string[];
} {
  const pSp = getSpecies(primary.speciesId);
  const sSp = getSpecies(secondary.speciesId);
  const pTypes = getEffectiveTypes(primary);
  const sTypes = getEffectiveTypes(secondary);
  const t1 = pTypes[0];
  const t2 = sTypes[sTypes.length - 1];
  const types: PokemonType[] = t1 === t2 ? [t1] : [t1, t2];

  const shinyTier = Math.max(
    primary.shinyTier ?? (primary.shiny ? 1 : 0),
    secondary.shinyTier ?? (secondary.shiny ? 1 : 0)
  ) as ShinyTier;

  return {
    fusedName: buildFusedName(pSp.name, sSp.name),
    types,
    baseStats: computeFusedBaseStats(primary.speciesId, secondary.speciesId),
    shinyTier,
    abilities: Array.from(new Set([primary.abilityId, secondary.abilityId])),
  };
}

/** Fuse two party Pokémon (consumes 1 DNA Splicer, removes secondary from party, merges into primary) */
export function fusePartyPokemon(
  state: RunState,
  primaryIdx: number,
  secondaryIdx: number,
  requireSplicer = true
): { ok: boolean; message: string } {
  if (primaryIdx === secondaryIdx) return { ok: false, message: 'Select two different Pokémon!' };
  const primary = state.party[primaryIdx];
  const secondary = state.party[secondaryIdx];
  if (!primary || !secondary) return { ok: false, message: 'Invalid party slot.' };
  if (primary.fusion || secondary.fusion) {
    return { ok: false, message: 'Already-fused Pokémon cannot be fused again!' };
  }
  if (state.party.length < 2) return { ok: false, message: 'Need at least 2 Pokémon to fuse.' };
  if (requireSplicer && (state.dnaSplicers ?? 0) <= 0) {
    return { ok: false, message: 'You need a DNA Splicer to fuse Pokémon!' };
  }

  const prev = previewFusion(primary, secondary);
  const sSp = getSpecies(secondary.speciesId);

  // Merge top 4 moves across both parents (2 from primary + 2 from secondary, deduplicated)
  const mergedMoveIds: string[] = [];
  const pMoveIds = primary.moves.map((m) => m.moveId);
  const sMoveIds = secondary.moves.map((m) => m.moveId);
  for (const m of [...pMoveIds.slice(0, 2), ...sMoveIds.slice(0, 2), ...pMoveIds, ...sMoveIds]) {
    if (!mergedMoveIds.includes(m)) mergedMoveIds.push(m);
    if (mergedMoveIds.length >= 4) break;
  }

  primary.fusion = {
    secondarySpeciesId: secondary.speciesId,
    secondaryName: sSp.name,
    secondaryShiny: secondary.shiny,
    secondaryShinyTier: secondary.shinyTier,
    secondaryCustomFormId: secondary.customFormId,
    secondaryAbilityId: secondary.abilityId,
    secondaryTypes: getEffectiveTypes(secondary),
    fusedName: prev.fusedName,
    originalPrimaryMoves: pMoveIds,
    originalSecondaryMoves: sMoveIds,
  };

  primary.nickname = prev.fusedName;
  primary.typeOverrides = prev.types;
  primary.shiny = prev.shinyTier > 0;
  primary.shinyTier = prev.shinyTier;
  if (!primary.customFormId && secondary.customFormId) {
    primary.customFormId = secondary.customFormId;
  }

  // Merge held items/enchantments from secondary into primary (respecting stack limits)
  for (const h of secondary.heldItems) {
    const existing = primary.heldItems.find((x) => x.itemId === h.itemId);
    if (existing) existing.count = Math.min(5, existing.count + h.count);
    else primary.heldItems.push({ ...h });
  }

  primary.moves = mergedMoveIds.map((id) => {
    const def = getMove(id);
    return { moveId: def.id, pp: def.pp, maxPp: def.pp };
  });

  // Recalculate fused stats using blended base stats
  const fusedStats = calculateStats(
    prev.baseStats,
    primary.ivs,
    primary.level,
    primary.natureId,
    primary.customFormId,
    primary.statMultipliers
  );
  primary.stats = fusedStats;
  primary.maxHp = fusedStats.hp;
  primary.hp = Math.min(primary.maxHp, Math.max(primary.hp, Math.floor(primary.maxHp * 0.85)));

  // Remove secondary from party & adjust activePartyIndex
  state.party.splice(secondaryIdx, 1);
  if (state.activePartyIndex >= state.party.length) {
    state.activePartyIndex = 0;
  }

  if (requireSplicer) {
    state.dnaSplicers = Math.max(0, (state.dnaSplicers ?? 0) - 1);
  }

  return { ok: true, message: `Fused into ${prev.fusedName} (${prev.types.join('/').toUpperCase()})!` };
}

/** Balanced Unfusion: separates a fused Pokémon cleanly back to its primary form (restores original typing & stats) */
export function unfusePartyPokemon(state: RunState, partyIdx: number): { ok: boolean; message: string } {
  const mon = state.party[partyIdx];
  if (!mon || !mon.fusion) return { ok: false, message: 'This Pokémon is not fused.' };

  const sp = getSpecies(mon.speciesId);
  const origMoves = mon.fusion.originalPrimaryMoves;
  mon.fusion = undefined;
  mon.nickname = undefined;
  mon.typeOverrides = undefined;

  if (origMoves.length > 0) {
    mon.moves = origMoves.slice(0, 4).map((id) => {
      const def = getMove(id);
      return { moveId: def.id, pp: def.pp, maxPp: def.pp };
    });
  }

  recalculatePokemonStats(mon);
  return { ok: true, message: `Unfused cleanly back into ${sp.name}!` };
}
