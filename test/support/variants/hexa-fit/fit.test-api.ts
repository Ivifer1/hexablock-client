import {
  GameEngine,
  MoveFailureCode,
  type MoveOutcome,
} from '../../../../src/domain/engine';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../../src/domain/topology/hex-direction';
import {
  FIT_EVENT_TYPES,
  HexaFitVariantFactory,
  type FitCell,
  type FitMove,
  type FitState,
  type HexaFitLevelConfig,
} from '../../../../src/domain/variants/hexa-fit';
import { FitLevelMother } from './fit-level.mother';

type PuzzleState = FitState<HexCoord, HexDirection>;
type Observation = ReturnType<FitTestAPI['observeGame']>;

/** Exercises real Fit rules and engine; assertions depend only on public results. */
export class FitTestAPI {
  private factory!: HexaFitVariantFactory;
  private engine!: GameEngine<FitCell, FitMove<HexCoord>, PuzzleState>;
  private level!: HexaFitLevelConfig;
  private solution: readonly FitMove<HexCoord>[] = [];
  private preparedMove?: FitMove<HexCoord>;
  private outcome?: MoveOutcome<PuzzleState>;
  private historyOutcomes: MoveOutcome<PuzzleState>[] = [];
  private before?: Observation;
  private initial?: Observation;
  private afterSecondAction?: Observation;
  private secondActionOutcome?: MoveOutcome<PuzzleState>;
  private elapsedSeconds = 0;
  private nextSolutionIndex = 0;
  private expectedFinalMoves = 3;

  public static create(): FitTestAPI {
    return new FitTestAPI();
  }
  public givenSimplePuzzle(): this {
    return this.configure(
      FitLevelMother.simpleSevenCellHoneycomb(),
      FitLevelMother.sevenCellSolution(),
    );
  }
  public givenOutsidePlacement(): this {
    this.preparedMove = FitLevelMother.placement('p1', 2, 0, 0);
    return this;
  }
  public givenFirstPieceAlreadyPlaced(): this {
    this.applyArrangement(FitLevelMother.placement('p1', 0, 0, 0));
    return this;
  }
  public givenOverlappingPlacement(): this {
    this.preparedMove = FitLevelMother.placement('p2', 0, 0, 0);
    return this;
  }
  public givenSecondPieceRotation(): this {
    this.preparedMove = FitLevelMother.rotation();
    return this;
  }
  public givenSecondPieceAlreadyRotated(): this {
    this.applyArrangement(FitLevelMother.rotation());
    return this;
  }
  public givenRotatedSecondPiecePlacement(): this {
    this.preparedMove = FitLevelMother.placement('p2', -1, 1);
    return this;
  }
  public givenFirstPieceRemoval(): this {
    this.preparedMove = FitLevelMother.removal();
    return this;
  }
  public givenSolutionWithPlacedPieces(count: 0 | 1 | 2): this {
    for (const move of this.solution.slice(0, count))
      this.applyArrangement(move);
    this.nextSolutionIndex = count;
    return this;
  }
  public givenNextSolutionPlacement(): this {
    this.preparedMove = this.solution[this.nextSolutionIndex];
    return this;
  }
  public givenElapsedSeconds(seconds: number): this {
    this.elapsedSeconds = seconds;
    return this;
  }

  public givenFinishAfterMovesAndSeconds(moves: number, seconds: number): this {
    this.givenSimplePuzzle();
    // A full turn preserves orientation but still counts as a player action.
    for (let i = 0; i < moves - 3; i += 1)
      this.applyArrangement(FitLevelMother.rotation('p3', 6));
    this.givenSolutionWithPlacedPieces(2).givenNextSolutionPlacement();
    this.elapsedSeconds = seconds;
    this.expectedFinalMoves = moves;
    return this;
  }

  public givenFourActionsPlayed(): this {
    this.givenSimplePuzzle();
    this.initial = this.observeGame();
    for (const [index, move] of FitLevelMother.historyMoves().entries()) {
      const result = this.applyArrangement(move);
      if (index === 1) {
        this.afterSecondAction = this.observeGame();
        this.secondActionOutcome = result;
      }
    }
    if (this.engine.getState().moveCount !== 4 || !this.engine.canUndo()) {
      throw new Error('Failed to arrange four Fit actions for history scenario');
    }
    return this;
  }
  public givenThoseActionsAlreadyUndone(): this {
    for (let i = 0; i < 4; i += 1) {
      if (!this.engine.undo().success) {
        throw new Error(`Failed to undo Fit action #${i + 1} during Given`);
      }
    }
    return this;
  }
  public givenOfficialLevelReadyForLastPlacement(levelNumber: number): this {
    const level = FitLevelMother.officialLevel(levelNumber);
    if (!level.solution) {
      throw new Error(`Official Fit level ${levelNumber} is missing a solution`);
    }
    const solution = FitLevelMother.officialSolution(level);
    if (solution.length === 0) {
      throw new Error(`Official Fit level ${levelNumber} solution is empty`);
    }
    this.configure(level, solution);
    for (const move of solution.slice(0, -1)) this.applyArrangement(move);
    this.preparedMove = solution[solution.length - 1];
    this.expectedFinalMoves = solution.length;
    this.elapsedSeconds = 1;
    return this;
  }

  public whenPreparedMoveIsApplied(): this {
    if (!this.preparedMove) throw new Error('Prepare the Fit move in Given');
    this.before = this.observeGame();
    this.outcome = this.engine.applyMove(this.preparedMove);
    return this;
  }
  public whenAllFourActionsAreUndone(): this {
    this.historyOutcomes = [];
    for (let i = 0; i < 4; i += 1) {
      const result = this.engine.undo();
      this.historyOutcomes.push(result);
      this.outcome = result;
    }
    return this;
  }
  public whenFirstTwoActionsAreRedone(): this {
    this.historyOutcomes = [];
    for (let i = 0; i < 2; i += 1) {
      const result = this.engine.redo();
      this.historyOutcomes.push(result);
      this.outcome = result;
    }
    return this;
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
  public thenSecondPieceShouldBeRotatedInTray(): this {
    const state = this.engine.getState();
    expect(this.outcome?.success).toBe(true);
    expect(state.moveCount).toBe(1);
    expect(state.board.occupiedCount).toBe(0);
    expect(state.trayPieces).toHaveLength(3);
    expect(
      state.trayPieces.find((piece) => piece.id === 'p2')?.rotationSteps,
    ).toBe(1);
    return this.thenEventShouldBeReported(FIT_EVENT_TYPES.PIECE_ROTATED);
  }
  public thenRotatedPieceShouldOccupyItsExpectedCells(): this {
    const state = this.engine.getState();
    expect(this.outcome?.success).toBe(true);
    expect(state.moveCount).toBe(2);
    expect(state.placedPieces).toHaveLength(1);
    expect(state.placedPieces[0].piece.rotationSteps).toBe(1);
    expect(state.board.occupiedCount).toBe(2);
    expect(state.board.getCell(new HexCoord(-1, 1))?.pieceId).toBe('p2');
    expect(state.board.getCell(HexCoord.ORIGIN)?.pieceId).toBe('p2');
    return this.thenEventShouldBeReported(FIT_EVENT_TYPES.PIECE_PLACED);
  }
  public thenFirstPieceShouldReturnToTray(): this {
    const state = this.engine.getState();
    expect(this.outcome?.success).toBe(true);
    expect(state.placedPieces).toHaveLength(0);
    expect(state.trayPieces).toHaveLength(3);
    expect(state.trayPieces.some((piece) => piece.id === 'p1')).toBe(true);
    expect(state.board.occupiedCount).toBe(0);
    expect(state.moveCount).toBe(2);
    return this.thenEventShouldBeReported(FIT_EVENT_TYPES.PIECE_REMOVED);
  }
  public thenFigureShouldRemainIncomplete(
    coveredCells: number,
    remainingPieces: number,
  ): this {
    const state = this.engine.getState();
    expect(this.outcome?.success).toBe(true);
    expect(state.status).toBe(GameStatus.PLAYING);
    expect(state.board.occupiedCount).toBe(coveredCells);
    expect(state.trayPieces).toHaveLength(remainingPieces);
    const progress = this.factory.createProgressModel();
    expect(progress.isGoalCompleted(state)).toBe(false);
    expect(progress.calculateStars(state)).toBeUndefined();
    return this;
  }
  public thenFigureShouldBeCompletedWithStars(stars: number): this {
    this.thenOfficialSolutionShouldCompleteTheFigure();
    expect(
      this.factory.createProgressModel().calculateStars(this.engine.getState()),
    ).toBe(stars);
    return this;
  }
  public thenOfficialSolutionShouldCompleteTheFigure(): this {
    const state = this.engine.getState();
    expect(this.outcome?.success).toBe(true);
    expect(state.status).toBe(GameStatus.WON);
    expect(state.board.occupiedCount).toBe(this.level.boardCells.length);
    expect(state.trayPieces).toHaveLength(0);
    expect(state.moveCount).toBe(this.expectedFinalMoves);
    expect(state.elapsedSeconds).toBe(this.elapsedSeconds);
    expect(this.factory.createProgressModel().isGoalCompleted(state)).toBe(
      true,
    );
    return this.thenEventShouldBeReported(FIT_EVENT_TYPES.FIGURE_COMPLETED);
  }
  public thenInitialPuzzleShouldBeRestored(): this {
    const state = this.engine.getState();
    expect(this.historyOutcomes).toHaveLength(4);
    expect(this.historyOutcomes.every((step) => step.success)).toBe(true);
    expect(this.initial).toBeDefined();
    expect(this.observeGame().state).toEqual(this.initial?.state);
    expect(state.moveCount).toBe(0);
    expect(state.board.occupiedCount).toBe(0);
    expect(state.trayPieces).toHaveLength(3);
    expect(
      state.trayPieces.find((piece) => piece.id === 'p2')?.rotationSteps,
    ).toBe(0);
    expect(this.engine.canUndo()).toBe(false);
    expect(this.engine.canRedo()).toBe(true);
    expect(this.engine.undoCount).toBe(0);
    expect(this.engine.redoCount).toBe(4);
    return this;
  }
  public thenFirstTwoActionsShouldBeRestored(): this {
    const state = this.engine.getState();
    expect(this.historyOutcomes).toHaveLength(2);
    expect(this.historyOutcomes.every((step) => step.success)).toBe(true);
    expect(this.afterSecondAction).toBeDefined();
    expect(this.observeGame().state).toEqual(this.afterSecondAction?.state);
    expect(state.moveCount).toBe(2);
    expect(state.placedPieces).toHaveLength(1);
    expect(
      state.trayPieces.find((piece) => piece.id === 'p2')?.rotationSteps,
    ).toBe(1);
    expect(this.outcome?.events).toEqual(this.secondActionOutcome?.events);
    expect(this.outcome?.scoreResult).toEqual(
      this.secondActionOutcome?.scoreResult,
    );
    expect(this.engine.undoCount).toBe(2);
    expect(this.engine.redoCount).toBe(2);
    return this;
  }

  public observeGame() {
    const state = this.engine.getState();
    const coordinates = (coords: readonly HexCoord[]) =>
      coords
        .map((coord) => ({ q: coord.q, r: coord.r }))
        .sort((a, b) => a.q - b.q || a.r - b.r);
    return {
      state: {
        score: state.score,
        moves: state.moveCount,
        status: state.status,
        elapsed: state.elapsedSeconds,
        level: state.levelId,
        cells: state.board
          .getOccupiedCells()
          .map(({ coord, content }) => ({ at: coord.key, ...content }))
          .sort((a, b) => a.at.localeCompare(b.at)),
        tray: state.trayPieces
          .map((piece) => ({
            id: piece.id,
            color: piece.color,
            rotation: piece.rotationSteps,
            cells: coordinates(piece.baseCoords),
          }))
          .sort((a, b) => a.id.localeCompare(b.id)),
        placed: state.placedPieces
          .map((placed) => ({
            id: placed.piece.id,
            rotation: placed.piece.rotationSteps,
            anchor: { q: placed.anchor.q, r: placed.anchor.r },
            cells: coordinates(placed.occupiedCoords),
          }))
          .sort((a, b) => a.id.localeCompare(b.id)),
        thresholds: state.starThresholds.map((threshold) => ({ ...threshold })),
        telemetry: { ...state.telemetry },
      },
      canUndo: this.engine.canUndo(),
      canRedo: this.engine.canRedo(),
      undoCount: this.engine.undoCount,
      redoCount: this.engine.redoCount,
    };
  }
  private configure(
    level: HexaFitLevelConfig,
    solution: readonly FitMove<HexCoord>[],
  ): this {
    this.level = level;
    this.solution = solution;
    this.elapsedSeconds = 0;
    this.expectedFinalMoves = 3;
    this.factory = new HexaFitVariantFactory({
      level,
      getElapsedSeconds: () => this.elapsedSeconds,
    });
    this.engine = new GameEngine({
      rules: this.factory.createRules(),
      scoring: this.factory.createScoringPolicy(),
      undoLimit: this.factory.createUndoLimit(),
    });
    this.engine.start(this.factory.createInitialState());
    return this;
  }
  private applyArrangement(move: FitMove<HexCoord>): MoveOutcome<PuzzleState> {
    const outcome = this.engine.applyMove(move);
    if (!outcome.success) {
      throw new Error(`Failed to apply Fit arrangement move: ${move.kind}`);
    }
    return outcome;
  }
  private thenEventShouldBeReported(type: string): this {
    expect(this.outcome?.events.some((event) => event.type === type)).toBe(
      true,
    );
    return this;
  }
}
