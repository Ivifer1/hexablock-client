import type { IClockPort } from '../ports/IClockPort';
import type { ILoggerPort } from '../ports/ILoggerPort';
import type { IUseCase } from '../ports/IUseCase';

export interface TimingUseCaseConfig<TRequest, TResponse> {
  readonly inner: IUseCase<TRequest, TResponse>;
  readonly clock: IClockPort;
  readonly logger: ILoggerPort;
  readonly operation: string;
}

/**
 * TimingUseCaseDecorator<TRequest, TResponse> (AOP Aspect / GoF Decorator)
 *
 * Measures execution duration of any IUseCase using an injected IClockPort
 * (never Date.now()) and records the elapsed milliseconds via ILoggerPort on
 * both success and failure.
 */
export class TimingUseCaseDecorator<TRequest, TResponse>
  implements IUseCase<TRequest, TResponse>
{
  private readonly inner: IUseCase<TRequest, TResponse>;
  private readonly clock: IClockPort;
  private readonly logger: ILoggerPort;
  private readonly operation: string;

  public constructor(config: TimingUseCaseConfig<TRequest, TResponse>) {
    this.inner = config.inner;
    this.clock = config.clock;
    this.logger = config.logger;
    this.operation = config.operation;
  }

  public async execute(request: TRequest): Promise<TResponse> {
    const startMillis = this.clock.nowMillis();
    try {
      return await this.inner.execute(request);
    } finally {
      const elapsedMs = Math.max(0, this.clock.nowMillis() - startMillis);
      this.logger.info(this.operation, `duration=${elapsedMs}ms`);
    }
  }
}
