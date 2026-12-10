import { FLOORS_PER_ACT, getAscensionModifiers } from './data/ascension';
import { MapNode, MapNodeType, SpireMap } from './types';

const TOTAL_FLOORS = FLOORS_PER_ACT; // 12 floors per act (3 acts = 36 floors)
const COLS = 4;

function pickNodeType(
  floor: number,
  parentTypes: MapNodeType[],
  act: 1 | 2 | 3,
  extraEliteChance: number
): MapNodeType {
  if (floor === 0) return 'combat';
  if (floor === 5) return 'treasure';
  if (floor === TOTAL_FLOORS - 2) return 'campfire';
  if (floor === TOTAL_FLOORS - 1) return 'boss';

  const hasParentElite = parentTypes.includes('elite');
  const hasParentCamp = parentTypes.includes('campfire');
  const hasParentShop = parentTypes.includes('shop');

  const roll = Math.random();
  const eliteCutoff = 0.2 + (act - 1) * 0.02 + extraEliteChance;
  if (floor >= 3 && !hasParentElite && roll < eliteCutoff) return 'elite';
  if (floor >= 2 && !hasParentCamp && floor < TOTAL_FLOORS - 3 && roll < eliteCutoff + 0.14) return 'campfire';
  if (floor >= 2 && !hasParentShop && roll < eliteCutoff + 0.27) return 'shop';
  if (roll < eliteCutoff + 0.48) return 'event';
  return 'combat';
}

export function generateSpireMap(act: 1 | 2 | 3 = 1, ascension = 0): SpireMap {
  const ascMods = getAscensionModifiers(ascension);

  // Create grid of candidate nodes
  const grid: (MapNode | null)[][] = Array.from({ length: TOTAL_FLOORS }, () =>
    Array.from({ length: COLS }, () => null)
  );

  // Pick 3 active starting columns on floor 0
  const startCols = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, 3).sort((a, b) => a - b);

  // Build 5 paths from bottom (floor 0) to top (floor 10), all converging to Boss (floor 11, col 1)
  const paths: number[][] = [];
  const pathCount = 5;
  for (let p = 0; p < pathCount; p++) {
    const startCol = startCols[p % startCols.length];
    const path: number[] = [startCol];
    let cur = startCol;
    for (let f = 1; f < TOTAL_FLOORS - 1; f++) {
      const candidates: number[] = [cur];
      if (cur > 0) candidates.push(cur - 1);
      if (cur < COLS - 1) candidates.push(cur + 1);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      path.push(next);
      cur = next;
    }
    path.push(1); // boss col
    paths.push(path);
  }

  // Instantiate nodes along paths
  const ensureNode = (floor: number, col: number): MapNode => {
    const existing = grid[floor][col];
    if (existing) return existing;
    const node: MapNode = {
      id: `a${act}_f${floor}_c${col}`,
      floor,
      col,
      type: floor === TOTAL_FLOORS - 1 ? 'boss' : 'combat',
      nextIds: [],
      visited: false,
    };
    grid[floor][col] = node;
    return node;
  };

  // Connect edges while preventing crossing between adjacent columns
  for (let f = 0; f < TOTAL_FLOORS - 1; f++) {
    const rawEdges: [number, number][] = [];
    for (const path of paths) {
      const c1 = path[f];
      const c2 = path[f + 1];
      if (!rawEdges.some(([a, b]) => a === c1 && b === c2)) {
        rawEdges.push([c1, c2]);
      }
    }

    const cleanEdges: [number, number][] = [];
    for (const [c1, c2] of rawEdges) {
      let target = c2;
      for (const [e1, e2] of cleanEdges) {
        if (e1 < c1 && e2 > target) {
          target = e2;
        } else if (e1 > c1 && e2 < target) {
          target = e2;
        }
      }
      if (!cleanEdges.some(([a, b]) => a === c1 && b === target)) {
        cleanEdges.push([c1, target]);
      }
    }

    for (const [c1, c2] of cleanEdges) {
      const fromNode = ensureNode(f, c1);
      const toNode = ensureNode(f + 1, c2);
      if (!fromNode.nextIds.includes(toNode.id)) {
        fromNode.nextIds.push(toNode.id);
      }
    }
  }

  // Ensure boss node exists and every pre-boss node connects to it
  const bossNode = ensureNode(TOTAL_FLOORS - 1, 1);
  bossNode.type = 'boss';
  for (let c = 0; c < COLS; c++) {
    const preBoss = grid[TOTAL_FLOORS - 2][c];
    if (preBoss && !preBoss.nextIds.includes(bossNode.id)) {
      preBoss.nextIds = [bossNode.id];
    }
  }

  // Prune any node on floor > 0 with no incoming edge
  for (let f = 1; f < TOTAL_FLOORS; f++) {
    for (let c = 0; c < COLS; c++) {
      const node = grid[f][c];
      if (!node) continue;
      const hasIncoming = grid[f - 1].some((prev) => prev && prev.nextIds.includes(node.id));
      if (!hasIncoming) {
        grid[f][c] = null;
      }
    }
  }

  // Ensure every node before boss has at least one valid nextId
  for (let f = 0; f < TOTAL_FLOORS - 1; f++) {
    for (let c = 0; c < COLS; c++) {
      const node = grid[f][c];
      if (!node) continue;
      node.nextIds = node.nextIds.filter((id) => grid[f + 1].some((n) => n && n.id === id));
      if (node.nextIds.length === 0) {
        const nextRowNodes = grid[f + 1].filter((n): n is MapNode => n !== null);
        if (nextRowNodes.length > 0) {
          nextRowNodes.sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
          node.nextIds.push(nextRowNodes[0].id);
        }
      }
    }
  }

  // Assign node types floor by floor
  for (let f = 0; f < TOTAL_FLOORS; f++) {
    for (let c = 0; c < COLS; c++) {
      const node = grid[f][c];
      if (!node) continue;
      const parentTypes: MapNodeType[] = [];
      if (f > 0) {
        for (const prev of grid[f - 1]) {
          if (prev && prev.nextIds.includes(node.id)) {
            parentTypes.push(prev.type);
          }
        }
      }
      node.type = pickNodeType(f, parentTypes, act, ascMods.extraEliteChance);
    }
  }

  // Guarantee at least 1 shop in early-mid act (floors 2-4) and elite(s) in floors 4-9
  const shopFloors = [2, 3, 4];
  const hasEarlyShop = shopFloors.some((f) => grid[f].some((n) => n?.type === 'shop'));
  if (!hasEarlyShop) {
    const f3Nodes = grid[3].filter((n): n is MapNode => n !== null);
    if (f3Nodes.length > 0) f3Nodes[0].type = 'shop';
  }

  const eliteFloors = [4, 6, 7, 8, 9];
  const eliteCount = eliteFloors.reduce(
    (sum, f) => sum + grid[f].filter((n) => n?.type === 'elite').length,
    0
  );
  const minElites = ascension >= 1 ? 2 : 1;
  if (eliteCount < minElites) {
    const candidates = [4, 7, 8];
    let added = 0;
    for (const f of candidates) {
      if (eliteCount + added >= minElites) break;
      const rowNodes = grid[f].filter((n): n is MapNode => n !== null && n.type !== 'elite' && n.type !== 'shop');
      if (rowNodes.length > 0) {
        rowNodes[rowNodes.length - 1].type = 'elite';
        added += 1;
      }
    }
  }

  const floors: MapNode[][] = grid.map((row) => row.filter((n): n is MapNode => n !== null));
  return { floors, totalFloors: TOTAL_FLOORS };
}

export function getReachableNodeIds(map: SpireMap, currentNodeId: string | null): Set<string> {
  if (!currentNodeId) {
    return new Set(map.floors[0].map((n) => n.id));
  }
  for (const row of map.floors) {
    const found = row.find((n) => n.id === currentNodeId);
    if (found) {
      return new Set(found.nextIds);
    }
  }
  return new Set();
}

export function findMapNode(map: SpireMap, nodeId: string): MapNode | null {
  for (const row of map.floors) {
    const found = row.find((n) => n.id === nodeId);
    if (found) return found;
  }
  return null;
}
