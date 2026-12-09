/**
 * IGameSessionStore<TState> (Application Output Port - DIP)
 *
 * Intent-based persistence port for auto-saving active game state snapshots
 * after successful use case executions.
 */
export interface IGameSessionStore<TState> {
  saveSnapshot(variantId: string, state: TState): Promise<void>;
}
