import type { IKeyValueStoragePort } from '../../application/ports';
import { InMemoryKeyValueStorage } from './InMemoryKeyValueStorage';

/**
 * SessionScopedKeyValueStorage (Adapters Layer — IKeyValueStoragePort / GoF Proxy)
 *
 * Routes reads and writes to persistent storage only when an authenticated
 * account is active (`shouldPersist() === true`). Guest and offline-without-account
 * sessions use an ephemeral in-memory store so no guest progress survives app restarts.
 * Removals always clean both stores so sign-out cleanup reaches persisted account keys.
 */
export class SessionScopedKeyValueStorage implements IKeyValueStoragePort {
  public constructor(
    private readonly persistent: IKeyValueStoragePort,
    private readonly shouldPersist: () => boolean,
    private readonly ephemeral: InMemoryKeyValueStorage = new InMemoryKeyValueStorage(),
  ) {}

  public async getItem(key: string): Promise<string | null> {
    return this.activeStore().getItem(key);
  }

  public async setItem(key: string, value: string): Promise<void> {
    await this.activeStore().setItem(key, value);
  }

  public async removeItem(key: string): Promise<void> {
    await Promise.all([
      this.persistent.removeItem(key),
      this.ephemeral.removeItem(key),
    ]);
  }

  public clearEphemeral(): void {
    this.ephemeral.clear();
  }

  private activeStore(): IKeyValueStoragePort {
    return this.shouldPersist() ? this.persistent : this.ephemeral;
  }
}
