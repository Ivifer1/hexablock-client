import type { GameEngine } from '../../domain/engine/game-engine';
import type { BaseGameState } from '../../domain/rules/game-state';
import { GameStatus } from '../../domain/rules/game-status';
import type { IUseCase } from '../ports/IUseCase';

// Constraint `TState extends BaseGameState<unknown>` guarantees initialState
// exposes status, score, moveCount, and board for UC-001 validation.
export interface StartGameRequest<TState extends BaseGameState<unknown>> {
  readonly initialState: TState;
}

export interface StartGameResponse<TState extends BaseGameState<unknown>> {
  readonly state: TState;
}

/**
 * StartGameUseCase<TCell, TMove, TState> (Application Service - UC-001)
 *
 * Starts a reproducible game session on the generic GameEngine using the
 * supplied initial state snapshot.
 */
export class StartGameUseCase<
  TCell,
  TMove,
  TState extends BaseGameState<TCell>,
> implements IUseCase<StartGameRequest<TState>, StartGameResponse<TState>>
{
  private readonly engine: GameEngine<TCell, TMove, TState>;

  public constructor(engine: GameEngine<TCell, TMove, TState>) {
    this.engine = engine;
  }

  public async execute(
    request: StartGameRequest<TState>,
  ): Promise<StartGameResponse<TState>> {
    if (request.initialState.status !== GameStatus.PLAYING) {
      throw new Error(
        `Cannot start game: initial state must have status ${GameStatus.PLAYING}, received ${request.initialState.status}`,
      );
    }

    this.engine.start(request.initialState);

    return Object.freeze({
      state: this.engine.getState(),
    });
  }
}
