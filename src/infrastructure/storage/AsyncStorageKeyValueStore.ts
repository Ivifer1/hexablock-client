import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IKeyValueStoragePort } from '../../application/ports';

/**
 * AsyncStorageKeyValueStore (Infrastructure Layer — IKeyValueStoragePort)
 *
 * Cross-platform (iOS, Android, Web) persistent key-value storage backed by
 * @react-native-async-storage/async-storage.
 */
export class AsyncStorageKeyValueStore implements IKeyValueStoragePort {
  private readonly fallback = new Map<string, string>();

  public async getItem(key: string): Promise<string | null> {
    try {
      const value = await AsyncStorage.getItem(key);
      if (value !== null) {
        this.fallback.set(key, value);
        return value;
      }
      return this.fallback.get(key) ?? null;
    } catch {
      return this.fallback.get(key) ?? null;
    }
  }

  public async setItem(key: string, value: string): Promise<void> {
    this.fallback.set(key, value);
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // Keep the app responsive with in-memory fallback if native storage is unavailable or full.
    }
  }

  public async removeItem(key: string): Promise<void> {
    this.fallback.delete(key);
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Ignore storage deletion failures.
    }
  }
}
