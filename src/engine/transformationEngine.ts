import { ActiveTransformation, BattleEvent, PokemonInstance, RunState, TransformationType } from '../types/pokemon';
import {
  GMAX_SPECIES,
  MEGA_SPECIES,
  PRIMAL_SPECIES,
  SPECIES_BATTLE_FORMS,
  ULTRA_BURST_SPECIES,
} from '../data/transformations';
import { getSpecies } from '../data/species';
import { CURATED_ECHO_CHALLENGES } from '../data/exceptionalCreatures';
import { TYPE_COLORS } from '../data/typesChart';
import { getEffectiveTypes } from './stats';
import { getDisplayName } from './pokemonFactory';

/** Return all transformation types currently eligible for `mon` in `state` (enforcing unlocks, encounter state & anti-stacking!) */
export function getAvailableTransformations(
  state: RunState,
  mon: PokemonInstance
): TransformationType[] {
  if (!mon || mon.hp <= 0) return [];
  // Strict anti-stacking: max 1 major transformation per battle, and no stacking on an already transformed mon
  if (state.transformUsedThisBattle || mon.activeTransform) return [];
  // Curated Echo Challenge restriction enforcement (HYP-207): reject all transforms when noTransforms is active
  if (state.curatedChallengeId) {
    const ch = CURATED_ECHO_CHALLENGES.find((c) => c.id === state.curatedChallengeId);
    if (ch?.restrictions.noTransforms) return [];
  }
  // Require an active living enemy in the encounter
  const activeEnemy = state.encounter?.enemies?.[state.encounter.activeEnemyIndex];
  if (!activeEnemy || activeEnemy.hp <= 0) return [];

  const unlocked = new Set(state.unlockedTransforms ?? []);
  const available: TransformationType[] = [];

  if (SPECIES_BATTLE_FORMS[mon.speciesId]) {
    available.push('species_form');
  }
  if (unlocked.has('primal') && PRIMAL_SPECIES[mon.speciesId]) {
    available.push('primal');
  }
  if (unlocked.has('ultra_burst') && ULTRA_BURST_SPECIES[mon.speciesId]) {
    available.push('ultra_burst');
  }
  if (unlocked.has('mega') && MEGA_SPECIES[mon.speciesId]) {
    available.push('mega');
  }
  if (unlocked.has('gigantamax') && GMAX_SPECIES[mon.speciesId]) {
    available.push('gigantamax');
  } else if (unlocked.has('dynamax')) {
    available.push('dynamax');
  }
  if (unlocked.has('tera')) {
    available.push('tera');
  }
  if (unlocked.has('z_move') && !mon.hasUsedZMove) {
    available.push('z_move');
  }
  if (mon.bondTransformUnlocked) {
    available.push('bond_surge');
  }

  return available;
}

/** Authoritative single-source-of-truth eligibility check shared by UI visibility and engine validation */
export function canActivateTransformation(
  state: RunState,
  mon: PokemonInstance,
  type: TransformationType
): boolean {
  return getAvailableTransformations(state, mon).includes(type);
}

/** Activate a transformation on `mon` during battle and emit a TRANSFORM BattleEvent */
export function activateTransformation(
  state: RunState,
  mon: PokemonInstance,
  type: TransformationType,
  side: 'player' | 'enemy' = 'player'
): { ok: boolean; events: BattleEvent[] } {
  if (side === 'player' && !canActivateTransformation(state, mon, type)) {
    return { ok: false, events: [] };
  }

  const sp = getSpecies(mon.speciesId);
  let active: ActiveTransformation | null = null;

  switch (type) {
    case 'mega': {
      const m = MEGA_SPECIES[mon.speciesId];
      if (!m) return { ok: false, events: [] };
      active = {
        type: 'mega',
        formName: m.formName,
        statMults: m.statMults,
        overrideTypes: m.types,
        auraColor: m.auraColor,
        spriteFilter: m.spriteFilter,
      };
      break;
    }
    case 'primal': {
      const p = PRIMAL_SPECIES[mon.speciesId];
      if (!p) return { ok: false, events: [] };
      active = {
        type: 'primal',
        formName: p.formName,
        statMults: p.statMults,
        overrideTypes: p.types,
        auraColor: p.auraColor,
        spriteFilter: p.spriteFilter,
      };
      break;
    }
    case 'ultra_burst': {
      const u = ULTRA_BURST_SPECIES[mon.speciesId];
      if (!u) return { ok: false, events: [] };
      active = {
        type: 'ultra_burst',
        formName: u.formName,
        statMults: u.statMults,
        overrideTypes: u.types,
        auraColor: u.auraColor,
        spriteFilter: u.spriteFilter,
      };
      break;
    }
    case 'species_form': {
      const sf = SPECIES_BATTLE_FORMS[mon.speciesId];
      if (!sf) return { ok: false, events: [] };
      active = {
        type: 'species_form',
        formName: sf.formName,
        statMults: sf.statMults,
        overrideTypes: sf.types,
        auraColor: sf.auraColor,
        spriteFilter: sf.spriteFilter,
      };
      break;
    }
    case 'gigantamax': {
      const gName = GMAX_SPECIES[mon.speciesId] ?? `G-Max ${sp.name}`;
      const hpBoost = Math.floor(mon.maxHp * 0.55);
      mon.maxHp += hpBoost;
      mon.hp += hpBoost;
      active = {
        type: 'gigantamax',
        formName: gName,
        turnsRemaining: 3,
        statMults: { atk: 1.25, spa: 1.25 },
        auraColor: '#f43f5e',
        spriteFilter: 'saturate(1.7) contrast(1.18) drop-shadow(0 0 12px rgba(244,63,94,0.95))',
      };
      break;
    }
    case 'dynamax': {
      const hpBoost = Math.floor(mon.maxHp * 0.45);
      mon.maxHp += hpBoost;
      mon.hp += hpBoost;
      active = {
        type: 'dynamax',
        formName: `Dynamax ${sp.name}`,
        turnsRemaining: 3,
        statMults: { atk: 1.18, spa: 1.18 },
        auraColor: '#ef4444',
        spriteFilter: 'saturate(1.5) contrast(1.15) drop-shadow(0 0 10px rgba(239,68,68,0.9))',
      };
      break;
    }
    case 'tera': {
      const teraType = mon.teraType ?? getEffectiveTypes(mon)[0];
      const teraHex = TYPE_COLORS[teraType]?.hex ?? '#22d3ee';
      active = {
        type: 'tera',
        formName: `Tera-${teraType.toUpperCase()} ${sp.name}`,
        teraType,
        overrideTypes: [teraType],
        statMults: { atk: 1.12, spa: 1.12 },
        auraColor: teraHex,
        spriteFilter: `brightness(1.18) saturate(1.65) drop-shadow(0 0 12px ${teraHex})`,
      };
      break;
    }
    case 'z_move': {
      mon.hasUsedZMove = true;
      active = {
        type: 'z_move',
        formName: `Z-Power ${sp.name}`,
        turnsRemaining: 1, // Supercharges this turn's move by 1.85x!
        statMults: { atk: 1.65, spa: 1.65 },
        auraColor: '#facc15',
        spriteFilter: 'brightness(1.22) saturate(1.8) drop-shadow(0 0 14px rgba(250,204,21,0.95))',
      };
      break;
    }
    case 'bond_surge': {
      active = {
        type: 'bond_surge',
        formName: `Bond-Awakened ${sp.name}`,
        statMults: { atk: 1.18, spa: 1.18, spe: 1.15, def: 1.1, spd: 1.1 },
        auraColor: '#38bdf8',
        spriteFilter: 'brightness(1.16) saturate(1.55) drop-shadow(0 0 14px rgba(56,189,248,0.95))',
      };
      break;
    }
  }

  if (!active) return { ok: false, events: [] };
  mon.activeTransform = active;
  if (side === 'player') {
    state.transformUsedThisBattle = true;
  }

  const events: BattleEvent[] = [
    {
      type: 'TRANSFORM',
      side,
      pokemonUid: mon.uid,
      transformType: type,
      formName: active.formName,
      auraColor: active.auraColor,
    },
    {
      type: 'MESSAGE',
      text: `${getDisplayName(mon)} unleashed ${active.formName}!`,
    },
  ];
  return { ok: true, events };
}

/** Tick temporary transformations (Dynamax/G-Max 3 turns, Z-Move 1 turn) at end of turn */
export function tickBattleTransformation(mon: PokemonInstance, events: BattleEvent[]): void {
  if (!mon.activeTransform || mon.activeTransform.turnsRemaining === undefined) return;
  mon.activeTransform.turnsRemaining -= 1;
  if (mon.activeTransform.turnsRemaining <= 0) {
    const prevName = mon.activeTransform.formName;
    if (mon.activeTransform.type === 'dynamax' || mon.activeTransform.type === 'gigantamax') {
      const ratio = mon.hp / Math.max(1, mon.maxHp);
      mon.maxHp = mon.stats.hp;
      mon.hp = Math.max(1, Math.min(mon.maxHp, Math.round(mon.maxHp * ratio)));
    }
    mon.activeTransform = undefined;
    events.push({ type: 'MESSAGE', text: `${prevName} returned to normal!` });
  }
}

/** Revert an active transformation when a Pokémon faints so sprite & maxHp stay clean */
export function revertTransformationOnFaint(mon: PokemonInstance): void {
  if (!mon.activeTransform) return;
  if (mon.activeTransform.type === 'dynamax' || mon.activeTransform.type === 'gigantamax') {
    mon.maxHp = mon.stats.hp;
  }
  mon.activeTransform = undefined;
}

/** Clear all battle-only transformations when a battle ends */
export function clearBattleTransformations(state: RunState): void {
  state.transformUsedThisBattle = false;
  for (const mon of state.party) {
    if (mon.activeTransform) {
      if (mon.activeTransform.type === 'dynamax' || mon.activeTransform.type === 'gigantamax') {
        const ratio = mon.hp / Math.max(1, mon.maxHp);
        mon.maxHp = mon.stats.hp;
        mon.hp = mon.hp > 0 ? Math.max(1, Math.min(mon.maxHp, Math.round(mon.maxHp * ratio))) : 0;
      }
      mon.activeTransform = undefined;
    }
    mon.hasUsedZMove = false;
  }
}
