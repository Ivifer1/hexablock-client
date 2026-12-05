import type { MusicTrackId } from './audio-types';

/**
 * Segregated port (ISP) for controlling background music playback.
 */
export interface IMusicPlayer {
  playMusic(trackId: MusicTrackId): void;
  stopMusic(): void;
  pauseMusic(): void;
  resumeMusic(): void;
  isMusicEnabled(): boolean;
}
