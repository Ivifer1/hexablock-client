import type { ITokenStoragePort } from '../../application/ports';
import type { ITokenStore } from './InMemoryTokenStore';

/**
 * Token store backed by an asynchronous persistence port while keeping a
 * synchronous in-memory cache for outgoing HTTP requests.
 */
export class PersistentTokenStore implements ITokenStore {
  private token: string | null = null;
  private hasLocalMutation = false;

  public constructor(private readonly storage: ITokenStoragePort) {}

  public getToken(): string | null {
    return this.token;
  }

  public setToken(token: string): void {
    this.hasLocalMutation = true;
    this.token = token;
    void this.storage.saveToken(token).catch(() => undefined);
  }

  public clear(): void {
    this.hasLocalMutation = true;
    this.token = null;
    void this.storage.clearToken().catch(() => undefined);
  }

  public async hydrate(): Promise<string | null> {
    if (this.token !== null) {
      return this.token;
    }

    try {
      const stored = await this.storage.loadToken();
      if (!this.hasLocalMutation && stored && stored.trim().length > 0) {
        this.token = stored;
      }
    } catch {
      return this.token;
    }

    return this.token;
  }
}
