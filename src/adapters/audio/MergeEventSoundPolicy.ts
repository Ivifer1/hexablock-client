import {
  STANDARD_SOUND_EFFECTS,
  type IGameEventSoundPolicy,
  type SoundEffectId,
} from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';
import { MERGE_EVENT_TYPES } from '../../domain/variants/hexa-merge';

export interface MergeEventSoundPolicyConfig {
  readonly singleMergeSoundId?: SoundEffectId;
  readonly comboSoundId?: SoundEffectId;
  readonly superComboSoundId?: SoundEffectId;
  readonly megaComboSoundId?: SoundEffectId;
  readonly milestoneSoundId?: SoundEffectId;
}

function readMergeChain(payload: Readonly<Record<string, unknown>> | undefined): number {
  const value = payload?.mergeChain;
  return typeof value === 'number' && Number.isFinite(value) ? value : 1;
}

/**
 * MergeEventSoundPolicy (GoF Strategy implementing IGameEventSoundPolicy)
 *
 * Maps Hexa Merge domain events to semantic SFX cues for AOP audio playback:
 * - First merge or unchained merge (mergeChain <= 1) -> CLEAR
 * - Consecutive chained merges reusing a tile merged in the previous turn:
 *   mergeChain === 2 -> COMBO, 3 -> COMBO_SUPER, 4+ -> COMBO_MEGA
 * - Milestone achieved -> VICTORY
 * Base slide movement is already voiced once by GameAudioEventListener (PIECE_PLACE).
 */
export class MergeEventSoundPolicy implements IGameEventSoundPolicy {
  private readonly singleMergeSoundId: SoundEffectId;
  private readonly comboSoundId: SoundEffectId;
  private readonly superComboSoundId: SoundEffectId;
  private readonly megaComboSoundId: SoundEffectId;
  private readonly milestoneSoundId: SoundEffectId;
  private readonly supportedTypes: ReadonlySet<string> = new Set([
    MERGE_EVENT_TYPES.TILES_MERGED,
    MERGE_EVENT_TYPES.MILESTONE_REACHED,
  ]);

  public constructor(config: MergeEventSoundPolicyConfig = {}) {
    this.singleMergeSoundId = config.singleMergeSoundId ?? STANDARD_SOUND_EFFECTS.CLEAR;
    this.comboSoundId = config.comboSoundId ?? STANDARD_SOUND_EFFECTS.COMBO;
    this.superComboSoundId = config.superComboSoundId ?? this.comboSoundId;
    this.megaComboSoundId = config.megaComboSoundId ?? this.superComboSoundId;
    this.milestoneSoundId = config.milestoneSoundId ?? STANDARD_SOUND_EFFECTS.VICTORY;
  }

  public supports(eventType: string): boolean {
    return this.supportedTypes.has(eventType);
  }

  public resolveSounds(event: GameEvent): readonly SoundEffectId[] {
    if (event.type === MERGE_EVENT_TYPES.TILES_MERGED) {
      const mergeChain = readMergeChain(event.payload);
      if (mergeChain >= 4) {
        return [this.megaComboSoundId];
      }
      if (mergeChain === 3) {
        return [this.superComboSoundId];
      }
      if (mergeChain === 2) {
        return [this.comboSoundId];
      }
      return [this.singleMergeSoundId];
    }
    if (event.type === MERGE_EVENT_TYPES.MILESTONE_REACHED) {
      return [this.milestoneSoundId];
    }
    return [];
  }
}
