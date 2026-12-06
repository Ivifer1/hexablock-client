import type { IBoard } from '../../board/iboard';
import type { IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import type { GameEvent } from '../../rules/game-event';
import { GameStatus } from '../../rules/game-status';
import type { IGameRules } from '../../rules/igame-rules';
import type { ResolutionResult } from '../../rules/resolution-result';
import type { ICoord } from '../../topology/icoord';
import {
  DEFAULT_MILESTONE_TARGET,
  MERGE_EVENT_TYPES,
  type HexaMergeRulesConfig,
  type MergeMove,
  type MergeState,
  type MergeTileMovement,
} from './hexa-merge-types';
import type { IMergeSlideGeometryStrategy } from './imerge-slide-geometry.strategy';
import { LineSlideResolverService } from './line-slide-resolver.service';
import type { MergeTile } from './merge-tile';

export interface HexaMergeRulesDeps<TCoord extends ICoord, TDirection> {
  readonly geometry: IMergeSlideGeometryStrategy<TCoord, TDirection>;
  readonly pieceSource: IPieceSource<MergeTile>;
  readonly random: IRandom;
  readonly lineResolver?: LineSlideResolverService;
  readonly config?: HexaMergeRulesConfig;
}

/**
 * HexaMergeRules<TCoord, TDirection> (GoF Strategy implementing IGameRules)
 *
 * Geometry-agnostic rules for Hexa Merge (FR-019..FR-022, FR-024):
 * - Validates that sliding along move.direction changes at least one cell.
 * - Compacts and single-merges every line via LineSlideResolverService.
 * - Spawns 1 seeded tile on a random empty cell after every valid slide.
 * - Emits domain events (moved, merged, spawned, milestone reached).
 * - Continues endless play past 2048 by default (configurable via stopOnTarget).
 */
export class HexaMergeRules<TCoord extends ICoord, TDirection>
  implements IGameRules<MergeTile, MergeMove<TDirection>, MergeState<TCoord, TDirection>>
{
  private readonly geometry: IMergeSlideGeometryStrategy<TCoord, TDirection>;
  private readonly pieceSource: IPieceSource<MergeTile>;
  private readonly random: IRandom;
  private readonly lineResolver: LineSlideResolverService;
  private readonly milestoneTarget: number;
  private readonly stopOnTarget: boolean;

  public constructor(deps: HexaMergeRulesDeps<TCoord, TDirection>) {
    this.geometry = deps.geometry;
    this.pieceSource = deps.pieceSource;
    this.random = deps.random;
    this.lineResolver = deps.lineResolver ?? new LineSlideResolverService();
    this.milestoneTarget = deps.config?.milestoneTarget ?? DEFAULT_MILESTONE_TARGET;
    this.stopOnTarget = deps.config?.stopOnTarget ?? false;
  }

  public isValidMove(
    state: MergeState<TCoord, TDirection>,
    move: MergeMove<TDirection>,
  ): boolean {
    if (state.status !== GameStatus.PLAYING) {
      return false;
    }
    return this.canSlideInDirection(state.board, move.direction);
  }

  public applyMove(
    state: MergeState<TCoord, TDirection>,
    move: MergeMove<TDirection>,
  ): MergeState<TCoord, TDirection> {
    const lines = this.geometry.getSlideLines(state.board, move.direction);
    const placements: [TCoord, MergeTile][] = [];
    const movements: MergeTileMovement[] = [];
    const mergedKeys: string[] = [];
    let turnMergeScore = 0;
    let highestTile = state.highestTile;

    for (const line of lines) {
      const result = this.lineResolver.resolveLine(line.map((cell) => cell.content));
      highestTile = this.appendLinePlacements(line, result.cells, placements, highestTile);
      this.appendLineMovements(line, result.movements, movements);

      for (const mergedIndex of result.mergedIndices) {
        mergedKeys.push(line[mergedIndex].coord.key);
      }
      for (const mergedTile of result.mergedItems) {
        turnMergeScore += mergedTile.value;
      }
    }

    const nextBoard = state.board.clear().setCells(placements);
    const previousMergedKeys = new Set(state.lastMergedKeys);
    const reusedPreviousMergedTile =
      mergedKeys.length > 0 &&
      movements.some((movement) => movement.merged && previousMergedKeys.has(movement.fromKey));
    const mergeChainCount =
      mergedKeys.length === 0
        ? 0
        : reusedPreviousMergedTile
          ? state.mergeChainCount + 1
          : 1;

    return Object.freeze({
      ...state,
      board: nextBoard,
      moveCount: state.moveCount + 1,
      highestTile,
      lastTurnMergeScore: turnMergeScore,
      mergeChainCount,
      lastMovements: Object.freeze(movements),
      lastMergedKeys: Object.freeze(mergedKeys),
      lastSpawnedKey: null,
      lastMilestoneReached: null,
    });
  }

  public resolve(
    state: MergeState<TCoord, TDirection>,
  ): ResolutionResult<MergeState<TCoord, TDirection>> {
    const events: GameEvent[] = [];

    if (state.lastMergedKeys.length > 0) {
      events.push(
        Object.freeze({
          type: MERGE_EVENT_TYPES.TILES_MERGED,
          payload: Object.freeze({
            mergeCount: state.lastMergedKeys.length,
            mergeChain: state.mergeChainCount,
            mergeScore: state.lastTurnMergeScore,
            mergedKeys: state.lastMergedKeys,
            highestTile: state.highestTile,
          }),
        }),
      );
    } else {
      events.push(
        Object.freeze({
          type: MERGE_EVENT_TYPES.TILES_MOVED,
          payload: Object.freeze({ moveCount: state.moveCount }),
        }),
      );
    }

    const milestoneUpdate = this.evaluateMilestone(state, events);
    const spawnUpdate = this.spawnNextTile(state.board, state.highestTile, events);

    const nextState: MergeState<TCoord, TDirection> = Object.freeze({
      ...state,
      board: spawnUpdate.board,
      highestTile: spawnUpdate.highestTile,
      unlockedMilestones: milestoneUpdate.unlockedMilestones,
      lastMilestoneReached: milestoneUpdate.lastMilestoneReached,
      lastSpawnedKey: spawnUpdate.spawnedKey,
    });

    return Object.freeze({
      nextState,
      events: Object.freeze(events),
    });
  }

  public evaluateStatus(state: MergeState<TCoord, TDirection>): GameStatus {
    if (this.stopOnTarget && state.highestTile >= this.milestoneTarget) {
      return GameStatus.WON;
    }
    if (!this.hasValidMoves(state)) {
      return GameStatus.LOST;
    }
    return GameStatus.PLAYING;
  }

  public hasValidMoves(state: MergeState<TCoord, TDirection>): boolean {
    if (state.board.emptyCount > 0) {
      return true;
    }
    for (const direction of this.geometry.getDirections()) {
      if (this.canSlideInDirection(state.board, direction)) {
        return true;
      }
    }
    return false;
  }

  private appendLineMovements(
    line: readonly { readonly coord: TCoord }[],
    lineMovements: readonly {
      readonly fromIndex: number;
      readonly toIndex: number;
      readonly item: MergeTile;
      readonly merged: boolean;
    }[],
    movements: MergeTileMovement[],
  ): void {
    for (const movement of lineMovements) {
      movements.push(
        Object.freeze({
          fromKey: line[movement.fromIndex].coord.key,
          toKey: line[movement.toIndex].coord.key,
          value: movement.item.value,
          merged: movement.merged,
        }),
      );
    }
  }

  private appendLinePlacements(
    line: readonly { readonly coord: TCoord }[],
    cells: readonly (MergeTile | undefined)[],
    placements: [TCoord, MergeTile][],
    currentHighest: number,
  ): number {
    let highestTile = currentHighest;
    for (let i = 0; i < line.length; i += 1) {
      const tile = cells[i];
      if (tile === undefined) {
        continue;
      }
      placements.push([line[i].coord, tile]);
      if (tile.value > highestTile) {
        highestTile = tile.value;
      }
    }
    return highestTile;
  }

  private canSlideInDirection(
    board: IBoard<MergeTile, TCoord, TDirection>,
    direction: TDirection,
  ): boolean {
    const lines = this.geometry.getSlideLines(board, direction);
    for (const line of lines) {
      const result = this.lineResolver.resolveLine(line.map((cell) => cell.content));
      if (result.moved) {
        return true;
      }
    }
    return false;
  }

  private evaluateMilestone(
    state: MergeState<TCoord, TDirection>,
    events: GameEvent[],
  ): {
    readonly unlockedMilestones: readonly number[];
    readonly lastMilestoneReached: number | null;
  } {
    if (state.highestTile < this.milestoneTarget) {
      return {
        unlockedMilestones: state.unlockedMilestones,
        lastMilestoneReached: null,
      };
    }

    if (state.unlockedMilestones.includes(state.highestTile)) {
      return {
        unlockedMilestones: state.unlockedMilestones,
        lastMilestoneReached: null,
      };
    }

    const updated = Object.freeze([...state.unlockedMilestones, state.highestTile]);
    events.push(
      Object.freeze({
        type: MERGE_EVENT_TYPES.MILESTONE_REACHED,
        payload: Object.freeze({ value: state.highestTile }),
      }),
    );

    return {
      unlockedMilestones: updated,
      lastMilestoneReached: state.highestTile,
    };
  }

  private spawnNextTile(
    board: IBoard<MergeTile, TCoord, TDirection>,
    currentHighest: number,
    events: GameEvent[],
  ): {
    readonly board: IBoard<MergeTile, TCoord, TDirection>;
    readonly highestTile: number;
    readonly spawnedKey: string | null;
  } {
    const emptyCoords = board.getEmptyCoords();
    if (emptyCoords.length === 0 || !this.pieceSource.hasNext()) {
      return { board, highestTile: currentHighest, spawnedKey: null };
    }

    const targetCoord = emptyCoords[this.random.nextIndex(emptyCoords.length)];
    const tile = this.pieceSource.next();
    const nextBoard = board.setCell(targetCoord, tile);

    events.push(
      Object.freeze({
        type: MERGE_EVENT_TYPES.TILE_SPAWNED,
        payload: Object.freeze({
          coordKey: targetCoord.key,
          value: tile.value,
        }),
      }),
    );

    return {
      board: nextBoard,
      highestTile: Math.max(currentHighest, tile.value),
      spawnedKey: targetCoord.key,
    };
  }
}
