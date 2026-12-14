import {
  GameEngine,
  MoveFailureCode,
  MoveOutcome,
} from '../../../../src/domain/engine';
import { PredefinedPieceSource } from '../../../../src/domain/pieces/predefined-piece-source';
import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import { RandomMother } from '../../../_support/random/random-mother';
import { EndlessScoreProgressModel } from '../../../../src/domain/rules/endless-score-progress.model';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../../src/domain/topology/hex-direction';
import {
  HexaLinesVariantFactory,
  HexLinesGeometryStrategy,
  LinesRules,
  LinesScoringPolicy,
  type HexaLinesColor,
  type LinesMove,
  type LinesState,
} from '../../../../src/domain/variants/hexa-lines';
import {
  FakeTriangleCoord,
  FakeTriangleDirection,
} from '../../../_support/board/fake-triangle-geometry';
import {
  FakeTriangleLinesGeometryStrategy,
  HexaLinesMother,
  type HexLineAxis,
} from './hexa-lines.mother';

type HexState = LinesState<HexCoord, HexDirection>;
type TriangleState = LinesState<FakeTriangleCoord, FakeTriangleDirection>;

/** Real game rules behind named arrangements, parameterless actions and public assertions. */
export class HexaLinesTestAPI {
  private readonly factory = new HexaLinesVariantFactory();
  private hexEngine!: GameEngine<HexaLinesColor, LinesMove<HexCoord>, HexState>;
  private triangleEngine!: GameEngine<
    HexaLinesColor,
    LinesMove<FakeTriangleCoord>,
    TriangleState
  >;
  private initialState?: HexState;
  private preparedMove?: LinesMove<HexCoord>;
  private preparedTriangleMove?: LinesMove<FakeTriangleCoord>;
  private outcome?: MoveOutcome<HexState>;
  private triangleOutcome?: MoveOutcome<TriangleState>;
  private before?: ReturnType<HexaLinesTestAPI['observeGame']>;
  private goalCompleted?: boolean;
  private stars?: number;

  public static create(): HexaLinesTestAPI {
    return new HexaLinesTestAPI();
  }

  public givenNewStandardSession(): this {
    const random = new SeededRandom(RandomMother.DISTRIBUTION_SEED);
    const pieceSource = this.factory.createPieceSource(random);
    this.hexEngine = new GameEngine({
      rules: this.factory.createRules(random, pieceSource),
      scoring: this.factory.createScoringPolicy(),
      random,
      undoLimit: this.factory.createUndoLimit(),
    });
    this.initialState = this.factory.createInitialState(pieceSource);
    return this;
  }

  public givenLineMissingItsCenter(axis: HexLineAxis): this {
    return this.startHexGame(
      HexaLinesMother.hexBoardOneCellFromSingleLine(axis),
    );
  }
  public givenTwoLinesMissingTheirCenter(): this {
    return this.startHexGame(HexaLinesMother.hexBoardOneCellFromDoubleCombo());
  }
  public givenNoRoomForTheRemainingBar(): this {
    return this.startHexGame(HexaLinesMother.hexBoardAboutToLose());
  }
  public givenCenterPlacement(): this {
    this.preparedMove = HexaLinesMother.hexPlacement(0, 0, 0);
    return this;
  }
  public givenOutsidePlacement(): this {
    this.preparedMove = HexaLinesMother.hexPlacement(0, 99, 99);
    return this;
  }
  public givenOccupiedPlacement(): this {
    this.preparedMove = HexaLinesMother.hexPlacement(0, -2, 0);
    return this;
  }
  public givenOverhangingBarPlacement(): this {
    this.startHexGame(HexaLinesMother.gameWithOverhangingBar());
    this.preparedMove = HexaLinesMother.hexPlacement(0, 2, 0);
    return this;
  }

  public givenTrayWithUsedPieces(used: 0 | 1 | 2): this {
    this.startHexGame(HexaLinesMother.hexBoardOneCellFromSingleLine());
    const moves = HexaLinesMother.trayConsumptionMoves();
    for (const move of moves.slice(0, used)) this.hexEngine.applyMove(move);
    this.preparedMove = moves[used];
    return this;
  }
  public givenUsedSlotPreparedAgain(): this {
    this.givenTrayWithUsedPieces(1);
    this.preparedMove = HexaLinesMother.hexPlacement(0, 0, -1);
    return this;
  }

  public givenTriangularLineMissingOneCell(): this {
    const pieceSource = new PredefinedPieceSource([
      HexaLinesMother.singleCellTrianglePiece('refill-1'),
      HexaLinesMother.singleCellTrianglePiece('refill-2'),
      HexaLinesMother.singleCellTrianglePiece('refill-3'),
    ]);
    this.triangleEngine = new GameEngine({
      rules: new LinesRules({
        geometry: new FakeTriangleLinesGeometryStrategy(),
        pieceSource,
      }),
      scoring: new LinesScoringPolicy<
        FakeTriangleCoord,
        FakeTriangleDirection
      >(),
      undoLimit: this.factory.createUndoLimit(),
    });
    this.triangleEngine.start(
      HexaLinesMother.triangleBoardOneCellFromRowClear(),
    );
    this.preparedTriangleMove = HexaLinesMother.triangleLineCompletion();
    return this;
  }

  public whenSessionIsStarted(): this {
    if (!this.initialState)
      throw new Error('Prepare the initial game before starting');
    this.hexEngine.start(this.initialState);
    return this;
  }
  public whenPreparedPieceIsPlaced(): this {
    if (!this.preparedMove)
      throw new Error('Prepare the piece and its destination in Given');
    this.before = this.observeGame();
    this.outcome = this.hexEngine.applyMove(this.preparedMove);
    return this;
  }
  public whenPreparedTrianglePieceIsPlaced(): this {
    if (!this.preparedTriangleMove)
      throw new Error('Prepare the triangular placement in Given');
    this.triangleOutcome = this.triangleEngine.applyMove(
      this.preparedTriangleMove,
    );
    return this;
  }
  public whenEndlessProgressIsEvaluated(): this {
    const progress = new EndlessScoreProgressModel<LinesState<HexCoord, HexDirection>>();
    this.goalCompleted = progress.isGoalCompleted();
    this.stars = progress.calculateStars();
    return this;
  }

  public thenStandardGameShouldBeReady(): this {
    const state = this.hexEngine.getState();
    expect(state.board.cellCount).toBe(61);
    expect(state.board.occupiedCount).toBe(0);
    expect(state.tray.filter((piece) => piece !== null)).toHaveLength(3);
    expect(state.status).toBe(GameStatus.PLAYING);
    return this.thenUndoShouldRemainDisabled();
  }
  public thenPlacementShouldBeRejectedWithoutChanges(): this {
    expect(this.outcome?.success).toBe(false);
    expect(this.outcome?.failureReason?.code).toBe(
      MoveFailureCode.INVALID_MOVE,
    );
    expect(this.outcome?.events).toEqual([]);
    expect(this.before).toBeDefined();
    expect(this.observeGame()).toEqual(this.before);
    return this;
  }
  public thenSingleLineShouldBeCleared(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.hexEngine.getState();
    expect(state.board.occupiedCount).toBe(0);
    expect(state.streak).toBe(1);
    expect(state.score).toBe(110);
    expect(this.outcome?.scoreResult?.pointsEarned).toBe(110);
    expect(this.outcome?.scoreResult?.multiplier).toBe(1);
    expect(this.outcome?.scoreResult?.breakdown).toEqual({
      placement: 10,
      lines: 100,
      streak: 0,
    });
    return this;
  }
  public thenBothLinesShouldBeClearedWithCombo(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.hexEngine.getState().board.occupiedCount).toBe(0);
    expect(this.hexEngine.getState().score).toBe(410);
    expect(this.outcome?.scoreResult?.multiplier).toBe(2);
    expect(this.outcome?.scoreResult?.breakdown).toEqual({
      placement: 10,
      lines: 400,
      streak: 0,
    });
    return this;
  }
  public thenTrayShouldHaveUnusedPieces(count: number): this {
    expect(this.outcome?.success).toBe(true);
    expect(
      this.hexEngine.getState().tray.filter((piece) => piece !== null),
    ).toHaveLength(count);
    return this;
  }
  public thenTrayShouldBeReplenished(): this {
    this.thenTrayShouldHaveUnusedPieces(3);
    expect(this.hexEngine.getState().tray.map((piece) => piece?.id)).toEqual([
      'refill-1',
      'refill-2',
      'refill-3',
    ]);
    return this;
  }
  public thenUndoShouldRemainDisabled(): this {
    expect(this.hexEngine.canUndo()).toBe(false);
    return this;
  }
  public thenGameShouldBeLostWithEmptyCellsRemaining(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.hexEngine.getState().status).toBe(GameStatus.LOST);
    expect(this.hexEngine.getState().board.emptyCount).toBeGreaterThan(0);
    return this;
  }
  public thenTriangleLineShouldBeCleared(): this {
    expect(this.triangleOutcome?.success).toBe(true);
    expect(this.triangleEngine.getState().board.occupiedCount).toBe(0);
    expect(this.triangleEngine.getState().score).toBe(110);
    return this;
  }
  public thenEndlessProgressShouldHaveNoGoalsOrStars(): this {
    expect(this.goalCompleted).toBe(false);
    expect(this.stars).toBeUndefined();
    return this;
  }

  /** Public board/tray values make rejected moves observable without inspecting internals. */
  public observeGame() {
    const state = this.hexEngine.getState();
    return {
      score: state.score,
      moves: state.moveCount,
      status: state.status,
      streak: state.streak,
      boardSize: state.board.cellCount,
      lastPlacedCells: state.lastPlacedCellCount,
      cells: state.board
        .getOccupiedCells()
        .map(({ coord, content }) => ({ at: coord.key, content }))
        .sort((a, b) => a.at.localeCompare(b.at)),
      tray: state.tray.map((piece) =>
        piece === null
          ? null
          : {
              color: piece.color,
              cells: piece.relativeCoords.map((coord) => coord.key),
            },
      ),
      canUndo: this.hexEngine.canUndo(),
      canRedo: this.hexEngine.canRedo(),
    };
  }

  private startHexGame(state: HexState): this {
    const pieceSource = new PredefinedPieceSource([
      HexaLinesMother.singleCellHexPiece('refill-1'),
      HexaLinesMother.singleCellHexPiece('refill-2'),
      HexaLinesMother.singleCellHexPiece('refill-3'),
    ]);
    this.hexEngine = new GameEngine({
      rules: new LinesRules({
        geometry: new HexLinesGeometryStrategy(),
        pieceSource,
      }),
      scoring: new LinesScoringPolicy<HexCoord, HexDirection>(),
      undoLimit: this.factory.createUndoLimit(),
    });
    this.hexEngine.start(state);
    return this;
  }
}
