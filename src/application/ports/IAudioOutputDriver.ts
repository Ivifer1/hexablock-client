import type { AudioResourceSource } from './audio-types';

/**
 * Low-level playback driver port (DIP/Adapter boundary).
 * Concrete platform implementations (e.g. Expo Audio, Web Audio, Silent/Noop)
 * implement this contract in outer layers without coupling inner layers to any SDK.
 */
export interface IAudioOutputDriver {
  playEffect(source: AudioResourceSource): void;
  playLoopingTrack(source: AudioResourceSource): void;
  stopTrack(): void;
  pauseTrack(): void;
  resumeTrack(): void;
}
