import {
  AutoSaveUseCaseDecorator,
  ErrorHandlingUseCaseDecorator,
  LoggingUseCaseDecorator,
  TimingUseCaseDecorator,
} from '../../../src/application/aspects';
import type { IUseCase } from '../../../src/application/ports/IUseCase';
import {
  ApplyMoveRequest,
  ApplyMoveUseCase,
} from '../../../src/application/use-cases/apply-move.use-case';
import { GameEngine, MoveOutcome } from '../../../src/domain/engine';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import { AopMother } from './aop.mother';
import { SeededFakeGameRules } from '../../_support/engine/seeded-fake-game-rules';
import type { FakeCell } from '../../_support/fake-cell';
import type { FakeGameState, FakeMove } from '../../_support/fake-game-state';
import { FakeScoringPolicy } from '../../_support/fake-scoring-policy';
import { RandomMother } from '../../_support/random/random-mother';
import {
  FakeClock,
  InMemoryErrorReporter,
  InMemoryLogger,
  InMemorySessionStore,
  LoggedEntry,
  ReportedError,
} from '../../_support/application/aop-doubles';

/**
 * AopAspectsTestAPI (Layer 2 Testing API)
 *
 * Encapsulates AOP decorators (Logging, Timing, ErrorHandling, AutoSave)
 * wrapped around real ApplyMoveUseCase + GameEngine so clean Layer 1 tests
 * verify cross-cutting contracts without direct src/** imports.
 */
export class AopAspectsTestAPI {
  private readonly logger = new InMemoryLogger();
  private readonly errorReporter = new InMemoryErrorReporter();
  private readonly sessionStore = new InMemorySessionStore<FakeGameState>();
  private clock = new FakeClock([1000, 1042]);
  private engine?: GameEngine<FakeCell, FakeMove, FakeGameState>;
  private seededRules?: SeededFakeGameRules;
  private decoratedUseCase?: IUseCase<ApplyMoveRequest<FakeMove>, MoveOutcome<FakeGameState>>;
  private lastOutcome?: MoveOutcome<FakeGameState>;
  private capturedError?: Error;
  private move!: FakeMove;
  private variantId = 'mode-alpha';

  private constructor() {}

  public static create(): AopAspectsTestAPI {
    return new AopAspectsTestAPI();
  }

  public givenLoggedApplyMove(operation = 'ApplyMove'): this {
    const base = this.buildStartedBaseUseCase();
    this.decoratedUseCase = new LoggingUseCaseDecorator(base, this.logger, operation);
    return this;
  }

  public givenTimedApplyMove(
    startMillis: number,
    endMillis: number,
    operation = 'ApplyMove',
  ): this {
    const base = this.buildStartedBaseUseCase();
    this.clock = new FakeClock([startMillis, endMillis]);
    this.decoratedUseCase = new TimingUseCaseDecorator({
      inner: base,
      clock: this.clock,
      logger: this.logger,
      operation,
    });
    return this;
  }

  public givenErrorHandledApplyMove(options?: {
    operation?: string;
    recoverWithCurrentState?: boolean;
  }): this {
    const base = this.buildStartedBaseUseCase();
    const operation = options?.operation ?? 'ApplyMove';
    const engine = this.requireEngine();

    this.decoratedUseCase = new ErrorHandlingUseCaseDecorator({
      inner: base,
      errorReporter: this.errorReporter,
      operation,
      onError: options?.recoverWithCurrentState
        ? () => MoveOutcome.succeeded(engine.getState(), [])
        : undefined,
    });
    return this;
  }

  public givenAutoSavedApplyMove(variant = 'mode-alpha'): this {
    this.variantId = variant;
    const base = this.buildStartedBaseUseCase();
    this.decoratedUseCase = new AutoSaveUseCaseDecorator({
      inner: base,
      sessionStore: this.sessionStore,
      variantId: this.variantId,
      extractSnapshot: (outcome) => (outcome.success ? outcome.state : undefined),
    });
    return this;
  }

  public givenFullAopPipelineAroundApplyMove(
    startMillis: number,
    endMillis: number,
    variant = 'mode-alpha',
  ): this {
    this.variantId = variant;
    this.clock = new FakeClock([startMillis, endMillis]);
    const operation = 'ApplyMove';
    const base = this.buildStartedBaseUseCase();

    const withAutoSave = new AutoSaveUseCaseDecorator({
      inner: base,
      sessionStore: this.sessionStore,
      variantId: this.variantId,
      extractSnapshot: (outcome) => (outcome.success ? outcome.state : undefined),
    });
    const withTiming = new TimingUseCaseDecorator({
      inner: withAutoSave,
      clock: this.clock,
      logger: this.logger,
      operation,
    });
    const withLogging = new LoggingUseCaseDecorator(withTiming, this.logger, operation);
    this.decoratedUseCase = new ErrorHandlingUseCaseDecorator({
      inner: withLogging,
      errorReporter: this.errorReporter,
      operation,
    });
    return this;
  }

  public givenRandomTurnFailure(): this {
    if (!this.seededRules) {
      throw new Error('Seeded rules not configured');
    }
    this.seededRules.armRandomFailureOnNextMove();
    return this;
  }

  public givenPreparedMove(move: FakeMove): this { this.move = move; return this; }

  public async whenExecutingMove(): Promise<this> {
    this.capturedError = undefined;
    this.lastOutcome = undefined;
    try {
      this.lastOutcome = await this.requireUseCase().execute({
        move: this.move,
      });
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public get logs(): readonly LoggedEntry[] {
    return this.logger.allEntries;
  }

  public get reportedErrors(): readonly ReportedError[] {
    return this.errorReporter.allReports;
  }

  public get savedSnapshotCount(): number {
    return this.sessionStore.saveCount;
  }

  public get savedSnapshotScore(): number | undefined {
    return this.sessionStore.getSnapshot(this.variantId)?.score;
  }

  public get lastOutcomeSucceeded(): boolean | undefined {
    return this.lastOutcome?.success;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  public thenSuccessIsLogged(): this {
    expect(this.lastOutcomeSucceeded).toBe(true);
    expect(this.logs).toEqual([
      { level: 'info', operation: 'ApplyMove', message: 'started' },
      { level: 'info', operation: 'ApplyMove', message: 'completed' },
    ]);
    return this;
  }
  public thenFailureIsLoggedAndRethrown(): this {
    this.thenRandomErrorIsRethrown();
    expect(this.logs).toEqual([
      { level: 'info', operation: 'ApplyMove', message: 'started' },
      { level: 'error', operation: 'ApplyMove', message: 'failed: Random source unavailable during turn execution' },
    ]);
    return this;
  }
  public thenDurationIsThirtySevenMilliseconds(): this {
    expect(this.lastOutcomeSucceeded).toBe(true);
    expect(this.logs).toEqual([{ level: 'info', operation: 'ApplyMove', message: 'duration=37ms' }]);
    return this;
  }
  public thenNegativeDriftIsZeroEvenOnFailure(): this {
    this.thenRandomErrorIsRethrown();
    expect(this.logs).toEqual([{ level: 'info', operation: 'ApplyMove', message: 'duration=0ms' }]);
    return this;
  }
  public thenErrorIsReportedAndRethrown(): this {
    this.thenRandomErrorIsRethrown();
    expect(this.reportedErrors).toEqual([{ operation: 'ApplyMove', message: 'Random source unavailable during turn execution' }]);
    return this;
  }
  public thenRecoveryReturnsCurrentState(): this {
    expect(this.capturedError).toBeUndefined();
    expect(this.lastOutcomeSucceeded).toBe(true);
    expect(this.reportedErrors).toEqual([{ operation: 'ApplyMove', message: 'Random source unavailable during turn execution' }]);
    return this;
  }
  public thenSuccessfulMoveIsSaved(): this {
    expect(this.lastOutcomeSucceeded).toBe(true);
    expect(this.savedSnapshotCount).toBe(1);
    expect(this.savedSnapshotScore).toBe(25);
    return this;
  }
  public thenRejectedMoveIsNotSaved(): this {
    expect(this.lastOutcomeSucceeded).toBe(false);
    expect(this.savedSnapshotCount).toBe(0);
    return this;
  }
  public thenThrownMoveIsNotSaved(): this {
    this.thenRandomErrorIsRethrown();
    expect(this.savedSnapshotCount).toBe(0);
    return this;
  }
  public thenAllAspectsRunInOrder(): this {
    expect(this.lastOutcomeSucceeded).toBe(true);
    expect(this.savedSnapshotCount).toBe(1);
    expect(this.savedSnapshotScore).toBe(30);
    expect(this.reportedErrors).toEqual([]);
    expect(this.logs).toEqual([
      { level: 'info', operation: 'ApplyMove', message: 'started' },
      { level: 'info', operation: 'ApplyMove', message: 'duration=18ms' },
      { level: 'info', operation: 'ApplyMove', message: 'completed' },
    ]);
    return this;
  }
  private thenRandomErrorIsRethrown(): void {
    expect(this.capturedError).toBeInstanceOf(Error);
    expect(this.errorMessage).toBe('Random source unavailable during turn execution');
  }

  private buildStartedBaseUseCase(): ApplyMoveUseCase<FakeCell, FakeMove, FakeGameState> {
    const random = new SeededRandom(RandomMother.PRIMARY_SEED);
    this.seededRules = new SeededFakeGameRules(random);
    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: this.seededRules,
      scoring: new FakeScoringPolicy(),
      random,
    });
    this.engine.start(AopMother.initialGame());
    return new ApplyMoveUseCase(this.engine);
  }

  private requireEngine(): GameEngine<FakeCell, FakeMove, FakeGameState> {
    if (!this.engine) throw new Error('Engine not configured');
    return this.engine;
  }

  private requireUseCase(): IUseCase<ApplyMoveRequest<FakeMove>, MoveOutcome<FakeGameState>> {
    if (!this.decoratedUseCase) throw new Error('Decorated use case not configured');
    return this.decoratedUseCase;
  }
}
