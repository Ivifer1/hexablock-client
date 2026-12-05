import {
  STANDARD_SOUND_EFFECTS,
  type IGameEventSoundPolicy,
  type SoundEffectId,
} from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';
import { MERGE_EVENT_TYPES } from '../../domain/variants/hexa-merge';

function readMergeCount(payload: Readonly<Record<string, unknown>> | undefined): number {
  const value = payload?.mergeCount;
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/**
 * MergeEventSoundPolicy (GoF Strategy implementing IGameEventSoundPolicy)
 *
 * Maps Hexa Merge domain events to standard semantic SFX cues for AOP audio
 * playback via AudioFeedbackUseCaseDecorator without coupling rules to audio.
 */
export class MergeEventSoundPolicy implements IGameEventSoundPolicy {
  private readonly supportedTypes: ReadonlySet<string> = new Set([
    MERGE_EVENT_TYPES.TILES_MOVED,
    MERGE_EVENT_TYPES.TILES_MERGED,
    MERGE_EVENT_TYPES.MILESTONE_REACHED,
  ]);

  public supports(eventType: string): boolean {
    return this.supportedTypes.has(eventType);
  }

  public resolveSounds(event: GameEvent): readonly SoundEffectId[] {
    if (event.type === MERGE_EVENT_TYPES.TILES_MOVED) {
      return [STANDARD_SOUND_EFFECTS.PIECE_PLACE];
    }
    if (event.type === MERGE_EVENT_TYPES.TILES_MERGED) {
      const mergeCount = readMergeCount(event.payload);
      return [
        mergeCount >= 2 ? STANDARD_SOUND_EFFECTS.COMBO : STANDARD_SOUND_EFFECTS.CLEAR,
      ];
    }
    if (event.type === MERGE_EVENT_TYPES.MILESTONE_REACHED) {
      return [STANDARD_SOUND_EFFECTS.VICTORY];
    }
    return [];
  }
}
