import { StandardUseCaseAspectPipeline } from '../../../src/application/aspects';
import { LoggerErrorReporterAdapter, StructuredLoggerAdapter } from '../../../src/adapters/system';
import { FakeClock, InMemoryErrorReporter } from '../../_support/application/aop-doubles';
import { StandardPipelineMother } from './standard-pipeline.mother';

export class StandardPipelineTestAPI {
  private readonly logger = new StructuredLoggerAdapter();
  private readonly errors = new InMemoryErrorReporter();
  private executePrepared!: () => Promise<number | void>;
  private result?: number | void;
  private error?: unknown;
  public static create(): StandardPipelineTestAPI { return new StandardPipelineTestAPI(); }
  public givenDoublingUseCase(): this {
    const example = StandardPipelineMother.doubling();
    const decorated = new StandardUseCaseAspectPipeline({ logger: this.logger,
      clock: new FakeClock([1015, 1030]), errorReporter: new LoggerErrorReporterAdapter(this.logger) })
      .decorate(example.inner, 'test.double');
    this.executePrepared = () => decorated.execute(example.request);
    return this;
  }
  public givenFailingUseCase(): this {
    const example = StandardPipelineMother.failing();
    const decorated = new StandardUseCaseAspectPipeline({ logger: this.logger,
      clock: new FakeClock([500, 500]), errorReporter: this.errors })
      .decorate(example.inner, 'test.fail');
    this.executePrepared = () => decorated.execute(example.request);
    return this;
  }
  public async whenExecuting(): Promise<this> {
    try { this.result = await this.executePrepared(); } catch (error) { this.error = error; }
    return this;
  }
  public thenResultAndLogsAreReturned(): this {
    expect(this.result).toBe(42);
    expect(this.logger.getEntries()).toEqual([
      { level: 'info', operation: 'test.double', message: 'started' },
      { level: 'info', operation: 'test.double', message: 'duration=15ms' },
      { level: 'info', operation: 'test.double', message: 'completed' },
    ]);
    return this;
  }
  public thenErrorIsReportedLoggedAndRethrown(): this {
    expect(this.error).toBeInstanceOf(Error);
    expect((this.error as Error).message).toBe('boom');
    expect(this.errors.allReports).toEqual([{ operation: 'test.fail', message: 'boom' }]);
    expect(this.logger.getEntries().some((entry) => entry.level === 'error' && entry.message.includes('boom'))).toBe(true);
    return this;
  }
}
