import type {
  IAudioAssetCatalog,
  IAudioOutputDriver,
  IMusicPlayer,
  MusicTrackId,
} from '../../application/ports';

export interface MusicChannelDeps {
  readonly driver: IAudioOutputDriver;
  readonly catalog: IAudioAssetCatalog;
  readonly initialEnabled?: boolean;
}

/**
 * MusicChannel (Adapter)
 *
 * Single responsibility: manage background music enabled/paused state,
 * track the active track ID, and coordinate looping playback via IAudioOutputDriver.
 */
export class MusicChannel implements IMusicPlayer {
  private readonly driver: IAudioOutputDriver;
  private readonly catalog: IAudioAssetCatalog;
  private enabled: boolean;
  private activeTrackId: MusicTrackId | null = null;
  private paused = false;
  private driverHasTrack = false;

  public constructor(deps: MusicChannelDeps) {
    this.driver = deps.driver;
    this.catalog = deps.catalog;
    this.enabled = deps.initialEnabled ?? true;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.driverHasTrack = false;
      this.driver.stopTrack();
      return;
    }
    if (this.activeTrackId !== null && !this.paused && !this.driverHasTrack) {
      this.startActiveTrack();
    }
  }

  public isMusicEnabled(): boolean {
    return this.enabled;
  }

  public getActiveTrackId(): MusicTrackId | null {
    return this.activeTrackId;
  }

  public playMusic(trackId: MusicTrackId): void {
    if (
      this.activeTrackId === trackId &&
      !this.paused &&
      (!this.enabled || this.driverHasTrack)
    ) {
      return;
    }
    this.activeTrackId = trackId;
    this.paused = false;
    if (!this.enabled) {
      this.driverHasTrack = false;
      return;
    }
    this.startActiveTrack();
  }

  public stopMusic(): void {
    this.activeTrackId = null;
    this.paused = false;
    this.driverHasTrack = false;
    this.driver.stopTrack();
  }

  public pauseMusic(): void {
    if (this.activeTrackId === null || this.paused) return;
    this.paused = true;
    if (this.enabled && this.driverHasTrack) {
      this.driver.pauseTrack();
    }
  }

  public resumeMusic(): void {
    if (this.activeTrackId === null || !this.paused) return;
    this.paused = false;
    if (!this.enabled) return;
    if (this.driverHasTrack) {
      this.driver.resumeTrack();
    } else {
      this.startActiveTrack();
    }
  }

  private startActiveTrack(): void {
    if (this.activeTrackId === null) return;
    const source = this.catalog.resolveMusic(this.activeTrackId);
    if (source === undefined) {
      this.driverHasTrack = false;
      return;
    }
    this.driver.playLoopingTrack(source);
    this.driverHasTrack = true;
  }
}
