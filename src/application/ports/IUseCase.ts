/**
 * IUseCase<TRequest, TResponse> (Application Input Port - Clean Architecture)
 *
 * Unified generic contract implemented by all application use cases and
 * cross-cutting AOP decorators (GoF Decorator).
 */
export interface IUseCase<TRequest, TResponse> {
  execute(request: TRequest): Promise<TResponse>;
}
