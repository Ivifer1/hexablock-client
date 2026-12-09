import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioResourceSource, IAudioOutputDriver } from '../../application/ports';

export interface ExpoAudioPlayerLike {
  loop: boolean;
  volume?: number;
  play(): void;
  pause(): void;
  seekTo(seconds: number): Promise<void> | void;
  remove(): void;
}

export type ExpoAudioPlayerFactory = (
  source: AudioResourceSource,
) => ExpoAudioPlayerLike | null;

export function defaultExpoAudioPlayerFactory(
  source: AudioResourceSource,
): ExpoAudioPlayerLike | null {
  try {
    return createAudioPlayer(source, { keepAudioSessionActive: true });
  } catch {
    return null;
  }
}

export interface ExpoAudioOutputDriverOptions {
  readonly playerFactory?: ExpoAudioPlayerFactory;
  readonly sfxVolume?: number;
  readonly musicVolume?: number;
  readonly configureAudioMode?: () => Promise<void> | void;
}

const DEFAULT_SFX_VOLUME = 1.0;
const DEFAULT_MUSIC_VOLUME = 0.22;

function defaultConfigureAudioMode(): void {
  try {
    if (typeof setAudioModeAsync === 'function') {
      void Promise.resolve(
        setAudioModeAsync({
          playsInSilentMode: true,
          interruptionMode: 'mixWithOthers',
        }),
      ).catch(() => undefined);
    }
  } catch {
    // Audio mode configuration errors must never interrupt gameplay.
  }
}

/**
 * ExpoAudioOutputDriver (Infrastructure - GoF Adapter)
 *
 * Adapts expo-audio's AudioPlayer to the inner IAudioOutputDriver port for
 * Android and iOS (Expo Go and native builds). Caches effect players per asset
 * to avoid native MediaPlayer leaks and degrades safely on errors (LSP).
 */
export class ExpoAudioOutputDriver implements IAudioOutputDriver {
  private readonly playerFactory: ExpoAudioPlayerFactory;
  private readonly sfxVolume: number;
  private readonly musicVolume: number;
  private readonly effectPlayers = new Map<AudioResourceSource, ExpoAudioPlayerLike>();
  private readonly playedEffects = new Set<AudioResourceSource>();
  private musicPlayer: ExpoAudioPlayerLike | null = null;
  private currentTrackSource: AudioResourceSource | null = null;

  public constructor(options: ExpoAudioOutputDriverOptions = {}) {
    this.playerFactory = options.playerFactory ?? defaultExpoAudioPlayerFactory;
    this.sfxVolume = options.sfxVolume ?? DEFAULT_SFX_VOLUME;
    this.musicVolume = options.musicVolume ?? DEFAULT_MUSIC_VOLUME;
    const configure = options.configureAudioMode ?? defaultConfigureAudioMode;
    try {
      void Promise.resolve(configure()).catch(() => undefined);
    } catch {
      // Ignore audio session configuration errors.
    }
  }

  public preloadEffects(sources: readonly AudioResourceSource[]): void {
    for (const source of sources) {
      if (this.effectPlayers.has(source)) continue;
      try {
        const created = this.playerFactory(source);
        if (!created) continue;
        created.volume = this.sfxVolume;
        this.effectPlayers.set(source, created);
      } catch {
        // Ignore individual preload failures.
      }
    }
  }

  public playEffect(source: AudioResourceSource): void {
    try {
      let player = this.effectPlayers.get(source);
      if (!player) {
        const created = this.playerFactory(source);
        if (!created) return;
        created.volume = this.sfxVolume;
        player = created;
        this.effectPlayers.set(source, player);
      }

      if (this.playedEffects.has(source)) {
        const seekResult = player.seekTo(0);
        if (seekResult && typeof seekResult.then === 'function') {
          void seekResult.then(
            () => {
              this.safePlay(player);
            },
            () => {
              this.safePlay(player);
            },
          );
          return;
        }
      }

      this.playedEffects.add(source);
      this.safePlay(player);
    } catch {
      // Audio playback errors must never interrupt gameplay or UI.
    }
  }

  public playLoopingTrack(source: AudioResourceSource): void {
    try {
      if (this.currentTrackSource === source && this.musicPlayer) {
        this.safePlay(this.musicPlayer);
        return;
      }

      this.stopTrack();
      const created = this.playerFactory(source);
      if (!created) return;
      created.loop = true;
      created.volume = this.musicVolume;
      this.musicPlayer = created;
      this.currentTrackSource = source;
      this.safePlay(created);
    } catch {
      // Audio playback errors must never interrupt gameplay or UI.
    }
  }

  public stopTrack(): void {
    if (!this.musicPlayer) return;
    try {
      this.musicPlayer.pause();
      this.musicPlayer.remove();
    } catch {
      // Ignore cleanup errors.
    } finally {
      this.musicPlayer = null;
      this.currentTrackSource = null;
    }
  }

  public pauseTrack(): void {
    if (!this.musicPlayer) return;
    try {
      this.musicPlayer.pause();
    } catch {
      // Ignore pause errors.
    }
  }

  public resumeTrack(): void {
    if (!this.musicPlayer) return;
    this.safePlay(this.musicPlayer);
  }

  private safePlay(player: ExpoAudioPlayerLike): void {
    try {
      player.play();
    } catch {
      // Ignore playback errors.
    }
  }
}
