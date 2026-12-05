import type { IBoard } from '../../board/iboard';
import type { BaseGameState } from '../../rules/game-state';
import type { IBoardShapeModifier } from '../../topology/board-shape-modifier';
import type { HexCoord } from '../../topology/hex-coord';
import type { ICoord } from '../../topology/icoord';
import type { ColorStack, HexaSortColor } from './color-stack';

export const HEXA_SORT_BOARD_RADIUS = 2;
export const HEXA_SORT_CLEAR_THRESHOLD = 10;

export const SORT_EVENT_TYPES = Object.freeze({
  STACK_PLACED: 'sort:stack-placed',
  CASCADE_TRANSFER: 'sort:cascade-transfer',
  STACK_CLEARED: 'sort:stack-cleared',
  GOAL_REACHED: 'sort:goal-reached',
});

export interface SortMove<TCoord extends ICoord> {
  readonly target: TCoord;
}

export interface SortState<TCoord extends ICoord, TDirection>
  extends BaseGameState<ColorStack, TCoord, TDirection> {
  readonly board: IBoard<ColorStack, TCoord, TDirection>;
  readonly currentStack: ColorStack;
  readonly goalsCompleted: number;
  readonly goalTarget: number;
  readonly clearThreshold: number;
  readonly levelNumber: number;
  readonly lastPlacedCoord: TCoord | null;
  readonly lastCascadeDepth: number;
  readonly lastTilesTransferred: number;
  readonly lastStacksCleared: number;
  readonly totalStacksCleared: number;
  readonly clearedStackCoords: readonly TCoord[];
}

export interface HexaSortBoardCellCoord {
  readonly q: number;
  readonly r: number;
}

export interface HexaSortInitialStack {
  readonly q: number;
  readonly r: number;
  readonly tiles: readonly HexaSortColor[];
}

export interface HexaSortLevelConfig {
  readonly levelNumber: number;
  readonly clearedStacks: number;
  readonly colors: readonly HexaSortColor[];
  readonly minHeight: number;
  readonly maxHeight: number;
  readonly maxSegmentsPerStack: number;
  readonly clearThreshold?: number;
  readonly seed: number;
  readonly boardCells?: readonly HexaSortBoardCellCoord[];
  readonly shapeModifiers?: readonly IBoardShapeModifier<HexCoord>[];
  readonly initialStacks?: readonly HexaSortInitialStack[];
}
