import type { GameEvent } from '../rules/game-event';
import type { BaseGameState } from '../rules/game-state';

export interface PowerUpTarget<TCoord = unknown> {
  readonly coord?: TCoord;
  readonly slotIndex?: number;
  readonly color?: string;
}

export interface PowerUpResult<TState> {
  readonly nextState: TState;
  readonly events: readonly GameEvent[];
}

/**
 * IPowerUp<TCell, TState, TCoord> (GoF Strategy)
 *
 * Variant-agnostic contract for active consumable power-ups (e.g. break a cell,
 * paint a wildcard, double turn multiplier, shuffle hand). Any HexaBlock variant
 * can register and execute implementations inside its rules without altering GameEngine.
 */
export interface IPowerUp<
  TCell,
  TState extends BaseGameState<TCell>,
  TCoord = unknown,
> {
  readonly id: string;
  readonly nameKey: string;
  readonly descriptionKey: string;
  canActivate(state: TState, target?: PowerUpTarget<TCoord>): boolean;
  activate(state: TState, target?: PowerUpTarget<TCoord>): PowerUpResult<TState>;
}
