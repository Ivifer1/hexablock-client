import type {
  IAudioAssetCatalog,
  IAudioOutputDriver,
  ISoundEffectPlayer,
  SoundEffectId,
} from '../../application/ports';

export interface SoundEffectChannelDeps {
  readonly driver: IAudioOutputDriver;
  readonly catalog: IAudioAssetCatalog;
  readonly initialEnabled?: boolean;
}

/**
 * SoundEffectChannel (Adapter)
 *
 * Single responsibility: manage sound-effect mute state, resolve SFX assets
 * through IAudioAssetCatalog, and dispatch playback to IAudioOutputDriver.
 */
export class SoundEffectChannel implements ISoundEffectPlayer {
  private readonly driver: IAudioOutputDriver;
  private readonly catalog: IAudioAssetCatalog;
  private enabled: boolean;

  public constructor(deps: SoundEffectChannelDeps) {
    this.driver = deps.driver;
    this.catalog = deps.catalog;
    this.enabled = deps.initialEnabled ?? true;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isSfxEnabled(): boolean {
    return this.enabled;
  }

  public playSfx(soundId: SoundEffectId): void {
    if (!this.enabled) return;
    const source = this.catalog.resolveSfx(soundId);
    if (source === undefined) return;
    this.driver.playEffect(source);
  }
}
