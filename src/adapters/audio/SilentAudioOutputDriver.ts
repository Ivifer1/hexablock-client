import type { AudioResourceSource, IAudioOutputDriver } from '../../application/ports';

/**
 * SilentAudioOutputDriver (Null Object / Adapter)
 *
 * Safe no-op implementation of IAudioOutputDriver for tests and headless environments.
 * Fully substitutable for any platform audio driver without throwing (LSP).
 */
export class SilentAudioOutputDriver implements IAudioOutputDriver {
  public playEffect(_source: AudioResourceSource): void {
    // Intentionally silent.
  }

  public playLoopingTrack(_source: AudioResourceSource): void {
    // Intentionally silent.
  }

  public stopTrack(): void {
    // Intentionally silent.
  }

  public pauseTrack(): void {
    // Intentionally silent.
  }

  public resumeTrack(): void {
    // Intentionally silent.
  }
}
