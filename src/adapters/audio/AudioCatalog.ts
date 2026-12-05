import type {
  AudioResourceSource,
  IAudioAssetCatalog,
  MusicTrackId,
  SoundEffectId,
} from '../../application/ports';

export interface AudioCatalogSeed {
  readonly sfx?: Readonly<Record<SoundEffectId, AudioResourceSource>>;
  readonly music?: Readonly<Record<MusicTrackId, AudioResourceSource>>;
}

/**
 * AudioCatalog (Adapter - Registry)
 *
 * Stores mappings from semantic sound effect and music track IDs
 * to platform-agnostic resource sources (SRP / OCP).
 */
export class AudioCatalog implements IAudioAssetCatalog {
  private readonly sfxMap = new Map<SoundEffectId, AudioResourceSource>();
  private readonly musicMap = new Map<MusicTrackId, AudioResourceSource>();

  public constructor(seed?: AudioCatalogSeed) {
    if (seed?.sfx) {
      for (const [id, source] of Object.entries(seed.sfx)) {
        this.sfxMap.set(id, source);
      }
    }
    if (seed?.music) {
      for (const [id, source] of Object.entries(seed.music)) {
        this.musicMap.set(id, source);
      }
    }
  }

  public registerSfx(soundId: SoundEffectId, source: AudioResourceSource): void {
    this.sfxMap.set(soundId, source);
  }

  public registerMusic(trackId: MusicTrackId, source: AudioResourceSource): void {
    this.musicMap.set(trackId, source);
  }

  public resolveSfx(soundId: SoundEffectId): AudioResourceSource | undefined {
    return this.sfxMap.get(soundId);
  }

  public resolveMusic(trackId: MusicTrackId): AudioResourceSource | undefined {
    return this.musicMap.get(trackId);
  }
}
