import type { IErrorReporterPort, ILoggerPort } from '../../application/ports';

/**
 * LoggerErrorReporterAdapter (Adapters Layer — IErrorReporterPort)
 *
 * Routes AOP error reports through the configured ILoggerPort.
 */
export class LoggerErrorReporterAdapter implements IErrorReporterPort {
  public constructor(private readonly logger: ILoggerPort) {}

  public report(operation: string, message: string): void {
    this.logger.error(operation, `unhandled: ${message}`);
  }
}
