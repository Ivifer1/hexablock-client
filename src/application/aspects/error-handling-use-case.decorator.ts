import type { IErrorReporterPort } from '../ports/IErrorReporterPort';
import type { IUseCase } from '../ports/IUseCase';
import type { OperationName } from '../value-objects/operation-name';
import { formatErrorMessage } from './error-message';

export interface ErrorHandlingUseCaseConfig<TRequest, TResponse> {
  readonly inner: IUseCase<TRequest, TResponse>;
  readonly errorReporter: IErrorReporterPort;
  readonly operation: OperationName;
  readonly onError?: (error: unknown, request: TRequest) => TResponse | Promise<TResponse>;
}

/**
 * ErrorHandlingUseCaseDecorator<TRequest, TResponse> (AOP Aspect / GoF Decorator)
 *
 * Intercepts unhandled exceptions from any IUseCase, reports them to
 * IErrorReporterPort, and either returns an optional fallback response or
 * rethrows the original error.
 */
export class ErrorHandlingUseCaseDecorator<TRequest, TResponse>
  implements IUseCase<TRequest, TResponse>
{
  private readonly inner: IUseCase<TRequest, TResponse>;
  private readonly errorReporter: IErrorReporterPort;
  private readonly operation: OperationName;
  private readonly onError?: (
    error: unknown,
    request: TRequest,
  ) => TResponse | Promise<TResponse>;

  public constructor(config: ErrorHandlingUseCaseConfig<TRequest, TResponse>) {
    this.inner = config.inner;
    this.errorReporter = config.errorReporter;
    this.operation = config.operation;
    this.onError = config.onError;
  }

  public async execute(request: TRequest): Promise<TResponse> {
    try {
      return await this.inner.execute(request);
    } catch (error) {
      this.errorReporter.report(this.operation, formatErrorMessage(error));
      if (this.onError) {
        return this.onError(error, request);
      }
      throw error;
    }
  }
}
