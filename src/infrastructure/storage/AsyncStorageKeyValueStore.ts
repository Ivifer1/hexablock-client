import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IKeyValueStoragePort } from '../../application/ports';

/**
 * AsyncStorageKeyValueStore (Infrastructure Layer — IKeyValueStoragePort)
 *
 * Cross-platform (iOS, Android, Web) persistent key-value storage backed by
 * @react-native-async-storage/async-storage.
 */
export class AsyncStorageKeyValueStore implements IKeyValueStoragePort {
  public async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  }

  public async setItem(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // Keep the app responsive if device storage quota is exceeded.
    }
  }

  public async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Ignore storage deletion failures.
    }
  }
}
