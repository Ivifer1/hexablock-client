import type { IGameSessionStore } from '../ports/IGameSessionStore';
import type { IUseCase } from '../ports/IUseCase';
import type { VariantId } from '../../domain/progress/variant-id';

export interface AutoSaveUseCaseConfig<TRequest, TResponse, TState> {
  readonly inner: IUseCase<TRequest, TResponse>;
  readonly sessionStore: IGameSessionStore<TState>;
  readonly variantId: VariantId;
  readonly extractSnapshot: (response: TResponse) => TState | undefined;
}

/**
 * AutoSaveUseCaseDecorator<TRequest, TResponse, TState> (AOP Aspect / GoF Decorator)
 *
 * Automatically persists the latest game state snapshot via IGameSessionStore
 * whenever the wrapped use case succeeds and produces a saveable snapshot.
 * Never persists when the wrapped use case throws or returns no snapshot
 * (e.g. a rejected MoveOutcome).
 */
export class AutoSaveUseCaseDecorator<TRequest, TResponse, TState>
  implements IUseCase<TRequest, TResponse>
{
  private readonly inner: IUseCase<TRequest, TResponse>;
  private readonly sessionStore: IGameSessionStore<TState>;
  private readonly variantId: VariantId;
  private readonly extractSnapshot: (response: TResponse) => TState | undefined;

  public constructor(config: AutoSaveUseCaseConfig<TRequest, TResponse, TState>) {
    this.inner = config.inner;
    this.sessionStore = config.sessionStore;
    this.variantId = config.variantId;
    this.extractSnapshot = config.extractSnapshot;
  }

  public async execute(request: TRequest): Promise<TResponse> {
    const response = await this.inner.execute(request);
    const snapshot = this.extractSnapshot(response);

    if (snapshot !== undefined) {
      await this.sessionStore.saveSnapshot(this.variantId, snapshot);
    }

    return response;
  }
}
