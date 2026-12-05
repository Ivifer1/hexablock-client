import {
  STANDARD_SOUND_EFFECTS,
  type IGameEventSoundPolicy,
  type SoundEffectId,
} from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';
import { SORT_EVENT_TYPES } from '../../domain/variants/hexa-sort';

/**
 * SortEventSoundPolicy (GoF Strategy implementing IGameEventSoundPolicy)
 *
 * Maps Hexa Sort domain events (stack placement, cascade transfer, stack clear)
 * to standard sound effect cues without modifying GameAudioEventListener (OCP).
 */
export class SortEventSoundPolicy implements IGameEventSoundPolicy {
  public supports(eventType: string): boolean {
    return (
      eventType === SORT_EVENT_TYPES.CASCADE_TRANSFER ||
      eventType === SORT_EVENT_TYPES.STACK_CLEARED
    );
  }

  public resolveSounds(event: GameEvent): readonly SoundEffectId[] {
    if (event.type === SORT_EVENT_TYPES.CASCADE_TRANSFER) {
      const depth =
        typeof event.payload?.cascadeDepth === 'number' ? event.payload.cascadeDepth : 1;
      if (depth >= 2) {
        return [STANDARD_SOUND_EFFECTS.COMBO];
      }
      return [STANDARD_SOUND_EFFECTS.PIECE_ROTATE];
    }
    if (event.type === SORT_EVENT_TYPES.STACK_CLEARED) {
      return [STANDARD_SOUND_EFFECTS.CLEAR];
    }
    return [];
  }
}
