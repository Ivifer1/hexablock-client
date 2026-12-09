import type {
  SortClearAnimationDTO,
  SortPlacementAnimationDTO,
  SortTransferAnimationDTO,
} from '../../application/dtos';
import type { IBoard } from '../../domain/board/iboard';
import type { GameEvent } from '../../domain/rules/game-event';
import type { HexCoord } from '../../domain/topology/hex-coord';
import type { HexDirection } from '../../domain/topology/hex-direction';
import {
  SORT_EVENT_TYPES,
  type ColorStack,
} from '../../domain/variants/hexa-sort';

export interface CascadeAnimationFrame {
  readonly tilesByKey: ReadonlyMap<string, readonly string[]>;
  readonly activePlacement: SortPlacementAnimationDTO | null;
  readonly activeTransfer: SortTransferAnimationDTO | null;
  readonly activeClear: SortClearAnimationDTO | null;
  readonly clearedKeys: ReadonlySet<string>;
  readonly goalsDelta: number;
}

export interface PlayCascadeAnimationParams {
  readonly beforeBoard: IBoard<ColorStack, HexCoord, HexDirection>;
  readonly placedCoord: HexCoord;
  readonly placedTiles: readonly string[];
  readonly events: readonly GameEvent[];
  readonly moveNumber: number;
  readonly stepDelayMs: number;
  readonly isCancelled: () => boolean;
  readonly onFrame: (frame: CascadeAnimationFrame) => void;
  readonly onEvent?: (event: GameEvent) => void;
}

interface AnimationState {
  readonly working: Map<string, string[]>;
  goalsDelta: number;
  stepIndex: number;
}

function parseCoordKey(key: string): { readonly q: number; readonly r: number } | null {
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

export function hasAnimatableSortEvents(events: readonly GameEvent[]): boolean {
  return events.some(
    (e) =>
      e.type === SORT_EVENT_TYPES.CASCADE_TRANSFER ||
      e.type === SORT_EVENT_TYPES.STACK_CLEARED,
  );
}

interface ParsedTransferPayload {
  readonly fromKey: string;
  readonly toKey: string;
  readonly fromCoord: { readonly q: number; readonly r: number };
  readonly toCoord: { readonly q: number; readonly r: number };
  readonly count: number;
  readonly color: string;
}

function parseTransferPayload(event: GameEvent): ParsedTransferPayload | null {
  const payload = event.payload;
  if (!payload) return null;
  if (
    typeof payload.from !== 'string' ||
    typeof payload.to !== 'string' ||
    typeof payload.count !== 'number' ||
    typeof payload.color !== 'string' ||
    payload.count <= 0 ||
    payload.color.length === 0
  ) {
    return null;
  }
  const fromCoord = parseCoordKey(payload.from);
  const toCoord = parseCoordKey(payload.to);
  if (!fromCoord || !toCoord) return null;
  return {
    fromKey: payload.from,
    toKey: payload.to,
    fromCoord,
    toCoord,
    count: payload.count,
    color: payload.color,
  };
}

async function animateTransferEvent(
  event: GameEvent,
  anim: AnimationState,
  params: PlayCascadeAnimationParams,
): Promise<void> {
  const parsed = parseTransferPayload(event);
  if (!parsed) {
    return;
  }

  anim.stepIndex += 1;
  const fromStartHeight = (anim.working.get(parsed.fromKey) ?? []).length;
  const targetTiles = anim.working.get(parsed.toKey) ?? [];
  const toStartHeight = targetTiles.length;

  popTilesFromMap(anim.working, parsed.fromKey, parsed.count);
  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: null,
    activeTransfer: {
      id: `${params.moveNumber}-transfer-${anim.stepIndex}`,
      fromQ: parsed.fromCoord.q,
      fromR: parsed.fromCoord.r,
      toQ: parsed.toCoord.q,
      toR: parsed.toCoord.r,
      fromStartHeight,
      toStartHeight,
      color: parsed.color,
      count: parsed.count,
    },
    activeClear: null,
    clearedKeys: new Set(),
    goalsDelta: anim.goalsDelta,
  });

  await waitMs(params.stepDelayMs);
  if (params.isCancelled()) return;

  const added = Array.from({ length: parsed.count }, () => parsed.color);
  anim.working.set(parsed.toKey, [...targetTiles, ...added]);
  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: null,
    activeTransfer: null,
    activeClear: null,
    clearedKeys: new Set(),
    goalsDelta: anim.goalsDelta,
  });
  await waitMs(Math.round(params.stepDelayMs * 0.25));
}

interface ParsedClearPayload {
  readonly coordKey: string;
  readonly coord: { readonly q: number; readonly r: number };
  readonly count: number;
  readonly color: string;
}

function parseClearPayload(event: GameEvent): ParsedClearPayload | null {
  const payload = event.payload;
  if (!payload) return null;
  if (
    typeof payload.coord !== 'string' ||
    typeof payload.count !== 'number' ||
    typeof payload.color !== 'string' ||
    payload.count <= 0 ||
    payload.color.length === 0
  ) {
    return null;
  }
  const coord = parseCoordKey(payload.coord);
  if (!coord) return null;
  return { coordKey: payload.coord, coord, count: payload.count, color: payload.color };
}

async function animateClearEvent(
  event: GameEvent,
  anim: AnimationState,
  params: PlayCascadeAnimationParams,
): Promise<void> {
  const parsed = parseClearPayload(event);
  if (!parsed) {
    return;
  }

  anim.stepIndex += 1;
  const currentTiles = anim.working.get(parsed.coordKey) ?? [];
  const baseHeight = Math.max(0, currentTiles.length - parsed.count);

  // Remove the cleared run from the static board and launch the smooth pop-and-fade overlay
  popTilesFromMap(anim.working, parsed.coordKey, parsed.count);
  anim.goalsDelta += 1;
  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: null,
    activeTransfer: null,
    activeClear: {
      id: `${params.moveNumber}-clear-${anim.stepIndex}`,
      q: parsed.coord.q,
      r: parsed.coord.r,
      baseHeight,
      color: parsed.color,
      count: parsed.count,
    },
    clearedKeys: new Set(),
    goalsDelta: anim.goalsDelta,
  });

  await waitMs(Math.max(260, Math.round(params.stepDelayMs * 1.65)));
  if (params.isCancelled()) return;

  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: null,
    activeTransfer: null,
    activeClear: null,
    clearedKeys: new Set(),
    goalsDelta: anim.goalsDelta,
  });
}

/**
 * Replays visual drop-in placement, unstacking, in-flight transfer, stacking, and
 * smooth clear-pop frames derived strictly from domain resolution events (SRP).
 */
export async function playSortCascadeAnimation(
  params: PlayCascadeAnimationParams,
): Promise<void> {
  if (params.stepDelayMs <= 0) {
    return;
  }

  const anim: AnimationState = {
    working: cloneBoardTiles(params.beforeBoard),
    goalsDelta: 0,
    stepIndex: 0,
  };

  // Frame 0: smooth drop-in placement onto the empty target cell
  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: {
      id: `${params.moveNumber}-place`,
      q: params.placedCoord.q,
      r: params.placedCoord.r,
      tiles: [...params.placedTiles],
    },
    activeTransfer: null,
    activeClear: null,
    clearedKeys: new Set(),
    goalsDelta: 0,
  });
  await waitMs(Math.round(params.stepDelayMs * 0.8));
  if (params.isCancelled()) return;

  anim.working.set(params.placedCoord.key, [...params.placedTiles]);
  if (!hasAnimatableSortEvents(params.events)) {
    return;
  }

  params.onFrame({
    tilesByKey: snapshotTiles(anim.working),
    activePlacement: null,
    activeTransfer: null,
    activeClear: null,
    clearedKeys: new Set(),
    goalsDelta: 0,
  });
  await waitMs(Math.round(params.stepDelayMs * 0.25));

  for (const event of params.events) {
    if (params.isCancelled()) return;
    if (event.type === SORT_EVENT_TYPES.CASCADE_TRANSFER) {
      params.onEvent?.(event);
      await animateTransferEvent(event, anim, params);
    } else if (event.type === SORT_EVENT_TYPES.STACK_CLEARED) {
      params.onEvent?.(event);
      await animateClearEvent(event, anim, params);
    }
  }
}
