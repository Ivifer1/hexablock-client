import {
  STANDARD_SOUND_EFFECTS,
  type IGameEventSoundPolicy,
  type SoundEffectId,
} from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';
import { HEXA_RELIC_EVENT_TYPES } from '../../domain/variants/hexa-relic';

export interface RelicEventSoundPolicyConfig {
  readonly singleHandSoundId?: SoundEffectId;
  readonly comboHandSoundId?: SoundEffectId;
  readonly roundClearedSoundId?: SoundEffectId;
  readonly powerUpSoundId?: SoundEffectId;
  readonly relicActionSoundId?: SoundEffectId;
}

/**
 * RelicEventSoundPolicy (Adapter - GoF Strategy implementing IGameEventSoundPolicy)
 *
 * Maps Hexa Relic domain events to semantic SFX cues without modifying
 * GameAudioEventListener or inner ports (OCP / DIP).
 */
export class RelicEventSoundPolicy implements IGameEventSoundPolicy {
  private readonly singleHandSoundId: SoundEffectId;
  private readonly comboHandSoundId: SoundEffectId;
  private readonly roundClearedSoundId: SoundEffectId;
  private readonly powerUpSoundId: SoundEffectId;
  private readonly relicActionSoundId: SoundEffectId;
  private readonly supportedTypes: ReadonlySet<string> = new Set([
    HEXA_RELIC_EVENT_TYPES.HAND_PLAYED,
    HEXA_RELIC_EVENT_TYPES.ROUND_CLEARED,
    HEXA_RELIC_EVENT_TYPES.POWERUP_USED,
    HEXA_RELIC_EVENT_TYPES.RELIC_EQUIPPED,
    HEXA_RELIC_EVENT_TYPES.RELIC_SWAPPED,
    HEXA_RELIC_EVENT_TYPES.RELIC_SOLD,
  ]);

  public constructor(config: RelicEventSoundPolicyConfig = {}) {
    this.singleHandSoundId = config.singleHandSoundId ?? STANDARD_SOUND_EFFECTS.CLEAR;
    this.comboHandSoundId = config.comboHandSoundId ?? STANDARD_SOUND_EFFECTS.COMBO;
    this.roundClearedSoundId = config.roundClearedSoundId ?? STANDARD_SOUND_EFFECTS.VICTORY;
    this.powerUpSoundId = config.powerUpSoundId ?? STANDARD_SOUND_EFFECTS.UI_CONFIRM;
    this.relicActionSoundId = config.relicActionSoundId ?? STANDARD_SOUND_EFFECTS.UI_CONFIRM;
  }

  public supports(eventType: string): boolean {
    return this.supportedTypes.has(eventType);
  }

  public resolveSounds(event: GameEvent): readonly SoundEffectId[] {
    if (event.type === HEXA_RELIC_EVENT_TYPES.HAND_PLAYED) {
      const patternKey = event.payload?.patternKey;
      if (typeof patternKey === 'string' && patternKey !== 'SINGLE') {
        return [this.comboHandSoundId];
      }
      return [this.singleHandSoundId];
    }
    if (event.type === HEXA_RELIC_EVENT_TYPES.ROUND_CLEARED) {
      return [this.roundClearedSoundId];
    }
    if (event.type === HEXA_RELIC_EVENT_TYPES.POWERUP_USED) {
      return [this.powerUpSoundId];
    }
    if (
      event.type === HEXA_RELIC_EVENT_TYPES.RELIC_EQUIPPED ||
      event.type === HEXA_RELIC_EVENT_TYPES.RELIC_SWAPPED
    ) {
      return [this.relicActionSoundId];
    }
    if (event.type === HEXA_RELIC_EVENT_TYPES.RELIC_SOLD) {
      return [STANDARD_SOUND_EFFECTS.UI_TAP];
    }
    return [];
  }
}
