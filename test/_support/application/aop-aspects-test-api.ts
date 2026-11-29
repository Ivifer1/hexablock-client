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
import { DurationMs } from '../../../src/application/value-objects/duration-ms';
import { OperationName } from '../../../src/application/value-objects/operation-name';
import { VariantId } from '../../../src/application/value-objects/variant-id';
import { GameEngine, MoveOutcome } from '../../../src/domain/engine';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import { GameStateMother } from '../engine/game-state-mother';
import { SeededFakeGameRules } from '../engine/seeded-fake-game-rules';
import type { FakeCell } from '../fake-cell';
import type { FakeGameState, FakeMove } from '../fake-game-state';
import { FakeScoringPolicy } from '../fake-scoring-policy';
import { RandomMother } from '../random/random-mother';
import {
  FakeClock,
  InMemoryErrorReporter,
  InMemoryLogger,
  InMemorySessionStore,
  LoggedEntry,
  ReportedError,
} from './aop-doubles';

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
  private variantId = VariantId.of('mode-alpha');

  private constructor() {}

  public static create(): AopAspectsTestAPI {
    return new AopAspectsTestAPI();
  }

  public givenLoggedApplyMove(operation = 'ApplyMove'): this {
    const base = this.buildStartedBaseUseCase();
    this.decoratedUseCase = new LoggingUseCaseDecorator(
      base,
      this.logger,
      OperationName.of(operation),
    );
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
      operation: OperationName.of(operation),
    });
    return this;
  }

  public givenErrorHandledApplyMove(options?: {
    operation?: string;
    recoverWithCurrentState?: boolean;
  }): this {
    const base = this.buildStartedBaseUseCase();
    const operation = OperationName.of(options?.operation ?? 'ApplyMove');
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
    this.variantId = VariantId.of(variant);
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
    this.variantId = VariantId.of(variant);
    this.clock = new FakeClock([startMillis, endMillis]);
    const op = OperationName.of('ApplyMove');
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
      operation: op,
    });
    const withLogging = new LoggingUseCaseDecorator(withTiming, this.logger, op);
    this.decoratedUseCase = new ErrorHandlingUseCaseDecorator({
      inner: withLogging,
      errorReporter: this.errorReporter,
      operation: op,
    });
    return this;
  }

  public whenCreatingInvalidOperationName(raw: string): this {
    this.capturedError = undefined;
    try {
      OperationName.of(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingInvalidDurationMs(raw: number): this {
    this.capturedError = undefined;
    try {
      DurationMs.of(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenArmingTurnFailure(): this {
    if (!this.seededRules) {
      throw new Error('Seeded rules not configured');
    }
    this.seededRules.armRandomFailureOnNextMove();
    return this;
  }

  public async whenExecutingMove(
    q: number,
    r: number,
    id: string,
    value: number,
  ): Promise<this> {
    this.capturedError = undefined;
    this.lastOutcome = undefined;
    try {
      this.lastOutcome = await this.requireUseCase().execute({
        move: GameStateMother.moveAt(q, r, id, value),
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

  private buildStartedBaseUseCase(): ApplyMoveUseCase<FakeCell, FakeMove, FakeGameState> {
    const random = new SeededRandom(RandomMother.PRIMARY_SEED);
    this.seededRules = new SeededFakeGameRules(random);
    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: this.seededRules,
      scoring: new FakeScoringPolicy(),
      random,
    });
    this.engine.start(GameStateMother.freshArena());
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
