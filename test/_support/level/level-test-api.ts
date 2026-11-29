import { Board } from '../../../src/domain/board/board';
import {
  Level,
  LevelBuilder,
  LevelGoal,
  LevelId,
} from '../../../src/domain/level';
import { LevelIndex, VariantId } from '../../../src/domain/progress';
import { LevelBoardInitializationService } from '../../../src/domain/services/level-board-initialization.service';
import { BoardShape } from '../../../src/domain/topology/board-shape';
import { HexCoord } from '../../../src/domain/topology/hex-coord';
import { HexDirection } from '../../../src/domain/topology/hex-direction';
import { HexTopology } from '../../../src/domain/topology/hex-topology';
import {
  FakeTriangleCoord,
  FakeTriangleDirection,
  FakeTriangleGeometryFactory,
} from '../board/fake-triangle-geometry';
import { createFakeCell, FakeCell } from '../fake-cell';

/**
 * LevelTestAPI (Layer 2 Testing API)
 *
 * Encapsulates Level, LevelId, LevelGoal, LevelBuilder, and
 * LevelBoardInitializationService so Layer 1 tests stay decoupled from src/**.
 */
export class LevelTestAPI {
  private readonly hexInitializer = new LevelBoardInitializationService<
    FakeCell,
    string,
    HexCoord,
    HexDirection
  >();
  private readonly triangleInitializer = new LevelBoardInitializationService<
    FakeCell,
    string,
    FakeTriangleCoord,
    FakeTriangleDirection
  >();

  private builtHexLevel?: Level<FakeCell, string, HexCoord>;
  private initializedHexBoard?: Board<FakeCell, HexCoord, HexDirection>;
  private initializedTriangleBoard?: Board<
    FakeCell,
    FakeTriangleCoord,
    FakeTriangleDirection
  >;
  private capturedError?: Error;
  private idsEqual?: boolean;

  private constructor() {}

  public static create(): LevelTestAPI {
    return new LevelTestAPI();
  }

  public whenComparingIdenticalLevelIds(variant: string, levelNumber: number): this {
    const a = LevelId.of(VariantId.of(variant), LevelIndex.of(levelNumber));
    const b = LevelId.of(VariantId.of(variant), LevelIndex.of(levelNumber));
    this.idsEqual = a.equals(b);
    return this;
  }

  public whenCreatingInvalidGoal(type: string, targetCount: number): this {
    this.capturedError = undefined;
    try {
      LevelGoal.of(type, targetCount);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenBuildingHexLevelAndInitializingBoard(): this {
    this.capturedError = undefined;
    this.builtHexLevel = LevelBuilder.create<FakeCell, string, HexCoord>()
      .withId(VariantId.of('mode-puzzle'), LevelIndex.of(3))
      .withShape(BoardShape.hexagonal(2))
      .withInitialCell(HexCoord.ORIGIN, createFakeCell('seed-1', 10))
      .withInitialCell(new HexCoord(1, 0), createFakeCell('seed-2', 20))
      .withPieces(['piece-a', 'piece-b'])
      .withGoal(LevelGoal.of('CLEAR_STACKS', 5))
      .build();

    this.initializedHexBoard = this.hexInitializer.execute(
      this.builtHexLevel,
      new HexTopology(),
    );
    return this;
  }

  public whenBuildingTriangleLevelAndInitializingBoard(): this {
    this.capturedError = undefined;
    const factory = new FakeTriangleGeometryFactory();
    const triangleLevel = LevelBuilder.create<FakeCell, string, FakeTriangleCoord>()
      .withId(VariantId.of('mode-tri'), LevelIndex.of(1))
      .withShape(factory.createRegularShape(2))
      .withInitialCell(new FakeTriangleCoord(0, 0), createFakeCell('apex', 99))
      .withGoal(LevelGoal.of('COVER_ALL', 6))
      .build();

    this.initializedTriangleBoard = this.triangleInitializer.execute(
      triangleLevel,
      factory.createTopology(),
    );
    return this;
  }

  public whenBuildingEmptyLevelWithoutPiecesOrGoals(): this {
    this.capturedError = undefined;
    try {
      LevelBuilder.create<FakeCell, string, HexCoord>()
        .withId(VariantId.of('mode-puzzle'), LevelIndex.of(1))
        .withShape(BoardShape.hexagonal(2))
        .build();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenBuildingLevelWithOutOfBoundsInitialCell(): this {
    this.capturedError = undefined;
    try {
      LevelBuilder.create<FakeCell, string, HexCoord>()
        .withId(VariantId.of('mode-puzzle'), LevelIndex.of(1))
        .withShape(BoardShape.hexagonal(2))
        .withInitialCell(new HexCoord(9, 9), createFakeCell('bad', 1))
        .withGoal(LevelGoal.of('WIN', 1))
        .build();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenBuildingLevelWithDuplicateInitialCell(): this {
    this.capturedError = undefined;
    try {
      LevelBuilder.create<FakeCell, string, HexCoord>()
        .withId(VariantId.of('mode-puzzle'), LevelIndex.of(1))
        .withShape(BoardShape.hexagonal(2))
        .withInitialCell(HexCoord.ORIGIN, createFakeCell('c1', 1))
        .withInitialCell(HexCoord.ORIGIN, createFakeCell('c2', 2))
        .withGoal(LevelGoal.of('WIN', 1))
        .build();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public get areLevelIdsEqual(): boolean | undefined {
    return this.idsEqual;
  }

  public get levelKey(): string | undefined {
    return this.builtHexLevel?.id.key;
  }

  public get levelPieceCount(): number | undefined {
    return this.builtHexLevel?.pieces.length;
  }

  public get levelGoalCount(): number | undefined {
    return this.builtHexLevel?.goals.length;
  }

  public get hexBoardCellCount(): number | undefined {
    return this.initializedHexBoard?.cellCount;
  }

  public get hexBoardOccupiedCount(): number | undefined {
    return this.initializedHexBoard?.occupiedCount;
  }

  public hexBoardValueAt(q: number, r: number): number | undefined {
    return this.initializedHexBoard?.getCell(new HexCoord(q, r))?.value;
  }

  public get triangleBoardCellCount(): number | undefined {
    return this.initializedTriangleBoard?.cellCount;
  }

  public get triangleBoardOccupiedCount(): number | undefined {
    return this.initializedTriangleBoard?.occupiedCount;
  }

  public triangleBoardValueAt(col: number, row: number): number | undefined {
    return this.initializedTriangleBoard?.getCell(new FakeTriangleCoord(col, row))?.value;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }
}
