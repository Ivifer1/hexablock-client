import type { IBoard } from '../../board/iboard';
import type { GameEvent } from '../../rules/game-event';
import type { ICoord } from '../../topology/icoord';
import { ColorStack } from './color-stack';
import { HEXA_SORT_CLEAR_THRESHOLD, SORT_EVENT_TYPES } from './hexa-sort-types';

export interface CascadeResolutionOutput<TCoord extends ICoord, TDirection> {
  readonly board: IBoard<ColorStack, TCoord, TDirection>;
  readonly tilesTransferred: number;
  readonly stacksCleared: number;
  readonly cascadeDepth: number;
  readonly clearedStackCoords: readonly TCoord[];
  readonly events: readonly GameEvent[];
}

interface TransferCandidate<TCoord extends ICoord> {
  readonly from: TCoord;
  readonly to: TCoord;
  readonly transferCount: number;
  readonly targetCount: number;
  readonly priority: number;
}

const MAX_CASCADE_ITERATIONS = 128;

/**
 * CascadeResolverService<TCoord, TDirection> (Pure Domain Service)
 *
 * Resolves adjacent same-top-color stack transfers and >= 10 top-run clears
 * deterministically until equilibrium is reached.
 *
 * Tie-break policy:
 * 1. Larger top-run count receives the transfer.
 * 2. On equal counts, transfer toward the newly placed cell (lastPlacedCoord).
 * 3. Otherwise, transfer toward the most recently updated cell, falling back
 *    to deterministic coordinate key order.
 */
export class CascadeResolverService<TCoord extends ICoord, TDirection> {
  public resolve(
    initialBoard: IBoard<ColorStack, TCoord, TDirection>,
    lastPlacedCoord: TCoord | null,
    clearThreshold = HEXA_SORT_CLEAR_THRESHOLD,
  ): CascadeResolutionOutput<TCoord, TDirection> {
    let board = initialBoard;
    let tilesTransferred = 0;
    let stacksCleared = 0;
    let cascadeDepth = 0;
    const clearedStackCoords: TCoord[] = [];
    const events: GameEvent[] = [];
    const recency = new Map<string, number>();
    let tick = 1;

    if (lastPlacedCoord) {
      recency.set(lastPlacedCoord.key, tick);
    }

    for (let step = 0; step < MAX_CASCADE_ITERATIONS; step += 1) {
      const clearPass = this.clearCompletedStacks(board, clearThreshold);
      if (clearPass.clearedCount > 0) {
        board = clearPass.board;
        stacksCleared += clearPass.clearedCount;
        clearedStackCoords.push(...clearPass.clearedCoords);
        events.push(...clearPass.events);
        cascadeDepth += 1;
        for (const coord of clearPass.clearedCoords) {
          tick += 1;
          recency.set(coord.key, tick);
        }
        continue;
      }

      const candidate = this.findBestTransfer(board, lastPlacedCoord, recency);
      if (!candidate) {
        break;
      }

      const fromStack = board.getCell(candidate.from);
      const toStack = board.getCell(candidate.to);
      if (!fromStack || !toStack) {
        break;
      }

      const { popped, remaining } = fromStack.popTopRun();
      const mergedTarget = toStack.pushTiles(popped);

      board = remaining.isEmpty()
        ? board.clearCell(candidate.from)
        : board.setCell(candidate.from, remaining);
      board = board.setCell(candidate.to, mergedTarget);

      tilesTransferred += popped.length;
      cascadeDepth += 1;
      tick += 1;
      recency.set(candidate.to.key, tick);

      events.push(
        Object.freeze({
          type: SORT_EVENT_TYPES.CASCADE_TRANSFER,
          payload: {
            from: candidate.from.key,
            to: candidate.to.key,
            count: popped.length,
            color: popped[0],
            cascadeDepth,
          },
        }),
      );
    }

    return Object.freeze({
      board,
      tilesTransferred,
      stacksCleared,
      cascadeDepth,
      clearedStackCoords: Object.freeze(clearedStackCoords),
      events: Object.freeze(events),
    });
  }

  private clearCompletedStacks(
    board: IBoard<ColorStack, TCoord, TDirection>,
    clearThreshold: number,
  ): {
    readonly board: IBoard<ColorStack, TCoord, TDirection>;
    readonly clearedCount: number;
    readonly clearedCoords: readonly TCoord[];
    readonly events: readonly GameEvent[];
  } {
    let nextBoard = board;
    let clearedCount = 0;
    const clearedCoords: TCoord[] = [];
    const events: GameEvent[] = [];

    const occupied = [...board.getOccupiedCells()].sort((a, b) =>
      a.coord.key.localeCompare(b.coord.key),
    );

    for (const entry of occupied) {
      const current = nextBoard.getCell(entry.coord);
      if (!current || current.topRunLength() < clearThreshold) {
        continue;
      }

      const { popped, remaining } = current.popTopRun();
      nextBoard = remaining.isEmpty()
        ? nextBoard.clearCell(entry.coord)
        : nextBoard.setCell(entry.coord, remaining);
      clearedCount += 1;
      clearedCoords.push(entry.coord);
      events.push(
        Object.freeze({
          type: SORT_EVENT_TYPES.STACK_CLEARED,
          payload: {
            coord: entry.coord.key,
            color: popped[0],
            count: popped.length,
          },
        }),
      );
    }

    return { board: nextBoard, clearedCount, clearedCoords, events };
  }

  private findBestTransfer(
    board: IBoard<ColorStack, TCoord, TDirection>,
    lastPlacedCoord: TCoord | null,
    recency: ReadonlyMap<string, number>,
  ): TransferCandidate<TCoord> | null {
    const occupied = [...board.getOccupiedCells()].sort((a, b) =>
      a.coord.key.localeCompare(b.coord.key),
    );
    const seenPairs = new Set<string>();
    let best: TransferCandidate<TCoord> | null = null;

    for (const entry of occupied) {
      const colorA = entry.content.topColor();
      if (!colorA) {
        continue;
      }
      best = this.evaluateNeighborsForEntry(
        board,
        entry.coord,
        entry.content,
        { colorA, lastPlacedCoord, recency, seenPairs, currentBest: best },
      );
    }

    return best;
  }

  private evaluateNeighborsForEntry(
    board: IBoard<ColorStack, TCoord, TDirection>,
    coordA: TCoord,
    stackA: ColorStack,
    ctx: {
      readonly colorA: string;
      readonly lastPlacedCoord: TCoord | null;
      readonly recency: ReadonlyMap<string, number>;
      readonly seenPairs: Set<string>;
      readonly currentBest: TransferCandidate<TCoord> | null;
    },
  ): TransferCandidate<TCoord> | null {
    let best = ctx.currentBest;
    const neighbors = board.topology.getNeighbors(coordA);

    for (const neighborCoord of neighbors) {
      if (!board.hasCell(neighborCoord)) {
        continue;
      }
      const neighborStack = board.getCell(neighborCoord);
      if (!neighborStack || neighborStack.topColor() !== ctx.colorA) {
        continue;
      }

      const pairKey =
        coordA.key < neighborCoord.key
          ? `${coordA.key}|${neighborCoord.key}`
          : `${neighborCoord.key}|${coordA.key}`;
      if (ctx.seenPairs.has(pairKey)) {
        continue;
      }
      ctx.seenPairs.add(pairKey);

      const candidate = this.orientTransfer({
        coordA,
        runA: stackA.topRunLength(),
        coordB: neighborCoord,
        runB: neighborStack.topRunLength(),
        lastPlacedCoord: ctx.lastPlacedCoord,
        recency: ctx.recency,
      });

      if (!best || this.isBetterCandidate(candidate, best)) {
        best = candidate;
      }
    }

    return best;
  }

  private orientTransfer(input: {
    readonly coordA: TCoord;
    readonly runA: number;
    readonly coordB: TCoord;
    readonly runB: number;
    readonly lastPlacedCoord: TCoord | null;
    readonly recency: ReadonlyMap<string, number>;
  }): TransferCandidate<TCoord> {
    const aReceives = this.shouldFirstReceive(input);
    const to = aReceives ? input.coordA : input.coordB;
    const from = aReceives ? input.coordB : input.coordA;
    const targetCount = aReceives ? input.runA : input.runB;
    const transferCount = aReceives ? input.runB : input.runA;

    const involvesLastPlaced =
      input.lastPlacedCoord !== null &&
      (to.key === input.lastPlacedCoord.key || from.key === input.lastPlacedCoord.key);

    return {
      from,
      to,
      transferCount,
      targetCount,
      priority: involvesLastPlaced ? 1 : 0,
    };
  }

  private shouldFirstReceive(input: {
    readonly coordA: TCoord;
    readonly runA: number;
    readonly coordB: TCoord;
    readonly runB: number;
    readonly lastPlacedCoord: TCoord | null;
    readonly recency: ReadonlyMap<string, number>;
  }): boolean {
    if (input.runA !== input.runB) {
      return input.runA > input.runB;
    }
    if (input.lastPlacedCoord && input.coordA.key === input.lastPlacedCoord.key) {
      return true;
    }
    if (input.lastPlacedCoord && input.coordB.key === input.lastPlacedCoord.key) {
      return false;
    }
    const recA = input.recency.get(input.coordA.key) ?? 0;
    const recB = input.recency.get(input.coordB.key) ?? 0;
    if (recA !== recB) {
      return recA > recB;
    }
    return input.coordA.key < input.coordB.key;
  }

  private isBetterCandidate(
    next: TransferCandidate<TCoord>,
    current: TransferCandidate<TCoord>,
  ): boolean {
    if (next.priority !== current.priority) {
      return next.priority > current.priority;
    }
    if (next.targetCount !== current.targetCount) {
      return next.targetCount > current.targetCount;
    }
    if (next.transferCount !== current.transferCount) {
      return next.transferCount > current.transferCount;
    }
    if (next.to.key !== current.to.key) {
      return next.to.key < current.to.key;
    }
    return next.from.key < current.from.key;
  }
}
