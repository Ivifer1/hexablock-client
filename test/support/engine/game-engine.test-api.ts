import {
  GameEngine,
  MoveFailureCode,
  MoveOutcome,
  UndoLimit,
} from '../../../src/domain/engine';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import { GameStatus } from '../../../src/domain/rules/game-status';
import type { FakeCell } from '../../_support/fake-cell';
import type { FakeGameState, FakeMove } from '../../_support/fake-game-state';
import { FakeScoringPolicy } from '../../_support/fake-scoring-policy';
import { SeededFakeGameRules } from '../../_support/engine/seeded-fake-game-rules';
import { RandomMother } from '../../_support/random/random-mother';
import { GameEngineMother } from './game-engine.mother';

type Operation = 'read' | 'move' | 'undo' | 'redo';
type Observation = ReturnType<GameEngineTestAPI['observe']>;

/** Arranges the real generic engine and asserts only its public outcomes. */
export class GameEngineTestAPI {
  private readonly random = new SeededRandom(RandomMother.PRIMARY_SEED);
  private readonly rules = new SeededFakeGameRules(this.random);
  private engine!: GameEngine<FakeCell, FakeMove, FakeGameState>;
  private preparedMove?: FakeMove;
  private preparedInitialState?: FakeGameState;
  private operation: Operation = 'read';
  private outcome?: MoveOutcome<FakeGameState>;
  private error?: Error;
  private before?: Observation;
  private beforeOpening?: Observation;
  private afterOpening?: Observation;
  private openingOutcome?: MoveOutcome<FakeGameState>;

  public static create(): GameEngineTestAPI {
    return new GameEngineTestAPI();
  }

  public givenUnstartedGame(): this {
    this.engine = new GameEngine({
      rules: this.rules,
      scoring: new FakeScoringPolicy(),
      random: this.random,
    });
    return this;
  }

  public givenStartedGame(): this {
    return this.start(GameEngineMother.freshGame());
  }
  public givenGameReadyForCombo(): this {
    return this.start(GameEngineMother.gameReadyForCombo());
  }
  public givenGameAboutToWin(): this {
    return this.start(GameEngineMother.gameAboutToWin());
  }
  public givenGameWithOneEmptyCell(): this {
    return this.start(GameEngineMother.gameWithOneEmptyCell());
  }

  public givenPreviousMove(points = 10): this {
    this.beforeOpening = this.observe();
    this.openingOutcome = this.engine.applyMove(
      GameEngineMother.openingMove(points),
    );
    this.afterOpening = this.observe();
    return this;
  }

  public givenPreviousMoveAlreadyUndone(): this {
    this.givenPreviousMove();
    this.engine.undo();
    return this;
  }

  public givenBothHistoryDirectionsAvailable(): this {
    this.givenPreviousMove();
    this.engine.applyMove(GameEngineMother.nextMove());
    this.engine.undo();
    return this;
  }

  public givenSingleMoveHistoryWithTwoMoves(): this {
    this.start(GameEngineMother.freshGame(), UndoLimit.singleMove());
    this.givenPreviousMove();
    this.engine.applyMove(GameEngineMother.nextMove());
    return this;
  }

  public givenGameAlreadyWon(): this {
    this.givenGameAboutToWin();
    this.engine.applyMove(GameEngineMother.openingMove());
    return this;
  }

  public givenGameAlreadyLost(): this {
    this.givenGameWithOneEmptyCell();
    this.engine.applyMove(GameEngineMother.openingMove(5));
    return this;
  }

  public givenPlacementWorth(points: number): this {
    this.preparedMove = GameEngineMother.openingMove(points);
    return this;
  }
  public givenOutsidePlacement(): this {
    this.preparedMove = GameEngineMother.outsideMove();
    return this;
  }
  public givenComboPlacement(): this {
    this.preparedMove = GameEngineMother.comboMove();
    return this;
  }
  public givenNextPlacementWorth(points: number): this {
    this.preparedMove = GameEngineMother.nextMove(points);
    return this;
  }
  public givenRandomFailureDuringMove(): this {
    this.rules.armRandomFailureOnNextMove();
    return this;
  }
  public givenRequestedOperation(operation: Operation): this {
    this.operation = operation;
    this.preparedMove = GameEngineMother.openingMove();
    return this;
  }
  public givenFreshRestartRequested(): this {
    this.preparedInitialState = GameEngineMother.freshGame();
    return this;
  }

  public whenGameIsRestarted(): this {
    if (!this.preparedInitialState)
      throw new Error('Prepare the new game in Given before restarting');
    this.engine.start(this.preparedInitialState);
    return this;
  }

  public whenPreparedMoveIsApplied(): this {
    if (!this.preparedMove)
      throw new Error('Prepare the move in Given before applying it');
    this.before = this.observe();
    return this.capture(() => this.engine.applyMove(this.preparedMove!));
  }

  public whenMoveIsUndone(): this {
    this.before = this.observe();
    return this.capture(() => this.engine.undo());
  }
  public whenMoveIsRedone(): this {
    this.before = this.observe();
    return this.capture(() => this.engine.redo());
  }

  public whenRequestedOperationIsExecuted(): this {
    return this.capture(() => {
      switch (this.operation) {
        case 'read':
          this.engine.getState();
          return undefined;
        case 'move':
          return this.engine.applyMove(this.preparedMove!);
        case 'undo':
          return this.engine.undo();
        case 'redo':
          return this.engine.redo();
      }
    });
  }

  public thenGameShouldBeFresh(): this {
    const state = this.engine.getState();
    expect(state.status).toBe(GameStatus.PLAYING);
    expect(state.score).toBe(0);
    expect(state.moveCount).toBe(0);
    expect(state.board.occupiedCount).toBe(0);
    return this.thenHistoryShouldAllow(false, false);
  }

  public thenUnstartedGameShouldBeReported(): this {
    expect(this.error?.message).toMatch(/not been started/i);
    return this.thenHistoryShouldAllow(false, false);
  }

  public thenPlacementShouldSucceed(points: number): this {
    expect(this.error).toBeUndefined();
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.score).toBe(points);
    expect(state.moveCount).toBe(1);
    expect(state.status).toBe(GameStatus.PLAYING);
    expect(
      state.board.getCell(GameEngineMother.openingMove().coord)?.value,
    ).toBe(points);
    expect(state.board.occupiedCount).toBe(1);
    expect(this.outcome?.scoreResult?.pointsEarned).toBe(points);
    expect(this.outcome?.scoreResult?.newTotalScore).toBe(points);
    return this.thenHistoryShouldAllow(true, false);
  }

  public thenInvalidMoveShouldBeRejected(): this {
    return this.thenRejectedWith(MoveFailureCode.INVALID_MOVE);
  }
  public thenFinishedGameShouldBeReported(): this {
    return this.thenRejectedWith(MoveFailureCode.GAME_ALREADY_FINISHED);
  }
  public thenUndoShouldBeUnavailable(): this {
    return this.thenRejectedWith(MoveFailureCode.NOTHING_TO_UNDO);
  }
  public thenRedoShouldBeUnavailable(): this {
    return this.thenRejectedWith(MoveFailureCode.NOTHING_TO_REDO);
  }

  public thenGameShouldBeUnchanged(): this {
    expect(this.before).toBeDefined();
    expect(this.observe()).toEqual(this.before);
    return this;
  }

  public thenRandomFailureShouldBeReported(): this {
    expect(this.error?.message).toMatch(/random source unavailable/i);
    expect(this.outcome).toBeUndefined();
    return this;
  }

  public thenComboShouldAward(points: number, total: number): this {
    expect(this.error).toBeUndefined();
    expect(this.outcome?.success).toBe(true);
    expect(this.outcome?.events).toHaveLength(1);
    expect(this.outcome?.events[0].type).toBe('COMBO_TRIGGERED');
    expect(this.outcome?.scoreResult?.multiplier).toBe(2);
    expect(this.outcome?.scoreResult?.pointsEarned).toBe(points);
    expect(this.engine.getState().score).toBe(total);
    return this;
  }

  public thenOpeningMoveShouldBeUndone(): this {
    expect(this.error).toBeUndefined();
    expect(this.outcome?.success).toBe(true);
    expect(this.beforeOpening).toBeDefined();
    expect(this.observe()).toEqual({
      ...this.beforeOpening,
      canUndo: false,
      canRedo: true,
      undoCount: 0,
      redoCount: 1,
    });
    return this;
  }

  public thenOpeningMoveShouldBeRestored(): this {
    expect(this.error).toBeUndefined();
    expect(this.outcome?.success).toBe(true);
    expect(this.afterOpening).toBeDefined();
    expect(this.observe()).toEqual(this.afterOpening);
    expect(this.outcome?.events).toEqual(this.openingOutcome?.events);
    expect(this.outcome?.scoreResult).toEqual(this.openingOutcome?.scoreResult);
    return this;
  }

  public thenNextPlacementShouldRepeatTheRandomDraw(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.afterOpening?.random).toBeDefined();
    expect(this.engine.getState().extraFlag).toBe(this.afterOpening?.roll);
    expect(this.random.snapshot()).toBe(this.afterOpening?.random);
    expect(
      this.engine
        .getState()
        .board.getCell(GameEngineMother.openingMove().coord),
    ).toBeUndefined();
    expect(
      this.engine.getState().board.getCell(GameEngineMother.nextMove().coord)
        ?.value,
    ).toBe(10);
    return this;
  }

  public thenOnlyTheNewMoveShouldBeUndoable(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.undoCount).toBe(1);
    expect(this.engine.redoCount).toBe(0);
    return this.thenHistoryShouldAllow(true, false);
  }

  public thenOnlyTheLastMoveShouldBeUndone(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState().moveCount).toBe(1);
    expect(this.engine.getState().score).toBe(10);
    expect(
      this.engine.getState().board.getCell(GameEngineMother.openingMove().coord)
        ?.value,
    ).toBe(10);
    expect(
      this.engine.getState().board.getCell(GameEngineMother.nextMove().coord),
    ).toBeUndefined();
    return this.thenHistoryShouldAllow(false, true);
  }

  public thenGameShouldBeWonWith(points: number): this {
    expect(this.error).toBeUndefined();
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState().status).toBe(GameStatus.WON);
    expect(this.engine.getState().score).toBe(points);
    return this;
  }
  public thenGameShouldBeLost(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState().status).toBe(GameStatus.LOST);
    return this;
  }
  public thenLosingMoveShouldBeUndone(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState().status).toBe(GameStatus.PLAYING);
    expect(
      this.engine
        .getState()
        .board.getCell(GameEngineMother.openingMove().coord),
    ).toBeUndefined();
    return this;
  }

  /** Project public values rather than comparing private fields or object identity. */
  public observe() {
    const state = this.engine.getState();
    return {
      score: state.score,
      moves: state.moveCount,
      status: state.status,
      cells: state.board
        .getOccupiedCells()
        .map(({ coord, content }) => ({ key: coord.key, ...content }))
        .sort((a, b) => a.key.localeCompare(b.key)),
      roll: state.extraFlag,
      random: this.random.snapshot(),
      canUndo: this.engine.canUndo(),
      canRedo: this.engine.canRedo(),
      undoCount: this.engine.undoCount,
      redoCount: this.engine.redoCount,
    };
  }

  private start(state: FakeGameState, undoLimit = UndoLimit.unlimited()): this {
    this.engine = new GameEngine({
      rules: this.rules,
      scoring: new FakeScoringPolicy(),
      random: this.random,
      undoLimit,
    });
    this.engine.start(state);
    return this;
  }
  private capture(action: () => MoveOutcome<FakeGameState> | undefined): this {
    this.error = undefined;
    this.outcome = undefined;
    try {
      this.outcome = action();
    } catch (error) {
      this.error = error as Error;
    }
    return this;
  }
  private thenRejectedWith(code: MoveFailureCode): this {
    expect(this.error).toBeUndefined();
    expect(this.outcome?.success).toBe(false);
    expect(this.outcome?.failureReason?.code).toBe(code);
    expect(this.outcome?.events).toEqual([]);
    return this;
  }
  private thenHistoryShouldAllow(undo: boolean, redo: boolean): this {
    expect(this.engine.canUndo()).toBe(undo);
    expect(this.engine.canRedo()).toBe(redo);
    return this;
  }
}
