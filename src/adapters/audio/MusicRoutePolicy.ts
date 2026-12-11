import type { MusicTrackId } from '../../application/ports';

/**
 * IScreenMusicPolicy (Adapter - GoF Strategy)
 *
 * Maps an application screen or route identifier to a semantic background
 * music track ID (or null for silence), keeping screen-to-track routing
 * open for extension without modifying MusicChannel or UI components (OCP).
 */
export interface IScreenMusicPolicy {
  resolveTrack(screenKey: string): MusicTrackId | null;
}

export type ScreenMusicMap = Readonly<Record<string, MusicTrackId | null>>;

export interface MapScreenMusicPolicyOptions {
  readonly routes: ScreenMusicMap;
  readonly fallbackTrackId?: MusicTrackId | null;
}

/**
 * MapScreenMusicPolicy (Adapter - Strategy implementation)
 *
 * Configurable map-based routing strategy. Adding a new mode track (e.g., Hexa Relic
 * or a future fifth variant) only registers an entry rather than branching in code.
 */
export class MapScreenMusicPolicy implements IScreenMusicPolicy {
  private readonly routes = new Map<string, MusicTrackId | null>();
  private readonly fallbackTrackId: MusicTrackId | null;

  public constructor(options: MapScreenMusicPolicyOptions) {
    this.fallbackTrackId = options.fallbackTrackId ?? null;
    for (const [screenKey, trackId] of Object.entries(options.routes)) {
      this.routes.set(screenKey, trackId);
    }
  }

  public registerRoute(screenKey: string, trackId: MusicTrackId | null): void {
    this.routes.set(screenKey, trackId);
  }

  public resolveTrack(screenKey: string): MusicTrackId | null {
    if (this.routes.has(screenKey)) {
      return this.routes.get(screenKey) ?? null;
    }
    return this.fallbackTrackId;
  }
}
