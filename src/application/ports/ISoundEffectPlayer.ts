import type { SoundEffectId } from './audio-types';

/**
 * Segregated port (ISP) for triggering short sound effects.
 * Callers that only emit SFX never depend on music or settings controls.
 */
export interface ISoundEffectPlayer {
  playSfx(soundId: SoundEffectId): void;
  isSfxEnabled(): boolean;
}
