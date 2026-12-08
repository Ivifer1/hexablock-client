import {
  STANDARD_SOUND_EFFECTS,
  type IGameEventSoundPolicy,
  type SoundEffectId,
} from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';
import { FIT_EVENT_TYPES } from '../../domain/variants/hexa-fit';

export interface FitEventSoundPolicyConfig {
  readonly placeSoundId?: SoundEffectId;
  readonly rotateSoundId?: SoundEffectId;
  readonly removeSoundId?: SoundEffectId;
  readonly seamFitSoundId?: SoundEffectId;
  readonly halfMilestoneSoundId?: SoundEffectId;
  readonly nearCompleteSoundId?: SoundEffectId;
  readonly completeSoundId?: SoundEffectId;
}

/**
 * FitEventSoundPolicy (GoF Strategy implementing IGameEventSoundPolicy)
 *
 * Maps Hexa Fit domain events to positive-feedback SFX cues (piece placement,
 * tight multi-edge seam snaps, 50%/80% figure progress milestones, 60° rotation,
 * lift/remove, and figure completion) without modifying GameAudioEventListener (OCP).
 */
export class FitEventSoundPolicy implements IGameEventSoundPolicy {
  private readonly placeSoundId: SoundEffectId;
  private readonly rotateSoundId: SoundEffectId;
  private readonly removeSoundId: SoundEffectId;
  private readonly seamFitSoundId: SoundEffectId;
  private readonly halfMilestoneSoundId: SoundEffectId;
  private readonly nearCompleteSoundId: SoundEffectId;
  private readonly completeSoundId: SoundEffectId;

  public constructor(config: FitEventSoundPolicyConfig = {}) {
    this.placeSoundId = config.placeSoundId ?? STANDARD_SOUND_EFFECTS.PIECE_PLACE;
    this.rotateSoundId = config.rotateSoundId ?? STANDARD_SOUND_EFFECTS.PIECE_ROTATE;
    this.removeSoundId = config.removeSoundId ?? STANDARD_SOUND_EFFECTS.PIECE_SELECT;
    this.seamFitSoundId = config.seamFitSoundId ?? STANDARD_SOUND_EFFECTS.CLEAR;
    this.halfMilestoneSoundId = config.halfMilestoneSoundId ?? STANDARD_SOUND_EFFECTS.COMBO;
    this.nearCompleteSoundId = config.nearCompleteSoundId ?? this.halfMilestoneSoundId;
    this.completeSoundId = config.completeSoundId ?? STANDARD_SOUND_EFFECTS.VICTORY;
  }

  public supports(eventType: string): boolean {
    return (
      eventType === FIT_EVENT_TYPES.PIECE_PLACED ||
      eventType === FIT_EVENT_TYPES.PIECE_ROTATED ||
      eventType === FIT_EVENT_TYPES.PIECE_REMOVED ||
      eventType === FIT_EVENT_TYPES.FIGURE_COMPLETED
    );
  }

  public resolveSounds(event: GameEvent): readonly SoundEffectId[] {
    if (event.type === FIT_EVENT_TYPES.PIECE_PLACED) {
      return this.resolvePlacementSounds(event);
    }
    if (event.type === FIT_EVENT_TYPES.PIECE_ROTATED) {
      return [this.rotateSoundId];
    }
    if (event.type === FIT_EVENT_TYPES.PIECE_REMOVED) {
      return [this.removeSoundId];
    }
    if (event.type === FIT_EVENT_TYPES.FIGURE_COMPLETED) {
      return [this.completeSoundId];
    }
    return [];
  }

  private resolvePlacementSounds(event: GameEvent): readonly SoundEffectId[] {
    const payload = event.payload ?? {};
    const prev = typeof payload.previousCoverageRatio === 'number' ? payload.previousCoverageRatio : 0;
    const curr = typeof payload.currentCoverageRatio === 'number' ? payload.currentCoverageRatio : 0;
    const contacts = typeof payload.adjacentContacts === 'number' ? payload.adjacentContacts : 0;
    const bonus = this.resolveBonusSound(prev, curr, contacts);
    return bonus ? [this.placeSoundId, bonus] : [this.placeSoundId];
  }

  private resolveBonusSound(
    prev: number,
    curr: number,
    contacts: number,
  ): SoundEffectId | undefined {
    if (curr >= 1) {
      return undefined;
    }
    if (prev < 0.8 && curr >= 0.8) {
      return this.nearCompleteSoundId;
    }
    if (prev < 0.5 && curr >= 0.5) {
      return this.halfMilestoneSoundId;
    }
    return contacts >= 3 ? this.seamFitSoundId : undefined;
  }
}
