import type { IKeyValueStoragePort } from '../../application/ports';

/**
 * InMemoryKeyValueStorage (Adapters Layer — IKeyValueStoragePort)
 *
 * Volatile key-value storage used in automated tests and as an in-memory fallback.
 */
export class InMemoryKeyValueStorage implements IKeyValueStoragePort {
  private readonly store = new Map<string, string>();

  public async getItem(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  public async setItem(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  public async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }

  public clear(): void {
    this.store.clear();
  }
}
