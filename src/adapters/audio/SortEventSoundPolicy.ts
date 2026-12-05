import {
  STANDARD_SOUND_EFFECTS,
  type IGameEventSoundPolicy,
  type SoundEffectId,
} from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';
import { SORT_EVENT_TYPES } from '../../domain/variants/hexa-sort';

export interface SortEventSoundPolicyConfig {
  readonly transferSoundId?: SoundEffectId;
  readonly comboSoundId?: SoundEffectId;
  readonly superComboSoundId?: SoundEffectId;
  readonly megaComboSoundId?: SoundEffectId;
  readonly clearSoundId?: SoundEffectId;
}

/**
 * SortEventSoundPolicy (GoF Strategy implementing IGameEventSoundPolicy)
 *
 * Maps Hexa Sort domain events (tiered cascade transfer by depth, stack clear)
 * to semantic sound effect cues without modifying GameAudioEventListener (OCP).
 */
export class SortEventSoundPolicy implements IGameEventSoundPolicy {
  private readonly transferSoundId: SoundEffectId;
  private readonly comboSoundId: SoundEffectId;
  private readonly superComboSoundId: SoundEffectId;
  private readonly megaComboSoundId: SoundEffectId;
  private readonly clearSoundId: SoundEffectId;

  public constructor(config: SortEventSoundPolicyConfig = {}) {
    this.transferSoundId = config.transferSoundId ?? STANDARD_SOUND_EFFECTS.PIECE_ROTATE;
    this.comboSoundId = config.comboSoundId ?? STANDARD_SOUND_EFFECTS.COMBO;
    this.superComboSoundId = config.superComboSoundId ?? this.comboSoundId;
    this.megaComboSoundId = config.megaComboSoundId ?? this.superComboSoundId;
    this.clearSoundId = config.clearSoundId ?? STANDARD_SOUND_EFFECTS.CLEAR;
  }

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
      if (depth >= 4) {
        return [this.megaComboSoundId];
      }
      if (depth === 3) {
        return [this.superComboSoundId];
      }
      if (depth === 2) {
        return [this.comboSoundId];
      }
      return [this.transferSoundId];
    }
    if (event.type === SORT_EVENT_TYPES.STACK_CLEARED) {
      return [this.clearSoundId];
    }
    return [];
  }
}
