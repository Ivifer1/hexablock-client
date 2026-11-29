import type { VariantId } from '../value-objects/variant-id';

/**
 * IGameSessionStore<TState> (Application Output Port - DIP)
 *
 * Intent-based persistence port for auto-saving active game state snapshots
 * after successful use case executions.
 */
export interface IGameSessionStore<TState> {
  saveSnapshot(variantId: VariantId, state: TState): Promise<void>;
}
