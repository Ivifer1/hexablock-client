import type { IBoard } from '../../board/iboard';
import type { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import type {
  DetectedPattern,
  HexaRelicCell,
  RelicTile,
} from './hexa-relic-types';

const AXIAL_DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

interface PlacedEntry {
  readonly coord: HexCoord;
  readonly tile: RelicTile;
  readonly key: string;
}

function keyOf(q: number, r: number): string {
  return `${q},${r}`;
}

function colorsMatch(a: RelicTile, b: RelicTile): boolean {
  return a.modifier === 'wild' || b.modifier === 'wild' || a.color === b.color;
}

function collectPlacedEntries(
  board: IBoard<HexaRelicCell, HexCoord, HexDirection>,
): PlacedEntry[] {
  const entries: PlacedEntry[] = [];
  for (const { coord, content } of board.getOccupiedCells()) {
    if (content.pendingTile) {
      entries.push({ coord, tile: content.pendingTile, key: keyOf(coord.q, coord.r) });
    }
  }
  return entries;
}

function getNeighbor(
  byKey: ReadonlyMap<string, PlacedEntry>,
  coord: HexCoord,
  dq: number,
  dr: number,
): PlacedEntry | undefined {
  return byKey.get(keyOf(coord.q + dq, coord.r + dr));
}

function collectRingCoords(
  center: HexCoord,
  byKey: ReadonlyMap<string, PlacedEntry>,
): HexCoord[] | null {
  const ring: HexCoord[] = [];
  let anchorTile: RelicTile | null = null;
  for (const [dq, dr] of AXIAL_DIRS) {
    const nb = getNeighbor(byKey, center, dq, dr);
    if (!nb) return null;
    if (!anchorTile) {
      anchorTile = nb.tile;
    } else if (!colorsMatch(anchorTile, nb.tile)) {
      return null;
    }
    ring.push(nb.coord);
  }
  return ring;
}

function detectFlower(
  board: IBoard<HexaRelicCell, HexCoord, HexDirection>,
  byKey: ReadonlyMap<string, PlacedEntry>,
): DetectedPattern | null {
  for (const coord of board.shape.allCoords()) {
    const ring = collectRingCoords(coord, byKey);
    if (ring) return { key: 'flower', coords: Object.freeze(ring) };
  }
  return null;
}

function findTridentArms(
  entry: PlacedEntry,
  offset: number,
  byKey: ReadonlyMap<string, PlacedEntry>,
): HexCoord[] | null {
  const arms: HexCoord[] = [];
  for (const dirIdx of [offset, offset + 2, offset + 4]) {
    const [dq, dr] = AXIAL_DIRS[dirIdx];
    const nb = getNeighbor(byKey, entry.coord, dq, dr);
    if (!nb || !colorsMatch(entry.tile, nb.tile)) return null;
    arms.push(nb.coord);
  }
  return [entry.coord, ...arms];
}

function detectTrident(
  placed: readonly PlacedEntry[],
  byKey: ReadonlyMap<string, PlacedEntry>,
): DetectedPattern | null {
  for (const entry of placed) {
    const match =
      findTridentArms(entry, 0, byKey) ?? findTridentArms(entry, 1, byKey);
    if (match) return { key: 'trident', coords: Object.freeze(match) };
  }
  return null;
}

function findDiamondFrom(
  entry: PlacedEntry,
  dirIdx: number,
  byKey: ReadonlyMap<string, PlacedEntry>,
): HexCoord[] | null {
  const [dq1, dr1] = AXIAL_DIRS[dirIdx];
  const [dq2, dr2] = AXIAL_DIRS[(dirIdx + 1) % 6];
  const n1 = getNeighbor(byKey, entry.coord, dq1, dr1);
  const n2 = getNeighbor(byKey, entry.coord, dq2, dr2);
  const tip = getNeighbor(byKey, entry.coord, dq1 + dq2, dr1 + dr2);
  if (!n1 || !n2 || !tip) return null;
  const allMatch =
    colorsMatch(entry.tile, n1.tile) &&
    colorsMatch(entry.tile, n2.tile) &&
    colorsMatch(entry.tile, tip.tile);
  return allMatch ? [entry.coord, n1.coord, n2.coord, tip.coord] : null;
}

function detectDiamond(
  placed: readonly PlacedEntry[],
  byKey: ReadonlyMap<string, PlacedEntry>,
): DetectedPattern | null {
  for (const entry of placed) {
    for (let i = 0; i < 6; i += 1) {
      const diamond = findDiamondFrom(entry, i, byKey);
      if (diamond) return { key: 'diamond', coords: Object.freeze(diamond) };
    }
  }
  return null;
}

function floodCluster(
  start: PlacedEntry,
  byKey: ReadonlyMap<string, PlacedEntry>,
): HexCoord[] {
  const queue: PlacedEntry[] = [start];
  const seen = new Set<string>([start.key]);
  const cluster: HexCoord[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    cluster.push(current.coord);
    enqueueMatchingNeighbors(current, start.tile, byKey, seen, queue);
  }
  return cluster;
}

function enqueueMatchingNeighbors(
  current: PlacedEntry,
  anchorTile: RelicTile,
  byKey: ReadonlyMap<string, PlacedEntry>,
  seen: Set<string>,
  queue: PlacedEntry[],
): void {
  for (const [dq, dr] of AXIAL_DIRS) {
    const nb = getNeighbor(byKey, current.coord, dq, dr);
    if (nb && !seen.has(nb.key) && colorsMatch(anchorTile, nb.tile)) {
      seen.add(nb.key);
      queue.push(nb);
    }
  }
}

function detectChain(
  placed: readonly PlacedEntry[],
  byKey: ReadonlyMap<string, PlacedEntry>,
): DetectedPattern | null {
  let best: HexCoord[] = [];
  for (const start of placed) {
    const cluster = floodCluster(start, byKey);
    if (cluster.length > best.length) best = cluster;
  }
  return best.length >= 4 ? { key: 'chain', coords: Object.freeze(best) } : null;
}

function collectRay(
  entry: PlacedEntry,
  dq: number,
  dr: number,
  byKey: ReadonlyMap<string, PlacedEntry>,
): HexCoord[] {
  const coords: HexCoord[] = [];
  let step = 1;
  while (true) {
    const nb = getNeighbor(byKey, entry.coord, dq * step, dr * step);
    if (!nb || !colorsMatch(entry.tile, nb.tile)) break;
    coords.push(nb.coord);
    step += 1;
  }
  return coords;
}

function detectLine(
  placed: readonly PlacedEntry[],
  byKey: ReadonlyMap<string, PlacedEntry>,
): DetectedPattern | null {
  for (const entry of placed) {
    for (let i = 0; i < 3; i += 1) {
      const [dq, dr] = AXIAL_DIRS[i];
      const pos = collectRay(entry, dq, dr, byKey);
      const neg = collectRay(entry, -dq, -dr, byKey);
      if (1 + pos.length + neg.length >= 3) {
        return { key: 'line', coords: Object.freeze([entry.coord, ...pos, ...neg]) };
      }
    }
  }
  return null;
}

function checkTriPair(
  entry: PlacedEntry,
  dirIdx: number,
  byKey: ReadonlyMap<string, PlacedEntry>,
): DetectedPattern | null {
  const [dq1, dr1] = AXIAL_DIRS[dirIdx];
  const [dq2, dr2] = AXIAL_DIRS[(dirIdx + 1) % 6];
  const n1 = getNeighbor(byKey, entry.coord, dq1, dr1);
  const n2 = getNeighbor(byKey, entry.coord, dq2, dr2);
  if (!n1 || !n2) return null;
  if (colorsMatch(entry.tile, n1.tile) && colorsMatch(entry.tile, n2.tile)) {
    return { key: 'triangle', coords: Object.freeze([entry.coord, n1.coord, n2.coord]) };
  }
  const distinct = new Set([entry.tile.color, n1.tile.color, n2.tile.color]);
  if (distinct.size === 3) {
    return { key: 'prisma', coords: Object.freeze([entry.coord, n1.coord, n2.coord]) };
  }
  return null;
}

function detectTriangleOrPrisma(
  placed: readonly PlacedEntry[],
  byKey: ReadonlyMap<string, PlacedEntry>,
): DetectedPattern | null {
  let prisma: DetectedPattern | null = null;
  for (const entry of placed) {
    for (let i = 0; i < 6; i += 1) {
      const found = checkTriPair(entry, i, byKey);
      if (found?.key === 'triangle') return found;
      if (found?.key === 'prisma' && !prisma) prisma = found;
    }
  }
  return prisma;
}

function sumClusterValue(
  coords: readonly HexCoord[],
  byKey: ReadonlyMap<string, PlacedEntry>,
): number {
  return coords.reduce(
    (sum, coord) => sum + (byKey.get(keyOf(coord.q, coord.r))?.tile.value ?? 0),
    0,
  );
}

function detectBestFallbackCluster(
  placed: readonly PlacedEntry[],
  byKey: ReadonlyMap<string, PlacedEntry>,
): DetectedPattern {
  let bestCoords: HexCoord[] = [placed[0].coord];
  let bestValue = placed[0].tile.value;

  for (const start of placed) {
    const cluster = floodCluster(start, byKey);
    const value = sumClusterValue(cluster, byKey);
    const isBetterSize = cluster.length > bestCoords.length;
    const isBetterTie = cluster.length === bestCoords.length && value > bestValue;
    if (isBetterSize || isBetterTie) {
      bestCoords = cluster;
      bestValue = value;
    }
  }

  return {
    key: bestCoords.length >= 2 ? 'pair' : 'high_tile',
    coords: Object.freeze(bestCoords),
  };
}

export function detectBestRelicPattern(
  board: IBoard<HexaRelicCell, HexCoord, HexDirection>,
): DetectedPattern | null {
  const placed = collectPlacedEntries(board);
  if (placed.length === 0) return null;
  const byKey = new Map<string, PlacedEntry>(placed.map((entry) => [entry.key, entry]));

  if (placed.length >= 3) {
    const major =
      detectFlower(board, byKey) ??
      detectTrident(placed, byKey) ??
      detectDiamond(placed, byKey) ??
      detectChain(placed, byKey) ??
      detectLine(placed, byKey) ??
      detectTriangleOrPrisma(placed, byKey);
    if (major) return major;
  }

  return detectBestFallbackCluster(placed, byKey);
}
