import { MapNodeType, RunQuestState, RunState } from '../types/pokemon';
import { addRunRelic, RELIC_LIST } from '../data/relics';
import { recalculatePokemonStats } from './pokemonFactory';
import { rollPostWaveLoot } from './runEngine';
import { SeededRng } from './prng';

const QUEST_TEMPLATES: Array<Omit<RunQuestState, 'progress' | 'completed'>> = [
  {
    id: 'quest_trail_hunter',
    title: 'Trail of the Ancient Map',
    description: 'Clear 5 Map Encounters to unlock a hidden Relic & 500G.',
    targetCount: 5,
    rewardGold: 500,
    rewardRelicId: 'golden_chalice',
  },
  {
    id: 'quest_legendary_echo',
    title: 'Mythic Shrine Pilgrimage',
    description: 'Explore 8 Adventure Map locations to earn +800G & Shieldbreaker Sigil.',
    targetCount: 8,
    rewardGold: 800,
    rewardRelicId: 'shield_breaker_sigil',
  },
  {
    id: 'quest_vanguard_oath',
    title: 'Vanguard Expedition',
    description: 'Complete 6 encounters to claim +650G & EXP Share Core.',
    targetCount: 6,
    rewardGold: 650,
    rewardRelicId: 'exp_share_core',
  },
];

export function createInitialRunQuest(seed: number): RunQuestState {
  const rng = new SeededRng(seed ^ 0x55aa55aa);
  const tmpl = rng.pick(QUEST_TEMPLATES);
  return { ...tmpl, progress: 0, completed: false };
}

/**
 * Advance the active multi-biome run quest (HYP-176 & HYP-179) and award rewards once on completion.
 */
export function advanceRunQuest(state: RunState): string | null {
  if (!state.activeQuest) {
    state.activeQuest = createInitialRunQuest(state.seed);
  }
  const q = state.activeQuest;
  if (q.completed) return null;
  q.progress += 1;
  if (q.progress >= q.targetCount) {
    q.completed = true;
    state.gold += q.rewardGold;
    if (q.rewardRelicId) {
      addRunRelic(state, q.rewardRelicId, 1);
    }
    return `Quest Complete: ${q.title}! (+${q.rewardGold}G & Team Relic!)`;
  }
  return null;
}

/**
 * Resolve the 7 new v1.6.0 Adventure Map special encounter nodes deterministically
 * (Rest Camp, Black Market, Ancient Vault, Observatory, Auction House, Research Facility).
 */
export function resolveSpecialMapNode(
  state: RunState,
  nodeType: MapNodeType
): { banner: string; nextPhase: 'map' | 'shop' } {
  const rng = new SeededRng(state.rngState ^ state.wave * 31337);
  let banner = '';
  let nextPhase: 'map' | 'shop' = 'map';

  switch (nodeType) {
    case 'rest_camp': {
      for (const mon of state.party) {
        if (mon.hp > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.max(1, Math.floor(mon.maxHp * 0.6)));
          mon.moves.forEach((m) => {
            m.pp = Math.min(m.maxPp, m.pp + Math.ceil(m.maxPp * 0.5));
          });
        }
      }
      state.xItemStages.atk = Math.min(6, (state.xItemStages.atk ?? 0) + 1);
      state.xItemStages.spa = Math.min(6, (state.xItemStages.spa ?? 0) + 1);
      banner = '⛺ Rest Camp: Party restored +60% HP/PP & Team Morale +1 Atk/SpA!';
      break;
    }
    case 'black_market': {
      // High-risk trade: spend 10% lead HP for bonus Gold & free rerolled shop access
      const lead = state.party[state.activePartyIndex] ?? state.party[0];
      if (lead && lead.hp > 2) {
        lead.hp = Math.max(1, Math.floor(lead.hp * 0.9));
      }
      state.gold += 300 + state.wave * 15;
      rollPostWaveLoot(state);
      nextPhase = 'shop';
      banner = '🕶️ Black Market: High-risk deal struck! +Gold & rare stock unlocked!';
      break;
    }
    case 'ancient_vault': {
      const picked = rng.pick(RELIC_LIST);
      const relicRes = addRunRelic(state, picked.id, 1);
      const goldGain = 250 + state.wave * 18;
      state.gold += goldGain;
      banner = `🏛️ Ancient Vault: ${relicRes.message} (+${goldGain}G)`;
      break;
    }
    case 'observatory': {
      state.lureWavesRemaining += 5;
      state.treasureCluesFound = (state.treasureCluesFound ?? 0) + 1;
      const clueBonus = state.treasureCluesFound >= 3 ? 600 : 150;
      state.gold += clueBonus;
      banner =
        state.treasureCluesFound >= 3
          ? `🔭 Observatory: 3rd Treasure Clue solved! Secret cache +${clueBonus}G & Lure +5w!`
          : `🔭 Observatory: Starlight Lure (+5 waves) & Treasure Clue ${state.treasureCluesFound}/3!`;
      break;
    }
    case 'auction_house': {
      rollPostWaveLoot(state);
      nextPhase = 'shop';
      banner = '⚖️ Grand Auction House: Exclusive merchant items & mutators available!';
      break;
    }
    case 'research_facility': {
      state.dnaSplicers = (state.dnaSplicers ?? 0) + 1;
      const lead = state.party[state.activePartyIndex] ?? state.party[0];
      if (lead) {
        lead.ivs.atk = Math.min(31, lead.ivs.atk + 3);
        lead.ivs.spa = Math.min(31, lead.ivs.spa + 3);
        lead.ivs.spe = Math.min(31, lead.ivs.spe + 3);
        recalculatePokemonStats(lead);
      }
      banner = '🧪 Research Facility: +1 DNA Splicer & Lead IVs enhanced (+3 Atk/SpA/Spe)!';
      break;
    }
    default:
      banner = 'Explored location!';
      break;
  }

  state.rngState = rng.state;
  return { banner, nextPhase };
}
