import type { IBoard } from '../../domain/board/iboard';
import type { GameEvent } from '../../domain/rules/game-event';
import type { HexCoord } from '../../domain/topology/hex-coord';
import type { HexDirection } from '../../domain/topology/hex-direction';
import { SORT_EVENT_TYPES, type ColorStack } from '../../domain/variants/hexa-sort';
import type { CascadeAnimationFrame } from './sort-cascade-animator';

export interface PlaySortUndoAnimationParams {
  readonly afterBoard: IBoard<ColorStack, HexCoord, HexDirection>;
  readonly placedCoord: HexCoord;
  readonly placedTiles: readonly string[];
  readonly events: readonly GameEvent[];
  readonly moveNumber: number;
  readonly stepDelayMs: number;
  readonly isCancelled: () => boolean;
  readonly onFrame: (frame: CascadeAnimationFrame) => void;
}

interface UndoAnimState {
  readonly working: Map<string, string[]>;
  goalsDelta: number;
  stepIndex: number;
}

interface ParsedCoord {
  readonly q: number;
  readonly r: number;
}

interface ParsedClear {
  readonly coordKey: string;
  readonly coord: ParsedCoord;
  readonly count: number;
  readonly color: string;
}

interface ParsedTransfer {
  readonly fromKey: string;
  readonly toKey: string;
  readonly fromCoord: ParsedCoord;
  readonly toCoord: ParsedCoord;
  readonly count: number;
  readonly color: string;
}

function parseCoordKey(key: string): ParsedCoord | null {
  const parts = key.split(',');
  if (parts.length !== 2) return null;
  const q = Number(parts[0]);
  const r = Number(parts[1]);
  return Number.isFinite(q) && Number.isFinite(r) ? { q, r } : null;
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function cloneBoardTiles(
  board: IBoard<ColorStack, HexCoord, HexDirection>,
): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const entry of board.getOccupiedCells()) {
    map.set(entry.coord.key, [...entry.content.tiles]);
  }
  return map;
}

function snapshotTiles(
  map: ReadonlyMap<string, readonly string[]>,
): Map<string, readonly string[]> {
  const copy = new Map<string, readonly string[]>();
  for (const [key, tiles] of map.entries()) {
    copy.set(key, [...tiles]);
  }
  return copy;
}

function popTilesFromMap(working: Map<string, string[]>, key: string, count: number): void {
  const current = working.get(key) ?? [];
  const remaining = current.slice(0, Math.max(0, current.length - count));
  if (remaining.length === 0) {
    working.delete(key);
  } else {
    working.set(key, remaining);
  }
}

function parseClearPayload(event: GameEvent): ParsedClear | null {
  const payload = event.payload;
  if (!payload) return null;
  const { coord: coordKey, count, color } = payload;
  if (typeof coordKey !== 'string' || typeof count !== 'number' || typeof color !== 'string') {
    return null;
  }
  if (count <= 0) return null;
  const coord = parseCoordKey(coordKey);
  return coord ? { coordKey, coord, count, color } : null;
}

function parseTransferPayload(event: GameEvent): ParsedTransfer | null {
  const payload = event.payload;
  if (!payload) return null;
  const { from: fromKey, to: toKey, count, color } = payload;
  if (
    typeof fromKey !== 'string' ||
    typeof toKey !== 'string' ||
    typeof count !== 'number' ||
    typeof color !== 'string'
  ) {
    return null;
  }
  if (count <= 0) return null;
  const fromCoord = parseCoordKey(fromKey);
  const toCoord = parseCoordKey(toKey);
  return fromCoord && toCoord ? { fromKey, toKey, fromCoord, toCoord, count, color } : null;
}

function emitSettledFrame(anim: UndoAnimState, params: PlaySortUndoAnimationParams): void {
  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: null,
    activeTransfer: null,
    activeClear: null,
    clearedKeys: new Set(),
    goalsDelta: anim.goalsDelta,
  });
}

async function animateUndoRestoreClear(
  event: GameEvent,
  anim: UndoAnimState,
  params: PlaySortUndoAnimationParams,
): Promise<void> {
  const parsed = parseClearPayload(event);
  if (!parsed) return;

  anim.stepIndex += 1;
  anim.goalsDelta -= 1;
  const restored = Array.from({ length: parsed.count }, () => parsed.color);
  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: {
      id: `${params.moveNumber}-undo-restore-${anim.stepIndex}`,
      q: parsed.coord.q,
      r: parsed.coord.r,
      tiles: restored,
    },
    activeTransfer: null,
    activeClear: null,
    clearedKeys: new Set(),
    goalsDelta: anim.goalsDelta,
  });
  await waitMs(Math.round(params.stepDelayMs * 0.75));
  if (params.isCancelled()) return;

  const existing = anim.working.get(parsed.coordKey) ?? [];
  anim.working.set(parsed.coordKey, [...existing, ...restored]);
  emitSettledFrame(anim, params);
}

async function animateUndoReverseTransfer(
  event: GameEvent,
  anim: UndoAnimState,
  params: PlaySortUndoAnimationParams,
): Promise<void> {
  const parsed = parseTransferPayload(event);
  if (!parsed) return;

  anim.stepIndex += 1;
  const currentToHeight = (anim.working.get(parsed.toKey) ?? []).length;
  const currentFromTiles = anim.working.get(parsed.fromKey) ?? [];

  popTilesFromMap(anim.working, parsed.toKey, parsed.count);
  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: null,
    activeTransfer: {
      id: `${params.moveNumber}-undo-transfer-${anim.stepIndex}`,
      fromQ: parsed.toCoord.q,
      fromR: parsed.toCoord.r,
      toQ: parsed.fromCoord.q,
      toR: parsed.fromCoord.r,
      fromStartHeight: currentToHeight,
      toStartHeight: currentFromTiles.length,
      color: parsed.color,
      count: parsed.count,
    },
    activeClear: null,
    clearedKeys: new Set(),
    goalsDelta: anim.goalsDelta,
  });
  await waitMs(Math.round(params.stepDelayMs * 0.85));
  if (params.isCancelled()) return;

  const returned = Array.from({ length: parsed.count }, () => parsed.color);
  anim.working.set(parsed.fromKey, [...currentFromTiles, ...returned]);
  emitSettledFrame(anim, params);
  await waitMs(Math.round(params.stepDelayMs * 0.2));
}

async function animateUndoLiftPlacement(
  anim: UndoAnimState,
  params: PlaySortUndoAnimationParams,
): Promise<void> {
  if (params.isCancelled() || params.placedTiles.length === 0) return;

  popTilesFromMap(anim.working, params.placedCoord.key, params.placedTiles.length);
  const topColor = params.placedTiles[params.placedTiles.length - 1];
  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: null,
    activeTransfer: null,
    activeClear: {
      id: `${params.moveNumber}-undo-lift`,
      q: params.placedCoord.q,
      r: params.placedCoord.r,
      baseHeight: 0,
      color: topColor,
      count: params.placedTiles.length,
      tiles: [...params.placedTiles],
      badgeText: '',
    },
    clearedKeys: new Set(),
    goalsDelta: anim.goalsDelta,
  });
  await waitMs(Math.max(180, Math.round(params.stepDelayMs * 1.15)));
}

/**
 * Replays the reverse visual sequence of a Hexa Sort turn when Undo is triggered:
 * restores any cleared stacks, flies cascade transfers back to their source cells,
 * and lifts the originally placed stack off the board (SRP).
 */
export async function playSortUndoAnimation(
  params: PlaySortUndoAnimationParams,
): Promise<void> {
  if (params.stepDelayMs <= 0) {
    return;
  }

  const anim: UndoAnimState = {
    working: cloneBoardTiles(params.afterBoard),
    goalsDelta: 0,
    stepIndex: 0,
  };

  for (const event of [...params.events].reverse()) {
    if (params.isCancelled()) return;
    if (event.type === SORT_EVENT_TYPES.STACK_CLEARED) {
      await animateUndoRestoreClear(event, anim, params);
    } else if (event.type === SORT_EVENT_TYPES.CASCADE_TRANSFER) {
      await animateUndoReverseTransfer(event, anim, params);
    }
  }

  await animateUndoLiftPlacement(anim, params);
}
