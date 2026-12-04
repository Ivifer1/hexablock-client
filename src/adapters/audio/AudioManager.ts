import {
  STANDARD_SOUND_EFFECTS,
  type IAudioEnginePort,
  type IMusicPlayer,
  type ISoundEffectPlayer,
  type MusicTrackId,
  type SoundEffectId,
} from '../../application/ports';
import type { MusicChannel } from './MusicChannel';
import type { SoundEffectChannel } from './SoundEffectChannel';

export interface AudioManagerDeps {
  readonly sfxChannel: SoundEffectChannel;
  readonly musicChannel: MusicChannel;
  readonly confirmationSoundId?: SoundEffectId;
}

/**
 * AudioManager (GoF Facade, single-scope DI instance in CompositionRoot)
 *
 * Coordinates the segregated SoundEffectChannel and MusicChannel while exposing
 * IAudioEnginePort for Settings, ISoundEffectPlayer for gameplay/UI cues,
 * and IMusicPlayer for screen lifecycle music control.
 */
export class AudioManager implements IAudioEnginePort, ISoundEffectPlayer, IMusicPlayer {
  private readonly sfxChannel: SoundEffectChannel;
  private readonly musicChannel: MusicChannel;
  private readonly confirmationSoundId: SoundEffectId;

  public constructor(deps: AudioManagerDeps) {
    this.sfxChannel = deps.sfxChannel;
    this.musicChannel = deps.musicChannel;
    this.confirmationSoundId = deps.confirmationSoundId ?? STANDARD_SOUND_EFFECTS.UI_CONFIRM;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicChannel.setEnabled(enabled);
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxChannel.setEnabled(enabled);
  }

  public playConfirmationSfx(): void {
    this.sfxChannel.playSfx(this.confirmationSoundId);
  }

  public playSfx(soundId: SoundEffectId): void {
    this.sfxChannel.playSfx(soundId);
  }

  public isSfxEnabled(): boolean {
    return this.sfxChannel.isSfxEnabled();
  }

  public playMusic(trackId: MusicTrackId): void {
    this.musicChannel.playMusic(trackId);
  }

  public stopMusic(): void {
    this.musicChannel.stopMusic();
  }

  public pauseMusic(): void {
    this.musicChannel.pauseMusic();
  }

  public resumeMusic(): void {
    this.musicChannel.resumeMusic();
  }

  public isMusicEnabled(): boolean {
    return this.musicChannel.isMusicEnabled();
  }
}
