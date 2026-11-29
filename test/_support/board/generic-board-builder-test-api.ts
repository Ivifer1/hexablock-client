import {
  Board,
  BoardBuilder,
  BoardCell,
  HexBoard,
  HexBoardBuilder,
  IBoard,
} from '../../../src/domain/board';
import { GameEngine, UndoLimit } from '../../../src/domain/engine';
import { PredefinedPieceSource } from '../../../src/domain/pieces/predefined-piece-source';
import { GameStatus } from '../../../src/domain/rules/game-status';
import type { IGameVariantFactory } from '../../../src/domain/rules/igame-variant-factory';
import { IMergeable, tryMerge } from '../../../src/domain/rules/imergeable';
import type { IProgressModel } from '../../../src/domain/rules/iprogress-model';
import { BoardShape } from '../../../src/domain/topology/board-shape';
import { HexCoord } from '../../../src/domain/topology/hex-coord';
import { HexDirection } from '../../../src/domain/topology/hex-direction';
import { HexGeometryFactory } from '../../../src/domain/topology/hex-geometry-factory';
import { HexTopology } from '../../../src/domain/topology/hex-topology';
import { createFakeCell, FakeCell } from '../fake-cell';
import { FakeGameRules } from '../fake-game-rules';
import { createFakeGameState, FakeGameState, FakeMove } from '../fake-game-state';
import { FakeScoringPolicy } from '../fake-scoring-policy';
import {
  FakeTriangleCoord,
  FakeTriangleDirection,
  FakeTriangleGeometryFactory,
  FakeTriangleShape,
  FakeTriangleTopology,
} from './fake-triangle-geometry';

class FakeMergeableTile implements IMergeable<FakeMergeableTile> {
  public readonly rank: number;

  public constructor(rank: number) {
    this.rank = rank;
    Object.freeze(this);
  }

  public canMergeWith(other: FakeMergeableTile): boolean {
    return this.rank === other.rank;
  }

  public mergeWith(other: FakeMergeableTile): FakeMergeableTile {
    if (!this.canMergeWith(other)) {
      throw new Error('Incompatible tiles cannot be merged');
    }
    return new FakeMergeableTile(this.rank + other.rank);
  }
}

class FakeProgressModel implements IProgressModel<FakeGameState> {
  public extractScore(state: FakeGameState): number {
    return state.score;
  }

  public isGoalCompleted(state: FakeGameState): boolean {
    return state.status === GameStatus.WON;
  }

  public calculateStars(state: FakeGameState): number | undefined {
    return state.status === GameStatus.WON ? 3 : 0;
  }
}

class FakeVariantFactory
  implements
    IGameVariantFactory<
      FakeCell,
      FakeMove,
      FakeGameState,
      string,
      HexCoord,
      HexDirection
    >
{
  public createBoardShape(): BoardShape {
    return BoardShape.hexagonal(2);
  }

  public createTopology(): HexTopology {
    return new HexTopology();
  }

  public createRules(): FakeGameRules {
    return new FakeGameRules();
  }

  public createScoringPolicy(): FakeScoringPolicy {
    return new FakeScoringPolicy();
  }

  public createPieceSource(): PredefinedPieceSource<string> {
    return new PredefinedPieceSource(['P1', 'P2']);
  }

  public createUndoLimit(): UndoLimit {
    return UndoLimit.singleMove();
  }

  public createProgressModel(): IProgressModel<FakeGameState> {
    return new FakeProgressModel();
  }
}

/**
 * GenericBoardBuilderTestAPI (Layer 2 Testing API)
 *
 * Encapsulates generic Board, BoardBuilder, HexBoardBuilder, IMergeable,
 * IProgressModel, and IGameVariantFactory scenarios without exposing src/**
 * imports to Layer 1 clean tests.
 */
export class GenericBoardBuilderTestAPI {
  private triangleBoard?: Board<FakeCell, FakeTriangleCoord, FakeTriangleDirection>;
  private hexBoard?: HexBoard<FakeCell>;
  private lineLength?: number;
  private mergedRank?: number;
  private factoryScore?: number;
  private factoryCanUndoAfterTwoMoves?: boolean;
  private factoryGoalCompleted?: boolean;
  private factoryStars?: number;
  private cellEmptyBefore?: boolean;
  private cellOccupiedAfterPlace?: boolean;
  private cellValueAfterPlace?: number;
  private cellEmptyAfterClear?: boolean;
  private cellSameInstanceWhenClearingEmpty?: boolean;
  private iboardCellIsOccupied?: boolean;
  private capturedError?: Error;

  private constructor() {}

  public static create(): GenericBoardBuilderTestAPI {
    return new GenericBoardBuilderTestAPI();
  }

  public whenBuildingTriangleBoardWithPreloadedCells(): this {
    this.capturedError = undefined;
    const shape = new FakeTriangleShape([
      new FakeTriangleCoord(0, 0),
      new FakeTriangleCoord(1, 0),
      new FakeTriangleCoord(2, 0),
      new FakeTriangleCoord(0, 1),
    ]);
    this.triangleBoard = BoardBuilder.create<
      FakeCell,
      FakeTriangleCoord,
      FakeTriangleDirection
    >()
      .withShape(shape)
      .withTopology(new FakeTriangleTopology())
      .withCell(new FakeTriangleCoord(0, 0), createFakeCell('t0', 10))
      .withCell(new FakeTriangleCoord(2, 0), createFakeCell('t2', 30))
      .build();
    this.lineLength = this.triangleBoard.getLine(
      new FakeTriangleCoord(0, 0),
      FakeTriangleDirection.RIGHT,
    ).length;
    return this;
  }

  public whenBuildingBoardWithoutShape(): this {
    this.capturedError = undefined;
    try {
      BoardBuilder.create<FakeCell, FakeTriangleCoord, FakeTriangleDirection>()
        .withTopology(new FakeTriangleTopology())
        .build();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenBuildingBoardWithoutTopology(): this {
    this.capturedError = undefined;
    try {
      const shape = new FakeTriangleShape([new FakeTriangleCoord(0, 0)]);
      BoardBuilder.create<FakeCell, FakeTriangleCoord, FakeTriangleDirection>()
        .withShape(shape)
        .build();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenBuildingHexBoardWithHexBuilder(): this {
    this.capturedError = undefined;
    this.hexBoard = HexBoardBuilder.create<FakeCell>()
      .withShape(BoardShape.hexagonal(2))
      .withCell(HexCoord.ORIGIN, createFakeCell('center', 42))
      .withCell(new HexCoord(1, 0), createFakeCell('east', 8))
      .build();
    return this;
  }

  public whenBuildingHexBoardWithOutOfBoundsCell(): this {
    this.capturedError = undefined;
    try {
      HexBoardBuilder.create<FakeCell>()
        .withShape(BoardShape.hexagonal(2))
        .withCell(new HexCoord(9, 9), createFakeCell('bad', 1))
        .build();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenBuildingRegularTriangleBoardViaFactory(radius: number): this {
    this.capturedError = undefined;
    this.triangleBoard = BoardBuilder.fromFactory<
      FakeCell,
      FakeTriangleCoord,
      FakeTriangleDirection
    >(new FakeTriangleGeometryFactory())
      .withRegularShape(radius)
      .withCell(new FakeTriangleCoord(0, 0), createFakeCell('apex', 99))
      .build();
    return this;
  }

  public whenBuildingRegularHexBoardViaFactory(radius: number): this {
    this.capturedError = undefined;
    const hexBoardViaGeneric = BoardBuilder.fromFactory<
      FakeCell,
      HexCoord,
      HexDirection
    >(new HexGeometryFactory())
      .withRegularShape(radius)
      .withCell(HexCoord.ORIGIN, createFakeCell('hub', 7))
      .build();
    this.hexBoard = HexBoardBuilder.create<FakeCell>(new HexGeometryFactory())
      .withRegularHexagon(radius)
      .withCell(HexCoord.ORIGIN, createFakeCell('hub', hexBoardViaGeneric.getCell(HexCoord.ORIGIN)?.value ?? 0))
      .build();
    return this;
  }

  public whenCallingWithRegularShapeWithoutGeometryFactory(): this {
    this.capturedError = undefined;
    try {
      BoardBuilder.create<FakeCell, FakeTriangleCoord, FakeTriangleDirection>()
        .withRegularShape(2)
        .build();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenTransitioningBoardCellThroughEmptyAndOccupiedStates(): this {
    const emptyCell = BoardCell.empty<FakeCell, HexCoord>(HexCoord.ORIGIN);
    this.cellEmptyBefore = emptyCell.isEmpty();
    this.cellSameInstanceWhenClearingEmpty = emptyCell.clear() === emptyCell;

    const occupiedCell = emptyCell.place(createFakeCell('p1', 77));
    this.cellOccupiedAfterPlace = occupiedCell.isOccupied();
    this.cellValueAfterPlace = occupiedCell.content?.value;

    const clearedCell = occupiedCell.clear();
    this.cellEmptyAfterClear = clearedCell.isEmpty();

    const boardAsInterface: IBoard<FakeCell, HexCoord, HexDirection> =
      HexBoardBuilder.create<FakeCell>()
        .withRegularHexagon(2)
        .withCell(HexCoord.ORIGIN, createFakeCell('p2', 55))
        .build();
    this.iboardCellIsOccupied =
      boardAsInterface.getBoardCell(HexCoord.ORIGIN)?.isOccupied() ?? false;
    return this;
  }

  public whenMergingTiles(firstRank: number, secondRank: number): this {
    const merged = tryMerge(
      new FakeMergeableTile(firstRank),
      new FakeMergeableTile(secondRank),
    );
    this.mergedRank = merged?.rank;
    return this;
  }

  public whenAssemblingEngineFromAbstractFactoryAndPlayingTwoMoves(): this {
    const factory = new FakeVariantFactory();
    const board = HexBoardBuilder.create<FakeCell>()
      .withShape(factory.createBoardShape())
      .withTopology(factory.createTopology())
      .build();

    const engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: factory.createRules(),
      scoring: factory.createScoringPolicy(),
      undoLimit: factory.createUndoLimit(),
    });
    engine.start(createFakeGameState({ board, targetScore: 25 }));
    engine.applyMove({ coord: HexCoord.ORIGIN, cell: createFakeCell('m1', 10) });
    engine.applyMove({ coord: new HexCoord(1, 0), cell: createFakeCell('m2', 15) });

    const progressModel = factory.createProgressModel();
    const finalState = engine.getState();
    this.factoryScore = progressModel.extractScore(finalState);
    this.factoryGoalCompleted = progressModel.isGoalCompleted(finalState);
    this.factoryStars = progressModel.calculateStars(finalState);

    engine.undo();
    this.factoryCanUndoAfterTwoMoves = engine.canUndo();
    return this;
  }

  public get triangleCellCount(): number | undefined {
    return this.triangleBoard?.cellCount;
  }

  public get triangleOccupiedCount(): number | undefined {
    return this.triangleBoard?.occupiedCount;
  }

  public get triangleEmptyCount(): number | undefined {
    return this.triangleBoard?.emptyCount;
  }

  public get triangleLineLength(): number | undefined {
    return this.lineLength;
  }

  public triangleValueAt(col: number, row: number): number | undefined {
    return this.triangleBoard?.getCell(new FakeTriangleCoord(col, row))?.value;
  }

  public get hexBoardCellCount(): number | undefined {
    return this.hexBoard?.cellCount;
  }

  public get hexBoardOccupiedCount(): number | undefined {
    return this.hexBoard?.occupiedCount;
  }

  public hexValueAt(q: number, r: number): number | undefined {
    return this.hexBoard?.getCell(new HexCoord(q, r))?.value;
  }

  public get mergedTileRank(): number | undefined {
    return this.mergedRank;
  }

  public get factoryEvaluatedScore(): number | undefined {
    return this.factoryScore;
  }

  public get factoryEvaluatedGoalCompleted(): boolean | undefined {
    return this.factoryGoalCompleted;
  }

  public get factoryEvaluatedStars(): number | undefined {
    return this.factoryStars;
  }

  public get factoryHasMoreUndoAfterSingleStep(): boolean | undefined {
    return this.factoryCanUndoAfterTwoMoves;
  }

  public get wasCellEmptyBeforePlace(): boolean | undefined {
    return this.cellEmptyBefore;
  }

  public get wasCellOccupiedAfterPlace(): boolean | undefined {
    return this.cellOccupiedAfterPlace;
  }

  public get placedCellValue(): number | undefined {
    return this.cellValueAfterPlace;
  }

  public get wasCellEmptyAfterClear(): boolean | undefined {
    return this.cellEmptyAfterClear;
  }

  public get wasClearingEmptyCellNoOp(): boolean | undefined {
    return this.cellSameInstanceWhenClearingEmpty;
  }

  public get wasBoardCellOccupiedThroughIBoard(): boolean | undefined {
    return this.iboardCellIsOccupied;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }
}
