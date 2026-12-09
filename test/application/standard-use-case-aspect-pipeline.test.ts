import { StandardUseCaseAspectPipeline } from '../../src/application/aspects';
import type { IClockPort, IErrorReporterPort, ILoggerPort, IUseCase } from '../../src/application/ports';
import {
  LoggerErrorReporterAdapter,
  StructuredLoggerAdapter,
} from '../../src/adapters/system';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../src/infrastructure/homeModeRegistrations';

describe('StandardUseCaseAspectPipeline (AOP)', () => {
  it('should_log_start_duration_and_completion_when_use_case_succeeds', async () => {
    // Arrange
    let now = 1000;
    const clock: IClockPort = {
      nowMillis: () => {
        now += 15;
        return now;
      },
    };
    const logger = new StructuredLoggerAdapter();
    const errorReporter = new LoggerErrorReporterAdapter(logger);
    const pipeline = new StandardUseCaseAspectPipeline({ logger, clock, errorReporter });
    const inner: IUseCase<number, number> = {
      execute: async (n) => n * 2,
    };
    const decorated = pipeline.decorate(inner, 'test.double');

    // Act
    const result = await decorated.execute(21);

    // Assert
    expect(result).toBe(42);
    expect(logger.getEntries()).toEqual([
      { level: 'info', operation: 'test.double', message: 'started' },
      { level: 'info', operation: 'test.double', message: 'duration=15ms' },
      { level: 'info', operation: 'test.double', message: 'completed' },
    ]);
  });

  it('should_report_error_and_rethrow_when_use_case_fails', async () => {
    // Arrange
    const clock: IClockPort = { nowMillis: () => 500 };
    const logger = new StructuredLoggerAdapter();
    const reported: string[] = [];
    const errorReporter: IErrorReporterPort = {
      report: (op, msg) => reported.push(`${op}:${msg}`),
    };
    const pipeline = new StandardUseCaseAspectPipeline({ logger, clock, errorReporter });
    const inner: IUseCase<void, void> = {
      execute: async () => {
        throw new Error('boom');
      },
    };
    const decorated = pipeline.decorate(inner, 'test.fail');

    // Act & Assert
    await expect(decorated.execute(undefined)).rejects.toThrow('boom');
    expect(reported).toEqual(['test.fail:boom']);
    expect(logger.getEntries().some((e) => e.level === 'error' && e.message.includes('boom'))).toBe(
      true,
    );
  });

  it('should_apply_aop_logging_and_timing_across_all_four_variants_from_composition_root', async () => {
    // Arrange
    const entries: string[] = [];
    const logger: ILoggerPort = {
      info: (op, msg) => entries.push(`${op}:${msg}`),
      error: (op, msg) => entries.push(`ERR:${op}:${msg}`),
    };
    const clock: IClockPort = { nowMillis: () => 100 };
    const root = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      logger,
      clock,
      apiBaseUrl: '',
    });

    // Act: start all four classic variants through the CompositionRoot
    await root.gamePlayController.start('lines');
    await root.mergeGamePlayController.start('merge');
    root.sortSessionController.startLevel(1);
    root.fitSessionController.startLevel(1);
    await new Promise((resolve) => setTimeout(resolve, 0));

    // Assert: the same generic AOP pipeline logged start + timing for all 4 variants
    for (const op of ['lines.start_game', 'merge.start_game', 'sort.start_game', 'fit.start_game']) {
      expect(entries).toContain(`${op}:started`);
      expect(entries).toContain(`${op}:duration=0ms`);
      expect(entries).toContain(`${op}:completed`);
    }
  });
});
