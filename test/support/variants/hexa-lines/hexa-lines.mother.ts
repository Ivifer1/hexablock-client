import { BoardBuilder } from '../../../../src/domain/board/board-builder';
import type {
  GenericBoardCellQuery,
  IBoard,
} from '../../../../src/domain/board/iboard';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../../src/domain/topology/hex-direction';
import { HexGeometryFactory } from '../../../../src/domain/topology/hex-geometry-factory';
import type {
  HexaLinesColor,
  ILinesGeometryStrategy,
  LinesPiece,
  LinesMove,
  LinesState,
} from '../../../../src/domain/variants/hexa-lines';
import {
  FakeTriangleCoord,
  FakeTriangleDirection,
  FakeTriangleGeometryFactory,
} from '../../../_support/board/fake-triangle-geometry';

export type HexLineAxis = 'horizontal' | 'vertical' | 'diagonal';

const hexFactory = new HexGeometryFactory();

/**
 * FakeTriangleLinesGeometryStrategy (Layer 3 Test Double)
 *
 * Proves OCP: plugging a triangular geometry strategy into LinesRules +
 * CompletedLinesDetectorService + LinesScoringPolicy works with zero changes
 * to generic or Lines domain code.
 */
export class FakeTriangleLinesGeometryStrategy implements ILinesGeometryStrategy<
  FakeTriangleCoord,
  FakeTriangleDirection
> {
  public translatePiece(
    anchor: FakeTriangleCoord,
    relativeCoords: readonly FakeTriangleCoord[],
  ): readonly FakeTriangleCoord[] {
    return relativeCoords.map(
      (offset) =>
        new FakeTriangleCoord(anchor.col + offset.col, anchor.row + offset.row),
    );
  }

  public rotatePiece(
    relativeCoords: readonly FakeTriangleCoord[],
  ): readonly FakeTriangleCoord[] {
    return relativeCoords;
  }

  public getAllLines<TCell>(
    board: IBoard<TCell, FakeTriangleCoord, FakeTriangleDirection>,
  ): readonly (readonly GenericBoardCellQuery<TCell, FakeTriangleCoord>[])[] {
    const lines: (readonly GenericBoardCellQuery<
      TCell,
      FakeTriangleCoord
    >[])[] = [];
    for (const coord of board.shape.allCoords()) {
      const prev = board.topology.getNeighbor(
        coord,
        FakeTriangleDirection.LEFT,
      );
      if (!board.hasCell(prev)) {
        lines.push(board.getLine(coord, FakeTriangleDirection.RIGHT));
      }
    }
    return lines;
  }
}

/**
 * HexaLinesMother (Layer 2 Object Mother)
 *
 * Supplies deterministic, named Lines pieces and board scenarios for Hex and Triangle grids.
 */
export class HexaLinesMother {
  public static singleCellHexPiece(
    id = 'dot-1',
    color: HexaLinesColor = 'cyan',
  ): LinesPiece<HexCoord> {
    return Object.freeze({
      id,
      color,
      relativeCoords: Object.freeze([HexCoord.ORIGIN]),
    });
  }

  public static bar3HexPiece(id = 'bar-3'): LinesPiece<HexCoord> {
    return Object.freeze({
      id,
      color: 'emerald',
      relativeCoords: Object.freeze([
        new HexCoord(0, 0),
        new HexCoord(1, 0),
        new HexCoord(2, 0),
      ]),
    });
  }

  public static singleCellTrianglePiece(
    id = 'tri-dot',
  ): LinesPiece<FakeTriangleCoord> {
    return Object.freeze({
      id,
      color: 'amber',
      relativeCoords: Object.freeze([new FakeTriangleCoord(0, 0)]),
    });
  }

  /**
   * Radius-2 hex board where the horizontal row r=0 has 4 of 5 cells filled;
   * placing a 1-cell piece at (0, 0) completes that single line.
   */
  public static hexBoardOneCellFromSingleLine(
    axis: HexLineAxis = 'horizontal',
  ): LinesState<HexCoord, HexDirection> {
    const builder = BoardBuilder.fromFactory<
      HexaLinesColor,
      HexCoord,
      HexDirection
    >(hexFactory).withRegularShape(2);
    const directions: Record<HexLineAxis, readonly [number, number]> = {
      horizontal: [1, 0],
      vertical: [0, 1],
      diagonal: [1, -1],
    };
    const [q, r] = directions[axis];
    for (const offset of [-2, -1, 1, 2]) {
      builder.withCell(new HexCoord(q * offset, r * offset), 'blue');
    }

    return Object.freeze({
      board: builder.build(),
      tray: Object.freeze([
        this.singleCellHexPiece('p1'),
        this.singleCellHexPiece('p2'),
        this.singleCellHexPiece('p3'),
      ]),
      score: 0,
      moveCount: 0,
      streak: 0,
      lastPlacedCellCount: 0,
      status: GameStatus.PLAYING,
    });
  }

  /**
   * Radius-2 hex board where both r=0 and q=0 are missing ONLY the center (0, 0).
   * Placing a 1-cell piece at (0, 0) clears 2 intersecting lines simultaneously (combo x2).
   */
  public static hexBoardOneCellFromDoubleCombo(): LinesState<
    HexCoord,
    HexDirection
  > {
    const builder = BoardBuilder.fromFactory<
      HexaLinesColor,
      HexCoord,
      HexDirection
    >(hexFactory)
      .withRegularShape(2)
      .withCell(new HexCoord(-2, 0), 'blue')
      .withCell(new HexCoord(-1, 0), 'blue')
      .withCell(new HexCoord(1, 0), 'blue')
      .withCell(new HexCoord(2, 0), 'blue')
      .withCell(new HexCoord(0, -2), 'amber')
      .withCell(new HexCoord(0, -1), 'amber')
      .withCell(new HexCoord(0, 1), 'amber')
      .withCell(new HexCoord(0, 2), 'amber');

    return Object.freeze({
      board: builder.build(),
      tray: Object.freeze([
        this.singleCellHexPiece('combo-p1'),
        this.singleCellHexPiece('combo-p2'),
        this.singleCellHexPiece('combo-p3'),
      ]),
      score: 0,
      moveCount: 0,
      streak: 0,
      lastPlacedCellCount: 0,
      status: GameStatus.PLAYING,
    });
  }

  /**
   * Radius-2 hex board with isolated empty cells so placing at (0, 0) clears 0 lines
   * and leaves no 3 consecutive horizontal cells for the remaining 3-cell bar -> LOST.
   */
  public static hexBoardAboutToLose(): LinesState<HexCoord, HexDirection> {
    const shape = hexFactory.createRegularShape(2);
    const builder = BoardBuilder.fromFactory<
      HexaLinesColor,
      HexCoord,
      HexDirection
    >(hexFactory).withRegularShape(2);

    // 5 Latin-square empty cells hit every Q, R, and S line (0 lines clear)
    // with at most 1 empty cell per row after placing at (0, 0) -> bar-3 cannot fit.
    const openKeys = new Set([
      new HexCoord(0, 0).key,
      new HexCoord(-2, 0).key,
      new HexCoord(-1, 2).key,
      new HexCoord(0, -1).key,
      new HexCoord(1, 1).key,
      new HexCoord(2, -2).key,
    ]);
    for (const coord of shape.allCoords()) {
      if (!openKeys.has(coord.key)) {
        builder.withCell(coord, 'violet');
      }
    }

    return Object.freeze({
      board: builder.build(),
      tray: Object.freeze([
        this.singleCellHexPiece('last-dot'),
        this.bar3HexPiece('too-big'),
        null,
      ]),
      score: 0,
      moveCount: 0,
      streak: 0,
      lastPlacedCellCount: 0,
      status: GameStatus.PLAYING,
    });
  }

  /**
   * Radius-2 triangular board where row 2 (3 cells: (0,2), (1,2), (2,2)) has 2 cells filled;
   * placing a 1-cell triangle piece at (2, 2) completes row 2.
   */
  public static triangleBoardOneCellFromRowClear(): LinesState<
    FakeTriangleCoord,
    FakeTriangleDirection
  > {
    const triFactory = new FakeTriangleGeometryFactory();
    const board = BoardBuilder.fromFactory<
      HexaLinesColor,
      FakeTriangleCoord,
      FakeTriangleDirection
    >(triFactory)
      .withRegularShape(2)
      .withCell(new FakeTriangleCoord(0, 2), 'emerald')
      .withCell(new FakeTriangleCoord(1, 2), 'emerald')
      .build();

    return Object.freeze({
      board,
      tray: Object.freeze([
        this.singleCellTrianglePiece('t1'),
        this.singleCellTrianglePiece('t2'),
        this.singleCellTrianglePiece('t3'),
      ]),
      score: 0,
      moveCount: 0,
      streak: 0,
      lastPlacedCellCount: 0,
      status: GameStatus.PLAYING,
    });
  }
  public static hexPlacement(
    trayIndex: number,
    q: number,
    r: number,
  ): LinesMove<HexCoord> {
    return Object.freeze({ trayIndex, anchor: new HexCoord(q, r) });
  }

  public static triangleLineCompletion(): LinesMove<FakeTriangleCoord> {
    return Object.freeze({ trayIndex: 0, anchor: new FakeTriangleCoord(2, 2) });
  }

  public static trayConsumptionMoves(): readonly LinesMove<HexCoord>[] {
    return [
      this.hexPlacement(0, 0, 1),
      this.hexPlacement(1, 0, -1),
      this.hexPlacement(2, 1, -1),
    ];
  }

  public static gameWithOverhangingBar(): LinesState<HexCoord, HexDirection> {
    const state = this.hexBoardOneCellFromSingleLine();
    return Object.freeze({
      ...state,
      tray: Object.freeze([this.bar3HexPiece(), ...state.tray.slice(1)]),
    });
  }

  public static repeatedPieceCells(): readonly HexCoord[] {
    return [new HexCoord(0, 0), new HexCoord(0, 0)];
  }
}
