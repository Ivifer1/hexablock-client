import type { GameEvent } from '../../domain/rules/game-event';
import type { SoundEffectId } from './audio-types';

/**
 * Strategy port (OCP) that maps domain GameEvents to semantic sound effect cues.
 * New game variants plug in their own policy without modifying existing listeners.
 */
export interface IGameEventSoundPolicy {
  supports(eventType: string): boolean;
  resolveSounds(event: GameEvent): readonly SoundEffectId[];
}
