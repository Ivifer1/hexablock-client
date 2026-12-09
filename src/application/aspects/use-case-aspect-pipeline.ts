import type { IClockPort } from '../ports/IClockPort';
import type { IErrorReporterPort } from '../ports/IErrorReporterPort';
import type { ILoggerPort } from '../ports/ILoggerPort';
import type { IUseCase } from '../ports/IUseCase';
import { ErrorHandlingUseCaseDecorator } from './error-handling-use-case.decorator';
import { LoggingUseCaseDecorator } from './logging-use-case.decorator';
import { TimingUseCaseDecorator } from './timing-use-case.decorator';

/**
 * IUseCaseAspectPipeline (AOP Composition Contract)
 *
 * Applies cross-cutting use-case decorators (logging, timing, error reporting)
 * uniformly around any generic IUseCase without coupling controllers to concrete
 * decorator chains.
 */
export interface IUseCaseAspectPipeline {
  decorate<TRequest, TResponse>(
    useCase: IUseCase<TRequest, TResponse>,
    operation: string,
  ): IUseCase<TRequest, TResponse>;
}

export interface StandardUseCaseAspectPipelineConfig {
  readonly logger: ILoggerPort;
  readonly clock: IClockPort;
  readonly errorReporter?: IErrorReporterPort;
}

/**
 * StandardUseCaseAspectPipeline (GoF Decorator Chain / AOP Composition)
 *
 * Wraps any generic IUseCase with Timing -> Logging -> ErrorHandling decorators
 * so cross-cutting concerns apply automatically across all game variants.
 */
export class StandardUseCaseAspectPipeline implements IUseCaseAspectPipeline {
  private readonly logger: ILoggerPort;
  private readonly clock: IClockPort;
  private readonly errorReporter?: IErrorReporterPort;

  public constructor(config: StandardUseCaseAspectPipelineConfig) {
    this.logger = config.logger;
    this.clock = config.clock;
    this.errorReporter = config.errorReporter;
  }

  public decorate<TRequest, TResponse>(
    useCase: IUseCase<TRequest, TResponse>,
    operation: string,
  ): IUseCase<TRequest, TResponse> {
    const timed = new TimingUseCaseDecorator({
      inner: useCase,
      clock: this.clock,
      logger: this.logger,
      operation,
    });
    const logged = new LoggingUseCaseDecorator(timed, this.logger, operation);
    if (!this.errorReporter) {
      return logged;
    }
    return new ErrorHandlingUseCaseDecorator({
      inner: logged,
      errorReporter: this.errorReporter,
      operation,
    });
  }
}
