import { GameEngine, MoveOutcome } from '../../../../src/domain/engine';
import { PredefinedPieceSource } from '../../../../src/domain/pieces/predefined-piece-source';
import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../../src/domain/topology/hex-direction';
import {
  HexaLinesVariantFactory,
  HexLinesGeometryStrategy,
  HexLinesPieceCatalogFactory,
  LinesPieceBuilder,
  LinesProgressModel,
  LinesRules,
  LinesScoringPolicy,
  type HexaLinesColor,
  type LinesMove,
  type LinesPiece,
  type LinesState,
} from '../../../../src/domain/variants/hexa-lines';
import {
  FakeTriangleCoord,
  FakeTriangleDirection,
} from '../../board/fake-triangle-geometry';
import { FakeTriangleLinesGeometryStrategy, HexaLinesMother } from './hexa-lines-mother';

/**
 * HexaLinesTestAPI (Layer 2 Testing API / Fluent Facade)
 *
 * Encapsulates HexaLinesVariantFactory, GameEngine, and Triangle Lines OCP wiring
 * so Layer 1 tests stay decoupled from src/** imports.
 */
export class HexaLinesTestAPI {
  private readonly factory = new HexaLinesVariantFactory();
  private hexEngine?: GameEngine<
    HexaLinesColor,
    LinesMove<HexCoord>,
    LinesState<HexCoord, HexDirection>
  >;
  private lastHexOutcome?: MoveOutcome<LinesState<HexCoord, HexDirection>>;

  private triEngine?: GameEngine<
    HexaLinesColor,
    LinesMove<FakeTriangleCoord>,
    LinesState<FakeTriangleCoord, FakeTriangleDirection>
  >;
  private lastTriOutcome?: MoveOutcome<LinesState<FakeTriangleCoord, FakeTriangleDirection>>;

  private constructor() {}

  public static create(): HexaLinesTestAPI {
    return new HexaLinesTestAPI();
  }

  public static statuses() {
    return GameStatus;
  }

  public givenStandardHexaLinesSession(seed = 42): this {
    const random = new SeededRandom(seed);
    const pieceSource = this.factory.createPieceSource(random);
    const rules = this.factory.createRules(random, pieceSource);
    const scoring = this.factory.createScoringPolicy();

    this.hexEngine = new GameEngine({
      rules,
      scoring,
      random,
      undoLimit: this.factory.createUndoLimit(),
    });
    this.hexEngine.start(this.factory.createInitialState(pieceSource));
    return this;
  }

  public givenCustomHexScenario(
    initialState: LinesState<HexCoord, HexDirection>,
    refillPieces: readonly LinesPiece<HexCoord>[] = [
      HexaLinesMother.singleCellHexPiece('refill-1'),
      HexaLinesMother.singleCellHexPiece('refill-2'),
      HexaLinesMother.singleCellHexPiece('refill-3'),
    ],
  ): this {
    const pieceSource = new PredefinedPieceSource(refillPieces);
    const rules = new LinesRules<HexCoord, HexDirection>({
      geometry: new HexLinesGeometryStrategy(),
      pieceSource,
    });
    this.hexEngine = new GameEngine({
      rules,
      scoring: new LinesScoringPolicy<HexCoord, HexDirection>(),
      undoLimit: this.factory.createUndoLimit(),
    });
    this.hexEngine.start(initialState);
    return this;
  }

  public givenHexBoardOneCellFromSingleLine(): this {
    return this.givenCustomHexScenario(HexaLinesMother.hexBoardOneCellFromSingleLine());
  }

  public givenHexBoardOneCellFromDoubleCombo(): this {
    return this.givenCustomHexScenario(HexaLinesMother.hexBoardOneCellFromDoubleCombo());
  }

  public givenHexBoardAboutToLose(): this {
    return this.givenCustomHexScenario(HexaLinesMother.hexBoardAboutToLose());
  }

  public givenTriangleLinesBoardOneCellFromRowClear(): this {
    const pieceSource = new PredefinedPieceSource([
      HexaLinesMother.singleCellTrianglePiece('r1'),
      HexaLinesMother.singleCellTrianglePiece('r2'),
      HexaLinesMother.singleCellTrianglePiece('r3'),
    ]);
    const rules = new LinesRules<FakeTriangleCoord, FakeTriangleDirection>({
      geometry: new FakeTriangleLinesGeometryStrategy(),
      pieceSource,
    });
    this.triEngine = new GameEngine({
      rules,
      scoring: new LinesScoringPolicy<FakeTriangleCoord, FakeTriangleDirection>(),
      undoLimit: this.factory.createUndoLimit(),
    });
    this.triEngine.start(HexaLinesMother.triangleBoardOneCellFromRowClear());
    return this;
  }

  public whenPlacingHexTrayPiece(trayIndex: number, q: number, r: number): this {
    this.lastHexOutcome = this.requireHexEngine().applyMove({
      trayIndex,
      anchor: new HexCoord(q, r),
    });
    return this;
  }

  public whenPlacingTriangleTrayPiece(trayIndex: number, col: number, row: number): this {
    this.lastTriOutcome = this.requireTriEngine().applyMove({
      trayIndex,
      anchor: new FakeTriangleCoord(col, row),
    });
    return this;
  }

  public get hexBoardCellCount(): number {
    return this.requireHexEngine().getState().board.cellCount;
  }

  public get hexOccupiedCount(): number {
    return this.requireHexEngine().getState().board.occupiedCount;
  }

  public get hexTrayAvailableCount(): number {
    return this.requireHexEngine().getState().tray.filter((p) => p !== null).length;
  }

  public get hexScore(): number {
    return this.requireHexEngine().getState().score;
  }

  public get hexStreak(): number {
    return this.requireHexEngine().getState().streak;
  }

  public get hexStatus(): GameStatus {
    return this.requireHexEngine().getState().status;
  }

  public get hexCanUndo(): boolean {
    return this.requireHexEngine().canUndo();
  }

  public get lastHexSucceeded(): boolean | undefined {
    return this.lastHexOutcome?.success;
  }

  public get lastHexMultiplier(): number | undefined {
    return this.lastHexOutcome?.scoreResult?.multiplier;
  }

  public get lastHexPointsEarned(): number | undefined {
    return this.lastHexOutcome?.scoreResult?.pointsEarned;
  }

  public get lastHexBreakdown(): Readonly<Record<string, number>> | undefined {
    return this.lastHexOutcome?.scoreResult?.breakdown;
  }

  public get hexProgressModelIsGoalCompleted(): boolean {
    const model = new LinesProgressModel<HexCoord, HexDirection>();
    return model.isGoalCompleted();
  }

  public get hexProgressModelStars(): number | undefined {
    const model = new LinesProgressModel<HexCoord, HexDirection>();
    return model.calculateStars();
  }

  public get triOccupiedCount(): number {
    return this.requireTriEngine().getState().board.occupiedCount;
  }

  public get triScore(): number {
    return this.requireTriEngine().getState().score;
  }

  public get lastTriSucceeded(): boolean | undefined {
    return this.lastTriOutcome?.success;
  }

  public buildHexCatalogSize(): number {
    return new HexLinesPieceCatalogFactory().createCatalog().length;
  }

  public tryBuildDuplicateCellPiece(): string | undefined {
    try {
      LinesPieceBuilder.create<HexCoord>()
        .withId('bad-piece')
        .withColor('cyan')
        .withCell(HexCoord.ORIGIN)
        .withCell(HexCoord.ORIGIN)
        .build();
      return undefined;
    } catch (err) {
      return (err as Error).message;
    }
  }

  private requireHexEngine() {
    if (!this.hexEngine) throw new Error('Hex engine not initialized');
    return this.hexEngine;
  }

  private requireTriEngine() {
    if (!this.triEngine) throw new Error('Triangle engine not initialized');
    return this.triEngine;
  }
}
