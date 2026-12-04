import type { AudioResourceSource, MusicTrackId, SoundEffectId } from './audio-types';

/**
 * Registry port (DIP/OCP) mapping semantic audio IDs to platform-agnostic resource sources.
 */
export interface IAudioAssetCatalog {
  registerSfx(soundId: SoundEffectId, source: AudioResourceSource): void;
  registerMusic(trackId: MusicTrackId, source: AudioResourceSource): void;
  resolveSfx(soundId: SoundEffectId): AudioResourceSource | undefined;
  resolveMusic(trackId: MusicTrackId): AudioResourceSource | undefined;
}
