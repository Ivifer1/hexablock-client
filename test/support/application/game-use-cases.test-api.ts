import { HistoryDirection } from '../../../src/application/dtos/history-direction';
import { ApplyMoveUseCase, StartGameUseCase, UndoRedoUseCase } from '../../../src/application/use-cases';
import { GameEngine, MoveFailureCode, type MoveOutcome, UndoLimit } from '../../../src/domain/engine';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import { GameStatus } from '../../../src/domain/rules/game-status';
import { SeededFakeGameRules } from '../../_support/engine/seeded-fake-game-rules';
import type { FakeCell } from '../../_support/fake-cell';
import type { FakeGameState, FakeMove } from '../../_support/fake-game-state';
import { FakeScoringPolicy } from '../../_support/fake-scoring-policy';
import { GameUseCasesMother } from './game-use-cases.mother';

type Example = ReturnType<typeof GameUseCasesMother.readyToStart>;
export class GameUseCasesTestAPI {
  private engine!: GameEngine<FakeCell, FakeMove, FakeGameState>;
  private rules!: SeededFakeGameRules;
  private example!: Example;
  private move!: FakeMove;
  private outcome?: MoveOutcome<FakeGameState>;
  private availability?: { readonly canUndo: boolean; readonly canRedo: boolean };
  private started?: FakeGameState;
  private error?: unknown;
  private opening?: FakeGameState;
  private before?: FakeGameState;
  private random!: SeededRandom;
  private randomBefore?: number;

  public static create(): GameUseCasesTestAPI { return new GameUseCasesTestAPI(); }
  public givenReadyToStart(example: Example, singleMoveHistory = false): this {
    this.example = example;
    this.random = new SeededRandom(example.seed);
    this.rules = new SeededFakeGameRules(this.random);
    this.engine = new GameEngine({
      rules: this.rules, scoring: new FakeScoringPolicy(), random: this.random,
      undoLimit: singleMoveHistory ? UndoLimit.singleMove() : UndoLimit.unlimited(),
    });
    return this;
  }
  public async givenStartedGameWithMove(move: FakeMove, failingRandom = false): Promise<this> {
    this.givenReadyToStart(GameUseCasesMother.readyToStart());
    await this.whenStarting();
    expect(this.error).toBeUndefined();
    this.move = move;
    if (failingRandom) this.rules.armRandomFailureOnNextMove();
    this.before = this.engine.getState();
    this.randomBefore = this.random.snapshot();
    return this;
  }
  public async givenOpeningMovePlayed(): Promise<this> {
    await this.givenStartedGameWithMove(GameUseCasesMother.openingMove());
    await this.whenApplyingMove();
    expect(this.outcome?.success).toBe(true);
    this.opening = this.engine.getState();
    return this;
  }
  public async givenOpeningMoveAlreadyUndone(): Promise<this> {
    await this.givenOpeningMovePlayed();
    await this.whenUndoing();
    expect(this.outcome?.success).toBe(true);
    return this;
  }
  public async givenSingleMoveHistoryWithoutMoves(): Promise<this> {
    this.givenReadyToStart(GameUseCasesMother.readyToStart(), true);
    await this.whenStarting();
    expect(this.error).toBeUndefined();
    this.before = this.engine.getState();
    return this;
  }
  public async whenStarting(): Promise<this> {
    try { this.started = (await new StartGameUseCase(this.engine).execute({ initialState: this.example.initialState })).state; }
    catch (error) { this.error = error; }
    return this;
  }
  public async whenApplyingMove(): Promise<this> {
    try { this.outcome = await new ApplyMoveUseCase(this.engine).execute({ move: this.move }); }
    catch (error) { this.error = error; }
    return this;
  }
  public async whenUndoing(): Promise<this> { return this.navigateHistory(HistoryDirection.UNDO); }
  public async whenRedoing(): Promise<this> { return this.navigateHistory(HistoryDirection.REDO); }
  public thenFreshGameIsActive(): this {
    expect(this.error).toBeUndefined();
    expect(this.started?.status).toBe(GameStatus.PLAYING);
    expect(this.started?.score).toBe(0);
    expect(this.engine.getState().moveCount).toBe(0);
    return this;
  }
  public thenFinishedInitialStateIsRejected(): this {
    expect(this.error).toBeInstanceOf(Error);
    expect((this.error as Error).message).toBe('Cannot start game: initial state must have status PLAYING, received WON');
    expect(this.started).toBeUndefined();
    expect(() => this.engine.getState()).toThrow('GameEngine has not been started. Call start(initialState) first.');
    return this;
  }
  public thenMoveEarnsTwentyPoints(): this {
    expect(this.error).toBeUndefined();
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState()).toMatchObject({ score: 20, moveCount: 1, status: GameStatus.PLAYING });
    return this;
  }
  public thenInvalidMoveLeavesGameUnchanged(): this {
    expect(this.outcome?.success).toBe(false);
    expect(this.outcome?.failureReason?.code).toBe(MoveFailureCode.INVALID_MOVE);
    expect(this.stateView(this.engine.getState())).toEqual(this.stateView(this.before!));
    return this;
  }
  public thenRandomFailureLeavesGameUnchanged(): this {
    expect(this.error).toBeInstanceOf(Error);
    expect((this.error as Error).message).toBe('Random source unavailable during turn execution');
    expect(this.stateView(this.engine.getState())).toEqual(this.stateView(this.before!));
    expect(this.random.snapshot()).toBe(this.randomBefore);
    return this;
  }
  public thenUndoRestoresInitialGame(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.stateView(this.engine.getState())).toEqual(this.stateView(this.example.initialState));
    expect(this.availability).toEqual({ canUndo: false, canRedo: true });
    return this;
  }
  public thenRedoRestoresOpeningAndRoll(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.stateView(this.engine.getState())).toEqual(this.stateView(this.opening!));
    expect(this.engine.getState().moveCount).toBe(1);
    expect(this.availability).toEqual({ canUndo: true, canRedo: false });
    return this;
  }
  public thenEmptyUndoIsRejected(): this {
    expect(this.outcome?.success).toBe(false);
    expect(this.outcome?.failureReason?.code).toBe(MoveFailureCode.NOTHING_TO_UNDO);
    expect(this.availability).toEqual({ canUndo: false, canRedo: false });
    expect(this.stateView(this.engine.getState())).toEqual(this.stateView(this.before!));
    return this;
  }
  private stateView(state: FakeGameState) {
    return {
      score: state.score, moveCount: state.moveCount, status: state.status,
      targetScore: state.targetScore, roll: state.extraFlag,
      cells: Object.fromEntries(state.board.getOccupiedCells().map((cell) => [cell.coord.key, {
        id: cell.content.id, value: cell.content.value,
      }])),
    };
  }
  private async navigateHistory(direction: HistoryDirection): Promise<this> {
    const response = await new UndoRedoUseCase(this.engine).execute({ direction });
    this.outcome = response.outcome;
    this.availability = { canUndo: response.canUndo, canRedo: response.canRedo };
    return this;
  }
}
