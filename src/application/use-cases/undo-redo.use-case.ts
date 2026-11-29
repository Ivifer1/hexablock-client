import type { GameEngine } from '../../domain/engine/game-engine';
import type { MoveOutcome } from '../../domain/engine/move-outcome';
import type { BaseGameState } from '../../domain/rules/game-state';
import type { IUseCase } from '../ports/IUseCase';
import { HistoryDirection } from '../value-objects/history-direction';

export interface UndoRedoRequest {
  readonly direction: HistoryDirection;
}

export interface UndoRedoResponse<TState extends BaseGameState<unknown>> {
  readonly outcome: MoveOutcome<TState>;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

/**
 * UndoRedoUseCase<TCell, TMove, TState> (Application Service - UC-003)
 *
 * Navigates move history (UNDO or REDO) on the generic GameEngine and reports
 * the restored outcome alongside updated undo/redo availability.
 */
export class UndoRedoUseCase<
  TCell,
  TMove,
  TState extends BaseGameState<TCell>,
> implements IUseCase<UndoRedoRequest, UndoRedoResponse<TState>>
{
  private readonly engine: GameEngine<TCell, TMove, TState>;

  public constructor(engine: GameEngine<TCell, TMove, TState>) {
    this.engine = engine;
  }

  public async execute(request: UndoRedoRequest): Promise<UndoRedoResponse<TState>> {
    const outcome =
      request.direction === HistoryDirection.UNDO
        ? this.engine.undo()
        : this.engine.redo();

    return Object.freeze({
      outcome,
      canUndo: this.engine.canUndo(),
      canRedo: this.engine.canRedo(),
    });
  }
}
