import type { ILoggerPort } from '../ports/ILoggerPort';
import type { IUseCase } from '../ports/IUseCase';
import type { OperationName } from '../value-objects/operation-name';
import { formatErrorMessage } from './error-message';

/**
 * LoggingUseCaseDecorator<TRequest, TResponse> (AOP Aspect / GoF Decorator)
 *
 * Wraps any IUseCase to emit structured start, completion, and failure logs
 * through ILoggerPort without polluting business logic or using console.
 */
export class LoggingUseCaseDecorator<TRequest, TResponse>
  implements IUseCase<TRequest, TResponse>
{
  private readonly inner: IUseCase<TRequest, TResponse>;
  private readonly logger: ILoggerPort;
  private readonly operation: OperationName;

  public constructor(
    inner: IUseCase<TRequest, TResponse>,
    logger: ILoggerPort,
    operation: OperationName,
  ) {
    this.inner = inner;
    this.logger = logger;
    this.operation = operation;
  }

  public async execute(request: TRequest): Promise<TResponse> {
    this.logger.info(this.operation, 'started');
    try {
      const response = await this.inner.execute(request);
      this.logger.info(this.operation, 'completed');
      return response;
    } catch (error) {
      this.logger.error(this.operation, `failed: ${formatErrorMessage(error)}`);
      throw error;
    }
  }
}
