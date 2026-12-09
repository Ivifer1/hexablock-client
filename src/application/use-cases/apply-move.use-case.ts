import type { GameEngine } from '../../domain/engine/game-engine';
import type { MoveOutcome } from '../../domain/engine/move-outcome';
import type { BaseGameState } from '../../domain/rules/game-state';
import type { IUseCase } from '../ports/IUseCase';

export interface ApplyMoveRequest<TMove> {
  readonly move: TMove;
}

/**
 * ApplyMoveUseCase<TCell, TMove, TState> (Application Service - UC-002)
 *
 * Applies a single player move through the generic GameEngine and returns
 * the resulting immutable MoveOutcome.
 */
export class ApplyMoveUseCase<
  TCell,
  TMove,
  TState extends BaseGameState<TCell>,
> implements IUseCase<ApplyMoveRequest<TMove>, MoveOutcome<TState>>
{
  private readonly engine: GameEngine<TCell, TMove, TState>;

  public constructor(engine: GameEngine<TCell, TMove, TState>) {
    this.engine = engine;
  }

  public async execute(request: ApplyMoveRequest<TMove>): Promise<MoveOutcome<TState>> {
    return this.engine.applyMove(request.move);
  }
}
