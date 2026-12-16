import { RandomEventDef, EventChoiceDef, RANDOM_EVENTS, getEvent } from '../data/events';
import { RunState, ShinyTier, BattleStatKey, MoveUpgradeKind } from '../types/pokemon';
import { getItem, ITEM_LIST } from '../data/items';
import { getSpecies } from '../data/species';
import { getMove } from '../data/moves';
import { rollRandomCustomForm } from '../data/customForms';
import { applyExceptionalTrait, upgradePokemonMoveSlot } from '../data/exceptionalCreatures';
import { SeededRng } from './prng';
import { addHeldItem, applyStatStageDelta, expForLevel } from './stats';
import { applyTransformItem, ensureValidActivePartyIndex } from './runEngine';
import { clearBattleTransformations } from './transformationEngine';
import { createPokemonInstance, fullHealPokemon, recalculatePokemonStats } from './pokemonFactory';

const ENCHANT_ITEMS = ITEM_LIST.filter((i) => i.category === 'enchant');
const LEGENDARY_IDS = [144, 145, 146, 150, 151, 243, 244, 245, 249, 250, 251, 380, 381, 382, 383, 384, 385, 483, 484, 487, 491, 493, 643, 644, 716, 717, 791, 792, 888, 889, 890, 1007, 1008];
const ANCIENT_GUARDIAN_IDS = [142, 248, 306, 376, 445, 483, 484, 487, 637, 884];

/** Deterministically pick an unseen event matching biome, wave gate & rarity weights */
export function selectRandomEvent(state: RunState, preferSecret = false): RandomEventDef {
  const rng = new SeededRng(state.rngState);
  const seen = new Set(state.seenEventIds ?? []);

  let candidates = RANDOM_EVENTS.filter((ev) => {
    if (seen.has(ev.id)) return false;
    if (ev.minWave && state.wave < ev.minWave) return false;
    if (ev.biomes && !ev.biomes.includes(state.biomeId)) return false;
    if (preferSecret && ev.rarity === 'common') return false;
    return true;
  });

  if (candidates.length === 0) {
    // Allow repeats only if all eligible events seen (still respecting minWave gate!)
    candidates = RANDOM_EVENTS.filter(
      (ev) => (!ev.minWave || state.wave >= ev.minWave) && (!ev.biomes || ev.biomes.includes(state.biomeId))
    );
  }

  const weighted: Array<{ ev: RandomEventDef; w: number }> = candidates.map((ev) => ({
    ev,
    w: ev.rarity === 'mythic' ? (preferSecret ? 30 : 8) : ev.rarity === 'rare' ? (preferSecret ? 40 : 25) : 55,
  }));

  const total = weighted.reduce((s, x) => s + x.w, 0);
  let r = rng.next() * total;
  let picked = weighted[0].ev;
  for (const x of weighted) {
    r -= x.w;
    if (r <= 0) {
      picked = x.ev;
      break;
    }
  }

  state.rngState = rng.state;
  state.seenEventIds = [...(state.seenEventIds ?? []), picked.id];
  return picked;
}

export function isChoiceAvailable(state: RunState, choice: EventChoiceDef): boolean {
  if (choice.requiresGold && state.gold < choice.requiresGold) return false;
  if (choice.requiresHpPercent) {
    const lead = state.party[state.activePartyIndex] ?? state.party[0];
    if (!lead || lead.hp / Math.max(1, lead.maxHp) < choice.requiresHpPercent) return false;
  }
  return true;
}

export interface EventResolutionResult {
  message: string;
  vouchersEarned?: number;
  triggeredBattle?: boolean;
}

export function resolveEventChoice(
  state: RunState,
  eventId: string,
  choiceId: string
): EventResolutionResult {
  const ev = getEvent(eventId);
  const choice = ev.choices.find((c) => c.id === choiceId) ?? ev.choices[0];
  const rng = new SeededRng(state.rngState);
  const lead = state.party[state.activePartyIndex] ?? state.party[0];

  let message = choice.resultText;
  let vouchersEarned = 0;
  let triggeredBattle = false;

  switch (choice.outcome) {
    case 'heal_party': {
      const pct = (choice.value ?? 50) / 100;
      for (const mon of state.party) {
        if (pct >= 1) {
          fullHealPokemon(mon);
        } else if (mon.hp > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.max(1, Math.floor(mon.maxHp * pct)));
          mon.status = null;
        }
      }
      break;
    }

    case 'give_gold': {
      const delta = choice.value ?? 150;
      state.gold = Math.max(0, state.gold + delta);
      if (choice.itemId && lead) {
        const it = getItem(choice.itemId);
        addHeldItem(lead, it.id, 1, it.maxStack ?? 5);
      }
      break;
    }

    case 'give_balls': {
      const ballId = choice.itemId ?? 'poke_ball';
      const qty = choice.value ?? 3;
      if (choice.requiresGold) state.gold = Math.max(0, state.gold - choice.requiresGold);
      state.bag[ballId] = (state.bag[ballId] ?? 0) + qty;
      break;
    }

    case 'give_splicer': {
      state.dnaSplicers = (state.dnaSplicers ?? 0) + 1;
      if (choice.value && lead) {
        lead.hp = Math.max(1, lead.hp - Math.floor((lead.maxHp * choice.value) / 100));
      }
      break;
    }

    case 'unlock_transform': {
      if (choice.transformType) {
        const cur = new Set(state.unlockedTransforms ?? []);
        cur.add(choice.transformType);
        if (choice.transformType === 'dynamax') cur.add('gigantamax');
        if (choice.transformType === 'primal') cur.add('ultra_burst');
        state.unlockedTransforms = Array.from(cur);
      }
      break;
    }

    case 'give_random_enchant': {
      const picked = rng.pick(ENCHANT_ITEMS);
      if (lead) addHeldItem(lead, picked.id, 1, picked.maxStack ?? 5);
      message = `${choice.resultText} (${picked.icon} ${picked.name} equipped on ${getSpecies(lead.speciesId).name}!)`;
      break;
    }

    case 'sacrifice_hp_for_enchant': {
      const pct = (choice.value ?? 25) / 100;
      if (lead) {
        lead.hp = Math.max(1, lead.hp - Math.floor(lead.maxHp * pct));
        const enchant = choice.itemId ? getItem(choice.itemId) : rng.pick(ENCHANT_ITEMS);
        addHeldItem(lead, enchant.id, 1, enchant.maxStack ?? 5);
        message = `${choice.resultText} (${enchant.icon} ${enchant.name} equipped!)`;
      }
      break;
    }

    case 'spend_gold_for_item': {
      const cost = choice.value ?? 200;
      state.gold = Math.max(0, state.gold - cost);
      if (choice.itemId && lead) {
        const it = getItem(choice.itemId);
        if (it.category === 'transform') {
          const res = applyTransformItem(state, it.id, lead);
          message = res.message;
        } else {
          addHeldItem(lead, it.id, 1, it.maxStack ?? 5);
        }
      }
      break;
    }

    case 'give_item': {
      if (choice.itemId && lead) {
        const it = getItem(choice.itemId);
        if (it.category === 'transform') {
          const res = applyTransformItem(state, it.id, lead);
          message = res.message;
        } else {
          addHeldItem(lead, it.id, 1, it.maxStack ?? 5);
        }
      }
      break;
    }

    case 'trigger_custom_form': {
      if (lead) {
        const form = rollRandomCustomForm(rng);
        lead.customFormId = form.id;
        recalculatePokemonStats(lead);
        message = `${getSpecies(lead.speciesId).name} awakened as ${form.name} ${getSpecies(lead.speciesId).name}!`;
      }
      break;
    }

    case 'shiny_upgrade': {
      if (lead) {
        const cur = lead.shinyTier ?? (lead.shiny ? 1 : 0);
        const next = Math.min(3, cur + 1) as ShinyTier;
        lead.shiny = true;
        lead.shinyTier = next;
        message = `${getSpecies(lead.speciesId).name} ascended to Shiny Tier ${'★'.repeat(next)}!`;
      }
      break;
    }

    case 'boost_party_stats': {
      if (choice.value) state.gold = Math.max(0, state.gold - choice.value);
      const stats: BattleStatKey[] = ['atk', 'spa', 'spe'];
      for (const s of stats) {
        state.xItemStages[s] = Math.min(6, (state.xItemStages[s] ?? 0) + 1);
      }
      for (const mon of state.party) {
        for (const s of stats) applyStatStageDelta(mon, s, 1);
      }
      break;
    }

    case 'level_up_lead':
    case 'evolve_or_buff': {
      if (lead && lead.level < state.levelCap) {
        lead.level += 1;
        lead.exp = expForLevel(lead.level);
        recalculatePokemonStats(lead);
        const sp = getSpecies(lead.speciesId);
        if (sp.evolution?.level && lead.level >= sp.evolution.level) {
          state.pendingEvolutions.push({
            pokemonUid: lead.uid,
            fromSpeciesId: lead.speciesId,
            toSpeciesId: sp.evolution.targetId,
          });
        }
        message = `${sp.name} grew to Lv. ${lead.level}!`;
      } else {
        state.gold += 200;
        message = `Lead is already at Level Cap (Lv. ${state.levelCap}) — gained +200G instead!`;
      }
      break;
    }

    case 'give_voucher': {
      if (choice.requiresGold) state.gold = Math.max(0, state.gold - choice.requiresGold);
      vouchersEarned = choice.value ?? 1;
      break;
    }

    case 'gamble_gold': {
      const bet = choice.value ?? 200;
      if (rng.chance(0.6)) {
        const win = Math.floor(bet * 2.25);
        state.gold += win;
        message = `JACKPOT! You won +${win}G!`;
      } else {
        state.gold = Math.max(0, state.gold - bet);
        message = `Tough luck! You lost ${bet}G.`;
      }
      break;
    }

    case 'ambush_battle':
    case 'legendary_battle':
    case 'divine_shrine_battle':
    case 'ancient_guardian_battle': {
      ensureValidActivePartyIndex(state);
      clearBattleTransformations(state);
      const isDivine = choice.outcome === 'divine_shrine_battle';
      const isAncient = choice.outcome === 'ancient_guardian_battle';
      const isLeg = choice.outcome === 'legendary_battle' || isDivine;
      const eligibleLegs = state.wave >= 30 ? LEGENDARY_IDS : LEGENDARY_IDS.filter((id) => id !== 493);
      const targetId = isDivine
        ? 493
        : isAncient
          ? rng.pick(ANCIENT_GUARDIAN_IDS)
          : isLeg
            ? rng.pick(eligibleLegs)
            : rng.pick([25, 133, 214, 215, 359, 448, 570, 778]);
      const lvl = Math.max(5, Math.min(state.levelCap + 2, (lead?.level ?? 5) + (isDivine ? 3 : isLeg || isAncient ? 2 : 0)));
      const foe = createPokemonInstance({
        speciesId: targetId,
        level: lvl,
        rng,
        shiny: rng.chance(isDivine ? 0.25 : isLeg ? 0.15 : 0.08),
        shinyTier: rng.chance(isDivine ? 0.25 : isLeg ? 0.15 : 0.08) ? 2 : 0,
        isBoss: isLeg || isAncient,
        bossShields: isDivine ? 3 : isLeg || isAncient ? 2 : undefined,
      });
      if (isDivine || isAncient) {
        applyExceptionalTrait(foe, 'ancient', rng);
      } else if (isLeg && rng.chance(0.4)) {
        applyExceptionalTrait(foe, 'alpha', rng);
      }
      state.encounter = {
        type: isLeg || isAncient ? 'boss' : 'wild',
        trainerTitle: isDivine ? 'DIVINE SHRINE' : isAncient ? 'ANCIENT GUARDIAN' : undefined,
        enemies: [foe],
        activeEnemyIndex: 0,
        canCatch: true,
        turnCount: 0,
      };
      state.phase = 'battle';
      triggeredBattle = true;
      break;
    }

    case 'upgrade_move': {
      const kind = (choice.itemId as MoveUpgradeKind) ?? 'pp_boost';
      if (lead) {
        let upgradedIdx = -1;
        for (let i = 0; i < lead.moves.length; i++) {
          if (upgradePokemonMoveSlot(lead, i, kind)) {
            upgradedIdx = i;
            break;
          }
        }
        if (upgradedIdx >= 0) {
          const mv = getMove(lead.moves[upgradedIdx].moveId);
          message = `${getSpecies(lead.speciesId).name}'s ${mv.name} was upgraded (${lead.moves[upgradedIdx].upgrade?.label ?? 'UPG'})!`;
        } else {
          state.gold += 150;
          message = 'No eligible move slot could accept that upgrade — gained +150G instead!';
        }
      }
      break;
    }

    default:
      break;
  }

  state.rngState = rng.state;
  return { message, vouchersEarned, triggeredBattle };
}
