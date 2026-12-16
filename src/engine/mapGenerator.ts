import { AdventureMapNode, AdventureMapState, BiomeId, MapNodeType } from '../types/pokemon';
import { BIOME_ORDER, BIOMES } from '../data/biomes';
import { SeededRng } from './prng';

export const NODE_META: Record<
  MapNodeType,
  { label: string; icon: string; color: string; border: string; description: string }
> = {
  wild: {
    label: 'Wild',
    icon: '🌿',
    color: 'bg-emerald-950/90 text-emerald-200',
    border: 'border-emerald-400',
    description: 'Wild Pokémon encounter — catchable for party & candies.',
  },
  trainer: {
    label: 'Trainer',
    icon: '⚔️',
    color: 'bg-orange-950/90 text-orange-200',
    border: 'border-orange-400',
    description: 'Trainer battle — bonus EXP and Gold.',
  },
  elite: {
    label: 'Elite',
    icon: '💀',
    color: 'bg-rose-950/90 text-rose-200',
    border: 'border-rose-400',
    description: 'Elite Trainer — tough team, high Gold & Rogue-tier loot odds!',
  },
  rival: {
    label: 'Rival',
    icon: '🔥',
    color: 'bg-red-950/90 text-amber-200',
    border: 'border-amber-400',
    description: 'Persistent Rival showdown — your rival has grown stronger!',
  },
  boss: {
    label: 'Boss',
    icon: '👑',
    color: 'bg-fuchsia-950/95 text-fuchsia-200',
    border: 'border-fuchsia-400',
    description: 'Act Biome Boss with multi-segment shields & Egg Voucher reward!',
  },
  pokecenter: {
    label: 'Poké Centre',
    icon: '❤️',
    color: 'bg-pink-950/90 text-pink-200',
    border: 'border-pink-400',
    description: 'Full HP/PP/Status recovery + optional free training boost.',
  },
  shop: {
    label: 'Merchant',
    icon: '🛒',
    color: 'bg-amber-950/90 text-amber-200',
    border: 'border-amber-400',
    description: 'Travelling Merchant — stock up on Balls, Enchants & Mutators.',
  },
  treasure: {
    label: 'Treasure',
    icon: '💎',
    color: 'bg-yellow-950/90 text-yellow-200',
    border: 'border-yellow-300',
    description: 'Treasure Room — guaranteed Gold & high-rarity Relic or DNA Splicer!',
  },
  mystery: {
    label: 'Mystery',
    icon: '❓',
    color: 'bg-indigo-950/90 text-indigo-200',
    border: 'border-indigo-400',
    description: 'Random Encounter Event — choices shape your run!',
  },
  secret: {
    label: 'Secret',
    icon: '✨',
    color: 'bg-cyan-950/90 text-cyan-200',
    border: 'border-cyan-300',
    description: 'Rare Secret Location — Ancient Shrine, Fusion Lab, or Wandering Legend!',
  },
  biome_fork: {
    label: 'Next Biome',
    icon: '🧭',
    color: 'bg-sky-950/90 text-sky-200',
    border: 'border-sky-300',
    description: 'Transition to a new Biome with a full party heal!',
  },
  rest_camp: {
    label: 'Rest Camp',
    icon: '⛺',
    color: 'bg-teal-950/90 text-teal-200',
    border: 'border-teal-400',
    description: 'Rest Camp — recover 60% party HP/PP and sharpen team spirit (+1 Atk/SpA next battle).',
  },
  black_market: {
    label: 'Black Market',
    icon: '🕶️',
    color: 'bg-zinc-950/95 text-rose-200',
    border: 'border-rose-500',
    description: 'Black Market — pay HP or Gold for rare Rogue/Master items & Cursed power.',
  },
  ancient_vault: {
    label: 'Ancient Vault',
    icon: '🏛️',
    color: 'bg-amber-950/95 text-amber-200',
    border: 'border-amber-300',
    description: 'Ancient Vault — guaranteed Team Relic & ancient Gold cache!',
  },
  observatory: {
    label: 'Observatory',
    icon: '🔭',
    color: 'bg-indigo-950/95 text-sky-200',
    border: 'border-sky-400',
    description: 'Starlight Observatory — activates Lure (+5 waves) & grants Treasure Clue + Gold.',
  },
  auction_house: {
    label: 'Auction House',
    icon: '⚖️',
    color: 'bg-yellow-950/95 text-yellow-200',
    border: 'border-yellow-400',
    description: 'Grand Auction — bid Gold on rare exclusive Merchant items & Mutators.',
  },
  battle_arena: {
    label: 'Battle Arena',
    icon: '🏟️',
    color: 'bg-red-950/95 text-orange-200',
    border: 'border-orange-400',
    description: 'High-Risk Shortcut Arena — tough Champion Trainer for 2x Gold & bonus Relic!',
  },
  research_facility: {
    label: 'Research Lab',
    icon: '🧪',
    color: 'bg-cyan-950/95 text-cyan-200',
    border: 'border-cyan-400',
    description: 'Research Facility — gain a DNA Splicer & boost lead IVs + passive research.',
  },
};

function pickNodeTypeForRow(row: number, act: number, rng: SeededRng): MapNodeType {
  if (row === 0) return 'wild';
  if (row === 8) return 'boss';
  if (row === 9) return 'biome_fork';

  // Row 4 is a mid-act breather/strategic fork (Poké Centre, Rest Camp, Shop, Vault, Observatory, Mystery)
  if (row === 4) {
    return rng.pick(['pokecenter', 'rest_camp', 'shop', 'ancient_vault', 'observatory', 'mystery']);
  }

  // Row 6 features Rival checkpoint (rarer & stronger — HYP-157) or special landmark!
  if (row === 6) {
    if (rng.chance(0.32)) return 'rival';
    return rng.pick(['battle_arena', 'elite', 'black_market', 'research_facility', 'auction_house']);
  }

  // Row 7 pre-boss prep
  if (row === 7) {
    return rng.pick(['pokecenter', 'rest_camp', 'shop', 'ancient_vault', 'secret']);
  }

  // Standard strategic rows (1, 2, 3, 5)
  const r = rng.next();
  if (r < 0.05) return 'secret';
  if (r < 0.11) return 'rest_camp';
  if (r < 0.16) return 'black_market';
  if (r < 0.21) return 'observatory';
  if (r < 0.26) return 'research_facility';
  if (r < 0.31) return 'auction_house';
  if (r < 0.36) return 'ancient_vault';
  if (r < 0.48) return 'mystery';
  if (r < 0.56) return 'treasure';
  if (r < 0.64) return 'shop';
  if (r < 0.72) return 'pokecenter';
  if (r < 0.82) return 'trainer';
  if (r < 0.89 && act >= 1 && row >= 3) return 'battle_arena';
  return 'wild';
}

export function generateAdventureMap(
  act: number,
  biomeId: BiomeId,
  seed: number
): AdventureMapState {
  const rng = new SeededRng((seed ^ (act * 2654435761)) >>> 0);
  const nodes: AdventureMapNode[] = [];
  const rows: AdventureMapNode[][] = [];

  // Choose 2–3 distinct next biomes for Row 9 biome_fork
  const candidateBiomes = BIOME_ORDER.filter((b) => b !== biomeId);
  const nextBiomes: BiomeId[] = [];
  for (let i = 0; i < 3; i++) {
    const pick = rng.pick(candidateBiomes.filter((b) => !nextBiomes.includes(b)));
    if (pick) nextBiomes.push(pick);
  }

  // Build 10 rows (0..9):
  // Row 0: 2 starting wild lanes
  // Rows 1..7: 3-4 branching lanes
  // Row 8: 1 Act Boss node (converges all paths)
  // Row 9: 2-3 Biome Fork portals (branching biome transitions!)
  for (let row = 0; row <= 9; row++) {
    const rowNodes: AdventureMapNode[] = [];
    let cols: number[] = [];

    if (row === 0) cols = [1, 2];
    else if (row === 8) cols = [1]; // Boss centered
    else if (row === 9) cols = [0, 1, 2]; // 3 Biome Choices
    else {
      const count = rng.int(3, 4);
      cols = count === 4 ? [0, 1, 2, 3] : rng.chance(0.5) ? [0, 1, 2] : [1, 2, 3];
    }

    // Guarantee at least one Poké Centre in row 4 and one Rival in row 6
    cols.forEach((col, idx) => {
      let type = pickNodeTypeForRow(row, act, rng);
      if (row === 4 && idx === 0) type = 'pokecenter';
      if (row === 4 && idx === 1) type = 'mystery';
      if (row === 6 && idx === 0) type = 'rival';
      if (row === 7 && idx === 0) type = 'pokecenter';

      const nextBiomeId = row === 9 ? nextBiomes[idx % nextBiomes.length] : undefined;
      const label =
        row === 9 && nextBiomeId
          ? BIOMES[nextBiomeId].name
          : NODE_META[type].label;

      const node: AdventureMapNode = {
        id: `a${act}_r${row}_c${col}`,
        row,
        col,
        type,
        biomeId,
        nextBiomeId,
        connections: [],
        visited: false,
        label,
      };
      rowNodes.push(node);
      nodes.push(node);
    });

    rows.push(rowNodes);
  }

  // Connect every row r to row r+1 guaranteeing full traversability (zero dead ends or unreachable nodes!)
  for (let r = 0; r < 9; r++) {
    const curr = rows[r];
    const next = rows[r + 1];
    const incomingCount = new Map<string, number>();
    next.forEach((n) => incomingCount.set(n.id, 0));

    for (const cNode of curr) {
      // Find closest 1-2 nodes in next row by column distance
      const sorted = [...next].sort((a, b) => Math.abs(a.col - cNode.col) - Math.abs(b.col - cNode.col));
      const maxLinks = r === 7 || r === 8 ? next.length : Math.min(2, sorted.length);
      const numLinks = r === 7 || r === 8 ? next.length : rng.chance(0.6) ? maxLinks : 1;

      for (let i = 0; i < numLinks; i++) {
        const target = sorted[i];
        if (!cNode.connections.includes(target.id)) {
          cNode.connections.push(target.id);
          incomingCount.set(target.id, (incomingCount.get(target.id) ?? 0) + 1);
        }
      }
    }

    // Ensure every node in `next` has at least one incoming edge
    for (const nNode of next) {
      if ((incomingCount.get(nNode.id) ?? 0) === 0) {
        const closestParent = [...curr].sort(
          (a, b) => Math.abs(a.col - nNode.col) - Math.abs(b.col - nNode.col)
        )[0];
        if (closestParent && !closestParent.connections.includes(nNode.id)) {
          closestParent.connections.push(nNode.id);
        }
      }
    }
  }

  return {
    act,
    biomeId,
    nodes,
    currentNodeId: null,
    completedNodeIds: [],
  };
}

export function getReachableNodeIds(map: AdventureMapState): Set<string> {
  if (!map.currentNodeId) {
    return new Set(map.nodes.filter((n) => n.row === 0).map((n) => n.id));
  }
  const current = map.nodes.find((n) => n.id === map.currentNodeId);
  if (!current) return new Set();
  return new Set(current.connections);
}

/** Verify DAG validity (used by automated tests) */
export function validateAdventureMap(map: AdventureMapState): { valid: boolean; reason?: string } {
  const byId = new Map(map.nodes.map((n) => [n.id, n]));
  const row0 = map.nodes.filter((n) => n.row === 0);
  if (row0.length === 0) return { valid: false, reason: 'No starting nodes in row 0' };

  // BFS from row 0 must reach row 9 (biome_fork) and every node in the map
  const visited = new Set<string>();
  const queue = row0.map((n) => n.id);
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const node = byId.get(id);
    if (!node) return { valid: false, reason: `Broken edge to missing node ${id}` };
    if (node.row < 9 && node.connections.length === 0) {
      return { valid: false, reason: `Dead-end node ${id} at row ${node.row}` };
    }
    for (const nextId of node.connections) {
      queue.push(nextId);
    }
  }

  if (visited.size !== map.nodes.length) {
    return { valid: false, reason: `Unreachable nodes: ${map.nodes.length - visited.size}` };
  }

  const reachesEnd = map.nodes.some((n) => n.row === 9 && visited.has(n.id));
  if (!reachesEnd) return { valid: false, reason: 'Cannot reach row 9 biome fork' };

  return { valid: true };
}
