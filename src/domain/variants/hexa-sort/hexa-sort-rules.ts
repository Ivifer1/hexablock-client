import type { IPieceSource } from '../../pieces/ipiece-source';
import type { GameEvent } from '../../rules/game-event';
import { GameStatus } from '../../rules/game-status';
import type { IGameRules } from '../../rules/igame-rules';
import type { ResolutionResult } from '../../rules/resolution-result';
import type { ICoord } from '../../topology/icoord';
import { CascadeResolverService } from './cascade-resolver.service';
import type { ColorStack } from './color-stack';
import {
  HEXA_SORT_CLEAR_THRESHOLD,
  SORT_EVENT_TYPES,
  type SortMove,
  type SortState,
} from './hexa-sort-types';

export interface HexaSortRulesConfig<TCoord extends ICoord, TDirection> {
  readonly pieceSource: IPieceSource<ColorStack>;
  readonly cascadeResolver?: CascadeResolverService<TCoord, TDirection>;
  readonly clearThreshold?: number;
}

/**
 * HexaSortRules<TCoord, TDirection> (GoF Strategy implementing IGameRules)
 *
 * Validates single-stack placements onto empty cells, draws the next offered
 * stack from IPieceSource, runs deterministic cascade resolution, and evaluates
 * victory (goal reached) or defeat (board full with no legal moves).
 */
export class HexaSortRules<TCoord extends ICoord, TDirection>
  implements IGameRules<ColorStack, SortMove<TCoord>, SortState<TCoord, TDirection>>
{
  private readonly pieceSource: IPieceSource<ColorStack>;
  private readonly cascadeResolver: CascadeResolverService<TCoord, TDirection>;
  private readonly clearThreshold: number;

  public constructor(config: HexaSortRulesConfig<TCoord, TDirection>) {
    this.pieceSource = config.pieceSource;
    this.cascadeResolver =
      config.cascadeResolver ?? new CascadeResolverService<TCoord, TDirection>();
    this.clearThreshold = config.clearThreshold ?? HEXA_SORT_CLEAR_THRESHOLD;
  }

  public isValidMove(state: SortState<TCoord, TDirection>, move: SortMove<TCoord>): boolean {
    if (state.status !== GameStatus.PLAYING) {
      return false;
    }
    if (state.currentStack.isEmpty()) {
      return false;
    }
    if (!state.board.hasCell(move.target)) {
      return false;
    }
    return state.board.isEmpty(move.target);
  }

  public applyMove(
    state: SortState<TCoord, TDirection>,
    move: SortMove<TCoord>,
  ): SortState<TCoord, TDirection> {
    const nextBoard = state.board.setCell(move.target, state.currentStack);
    const nextStack = this.pieceSource.hasNext() ? this.pieceSource.next() : state.currentStack;

    return Object.freeze({
      ...state,
      board: nextBoard,
      currentStack: nextStack,
      moveCount: state.moveCount + 1,
      lastPlacedCoord: move.target,
      lastCascadeDepth: 0,
      lastTilesTransferred: 0,
      lastStacksCleared: 0,
      clearedStackCoords: Object.freeze([]),
    });
  }

  public resolve(
    state: SortState<TCoord, TDirection>,
  ): ResolutionResult<SortState<TCoord, TDirection>> {
    const cascade = this.cascadeResolver.resolve(
      state.board,
      state.lastPlacedCoord,
      this.clearThreshold,
    );

    const goalsCompleted = state.goalsCompleted + cascade.stacksCleared;
    const totalStacksCleared = state.totalStacksCleared + cascade.stacksCleared;

    const events: GameEvent[] = [
      Object.freeze({
        type: SORT_EVENT_TYPES.STACK_PLACED,
        payload: {
          target: state.lastPlacedCoord?.key ?? null,
        },
      }),
      ...cascade.events,
    ];

    if (goalsCompleted >= state.goalTarget) {
      events.push(
        Object.freeze({
          type: SORT_EVENT_TYPES.GOAL_REACHED,
          payload: {
            levelNumber: state.levelNumber,
            goalsCompleted,
            goalTarget: state.goalTarget,
          },
        }),
      );
    }

    const nextState: SortState<TCoord, TDirection> = Object.freeze({
      ...state,
      board: cascade.board,
      goalsCompleted,
      totalStacksCleared,
      lastCascadeDepth: cascade.cascadeDepth,
      lastTilesTransferred: cascade.tilesTransferred,
      lastStacksCleared: cascade.stacksCleared,
      clearedStackCoords: cascade.clearedStackCoords,
    });

    return Object.freeze({
      nextState,
      events: Object.freeze(events),
    });
  }

  public evaluateStatus(state: SortState<TCoord, TDirection>): GameStatus {
    if (state.goalsCompleted >= state.goalTarget) {
      return GameStatus.WON;
    }
    if (!this.hasValidMoves(state)) {
      return GameStatus.LOST;
    }
    return GameStatus.PLAYING;
  }

  public hasValidMoves(state: SortState<TCoord, TDirection>): boolean {
    return !state.board.isFull();
  }
}
