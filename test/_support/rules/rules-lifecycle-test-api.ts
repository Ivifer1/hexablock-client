import { GameEvent } from '../../../src/domain/rules/game-event';
import { GameStatus } from '../../../src/domain/rules/game-status';
import { ScoreResult } from '../../../src/domain/rules/iscoring-policy';
import { ResolutionResult } from '../../../src/domain/rules/resolution-result';
import { BoardMother } from '../board-mother';
import { createFakeCell } from '../fake-cell';
import { FakeGameRules } from '../fake-game-rules';
import { createFakeGameState, FakeGameState, FakeMove } from '../fake-game-state';
import { FakeScoringPolicy } from '../fake-scoring-policy';
import { HexCoordMother } from '../topology/hex-coord-mother';

/**
 * RulesLifecycleTestAPI (Layer 2 Testing API)
 *
 * Encapsulates IGameRules & IScoringPolicy test doubles and FakeGameState presets
 * so clean tests verify turn lifecycle contracts without direct domain imports.
 */
export class RulesLifecycleTestAPI {
  private readonly rules = new FakeGameRules();
  private readonly scoring = new FakeScoringPolicy();
  private initialState?: FakeGameState;
  private currentState?: FakeGameState;
  private validationOutcome?: boolean;
  private resolutionOutcome?: ResolutionResult<FakeGameState>;
  private evaluatedStatus?: GameStatus;
  private remainingValidMoves?: boolean;
  private scoreOutcome?: ScoreResult;
  private capturedError?: Error;

  private constructor() {}

  public static create(): RulesLifecycleTestAPI {
    return new RulesLifecycleTestAPI();
  }

  public givenFreshPlayingArena(targetScore?: number): this {
    const state = createFakeGameState({
      board: BoardMother.aRadius2Board(),
      score: 0,
      moveCount: 0,
      targetScore,
    });
    this.initialState = state;
    this.currentState = state;
    return this;
  }

  public givenArenaWithCenterCellOccupied(label: string, points: number): this {
    const board = BoardMother.aRadius2Board().setCell(
      HexCoordMother.origin(),
      createFakeCell(label, points),
    );
    const state = createFakeGameState({ board });
    this.initialState = state;
    this.currentState = state;
    return this;
  }

  public givenArenaWithThreeCellsPlacedForCombo(): this {
    let board = BoardMother.aRadius2Board();
    board = board.setCell(HexCoordMother.origin(), createFakeCell('c1', 5));
    board = board.setCell(HexCoordMother.eastNeighbor(), createFakeCell('c2', 5));
    board = board.setCell(HexCoordMother.southeastInside(), createFakeCell('c3', 5));
    const state = createFakeGameState({ board, score: 15 });
    this.initialState = state;
    this.currentState = state;
    return this;
  }

  public givenTargetScoreReached(score: number, targetScore: number): this {
    const state = createFakeGameState({
      board: BoardMother.aRadius2Board(),
      score,
      targetScore,
    });
    this.initialState = state;
    this.currentState = state;
    return this;
  }

  public givenFullyBlockedArena(): this {
    const state = createFakeGameState({
      board: BoardMother.aPopulatedRadius2Board(),
    });
    this.initialState = state;
    this.currentState = state;
    return this;
  }

  public whenCheckingMoveLegalityAt(q: number, r: number, value = 10): this {
    const move: FakeMove = {
      coord: HexCoordMother.coord(q, r),
      cell: createFakeCell('candidate', value),
    };
    this.validationOutcome = this.rules.isValidMove(this.requireCurrent(), move);
    return this;
  }

  public whenApplyingMoveAt(q: number, r: number, id: string, value: number): this {
    this.capturedError = undefined;
    const base = this.requireCurrent();
    this.initialState = base;
    const move: FakeMove = {
      coord: HexCoordMother.coord(q, r),
      cell: createFakeCell(id, value),
    };
    try {
      this.currentState = this.rules.applyMove(base, move);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenResolvingTurnEffects(): this {
    this.resolutionOutcome = this.rules.resolve(this.requireCurrent());
    return this;
  }

  public whenEvaluatingEndOfTurnStatus(): this {
    const state = this.requireCurrent();
    this.remainingValidMoves = this.rules.hasValidMoves(state);
    this.evaluatedStatus = this.rules.evaluateStatus(state);
    return this;
  }

  public whenScoringWinningComboTransition(): this {
    const board = BoardMother.aRadius2Board();
    const beforeState = createFakeGameState({ board, score: 10, moveCount: 1 });
    const afterState = createFakeGameState({
      board: board.setCell(HexCoordMother.origin(), createFakeCell('c1', 10)),
      score: 20,
      moveCount: 2,
      status: GameStatus.WON,
    });
    const events: readonly GameEvent[] = [
      { type: 'COMBO_TRIGGERED', payload: { count: 3 } },
    ];
    this.scoreOutcome = this.scoring.calculateTurnScore({
      beforeState,
      afterState,
      events,
      moveNumber: 2,
    });
    return this;
  }

  public get isMoveLegal(): boolean | undefined {
    return this.validationOutcome;
  }

  public get isNewStateInstance(): boolean {
    return this.currentState !== this.initialState;
  }

  public get initialSnapshotSummary() {
    const s = this.requireInitial();
    return {
      moveCount: s.moveCount,
      score: s.score,
      occupiedCount: s.board.occupiedCount,
    };
  }

  public get currentSnapshotSummary() {
    const s = this.requireCurrent();
    return {
      moveCount: s.moveCount,
      score: s.score,
      occupiedCount: s.board.occupiedCount,
    };
  }

  public cellValueAt(q: number, r: number): number | undefined {
    return this.requireCurrent().board.getCell(HexCoordMother.coord(q, r))?.value;
  }

  public get resolvedEvents(): readonly GameEvent[] {
    return this.resolutionOutcome?.events ?? [];
  }

  public get isResolutionNextStateSameSnapshot(): boolean {
    return this.resolutionOutcome?.nextState === this.currentState;
  }

  public get status(): GameStatus | undefined {
    return this.evaluatedStatus;
  }

  public get hasValidMoves(): boolean | undefined {
    return this.remainingValidMoves;
  }

  public get scoreResult(): ScoreResult | undefined {
    return this.scoreOutcome;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  public static statuses() {
    return GameStatus;
  }

  private requireInitial(): FakeGameState {
    if (!this.initialState) {
      throw new Error('Initial game state not configured');
    }
    return this.initialState;
  }

  private requireCurrent(): FakeGameState {
    if (!this.currentState) {
      throw new Error('Current game state not configured');
    }
    return this.currentState;
  }
}
