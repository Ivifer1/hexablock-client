import type { MoveOutcome } from '../../domain/engine/move-outcome';
import type { BaseGameState } from '../../domain/rules/game-state';
import type { IGameAudioEventListener } from '../ports/IGameAudioEventListener';
import type { IUseCase } from '../ports/IUseCase';

export interface AudioFeedbackUseCaseConfig<
  TRequest,
  TState extends BaseGameState<unknown>,
> {
  readonly inner: IUseCase<TRequest, MoveOutcome<TState>>;
  readonly audioListener: IGameAudioEventListener;
}

/**
 * AudioFeedbackUseCaseDecorator<TRequest, TState> (AOP Aspect / GoF Decorator)
 *
 * Cross-cutting decorator that forwards every MoveOutcome produced by a wrapped
 * gameplay use case (e.g. ApplyMoveUseCase) to an IGameAudioEventListener.
 * Keeps GameEngine and use cases free of audio dependencies (SRP / OCP / DIP).
 */
export class AudioFeedbackUseCaseDecorator<
  TRequest,
  TState extends BaseGameState<unknown>,
> implements IUseCase<TRequest, MoveOutcome<TState>>
{
  private readonly inner: IUseCase<TRequest, MoveOutcome<TState>>;
  private readonly audioListener: IGameAudioEventListener;

  public constructor(config: AudioFeedbackUseCaseConfig<TRequest, TState>) {
    this.inner = config.inner;
    this.audioListener = config.audioListener;
  }

  public async execute(request: TRequest): Promise<MoveOutcome<TState>> {
    const outcome = await this.inner.execute(request);
    this.audioListener.onMoveOutcome(outcome);
    return outcome;
  }
}
