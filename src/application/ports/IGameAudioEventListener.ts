import type { MoveOutcome } from '../../domain/engine/move-outcome';
import type { GameEvent } from '../../domain/rules/game-event';
import type { BaseGameState } from '../../domain/rules/game-state';

/**
 * Observer port reacting to gameplay outcomes and domain events to emit audio cues.
 */
export interface IGameAudioEventListener {
  onMoveOutcome(outcome: MoveOutcome<BaseGameState<unknown>>): void;
  onGameEvent(event: GameEvent): void;
}
