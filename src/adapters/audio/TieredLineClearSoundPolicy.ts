import type { IGameEventSoundPolicy, SoundEffectId } from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';

export interface TieredLineClearSoundConfig {
  readonly eventType: string;
  readonly singleClearSoundId: SoundEffectId;
  readonly comboSoundId: SoundEffectId;
  readonly superComboSoundId: SoundEffectId;
  readonly megaComboSoundId: SoundEffectId;
}

function readPositiveNumber(
  payload: Readonly<Record<string, unknown>> | undefined,
  key: string,
): number {
  const value = payload?.[key];
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * TieredLineClearSoundPolicy (GoF Strategy)
 *
 * Maps a line-clear domain event to progressively richer sound cues based on
 * linesCleared and streak intensity from the event payload, without coupling
 * to any concrete game variant class (OCP / DIP).
 */
export class TieredLineClearSoundPolicy implements IGameEventSoundPolicy {
  private readonly config: TieredLineClearSoundConfig;

  public constructor(config: TieredLineClearSoundConfig) {
    this.config = config;
  }

  public supports(eventType: string): boolean {
    return eventType === this.config.eventType;
  }

  public resolveSounds(event: GameEvent): readonly SoundEffectId[] {
    if (!this.supports(event.type)) return [];
    const linesCleared = readPositiveNumber(event.payload, 'linesCleared');
    const streak = readPositiveNumber(event.payload, 'streak');
    const intensity = Math.max(linesCleared, streak >= 2 ? streak : 1);

    if (intensity >= 4) {
      return [this.config.megaComboSoundId];
    }
    if (intensity === 3) {
      return [this.config.superComboSoundId];
    }
    if (intensity === 2) {
      return [this.config.comboSoundId];
    }
    return [this.config.singleClearSoundId];
  }
}
