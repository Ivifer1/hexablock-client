import type { HomeSessionSnapshot, IHomeSessionReader } from '../../application/ports';

const GUEST_SESSION: HomeSessionSnapshot = {
  isAuthenticated: false,
  displayName: null,
};

export type SessionChangeListener = (
  next: HomeSessionSnapshot,
  previous: HomeSessionSnapshot,
) => void;

/**
 * In-memory session reader for Inicio until an auth adapter is connected.
 * Notifies subscribed observers whenever the active account or auth state changes.
 */
export class InMemoryHomeSessionReader implements IHomeSessionReader {
  private snapshot: HomeSessionSnapshot;
  private readonly listeners = new Set<SessionChangeListener>();

  public constructor(initialSnapshot: HomeSessionSnapshot = GUEST_SESSION) {
    this.snapshot = { ...initialSnapshot };
  }

  public getSnapshot(): HomeSessionSnapshot {
    return this.snapshot;
  }

  public setSnapshot(nextSnapshot: HomeSessionSnapshot): void {
    const previous = this.snapshot;
    const normalized: HomeSessionSnapshot = { ...nextSnapshot };
    const changed =
      previous.isAuthenticated !== normalized.isAuthenticated ||
      previous.displayName !== normalized.displayName;
    this.snapshot = normalized;
    if (!changed) {
      return;
    }
    for (const listener of this.listeners) {
      listener(this.snapshot, previous);
    }
  }

  public subscribe(listener: SessionChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
