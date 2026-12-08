import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { ITokenStoragePort } from '../../application/ports';

const DEFAULT_TOKEN_KEY = 'hexablock_auth_access_token';

interface WebStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getWebStorage(): WebStorageLike | null {
  try {
    const candidate = (globalThis as { localStorage?: WebStorageLike }).localStorage;
    if (
      candidate &&
      typeof candidate.getItem === 'function' &&
      typeof candidate.setItem === 'function' &&
      typeof candidate.removeItem === 'function'
    ) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Infrastructure storage for the active JWT using Expo SecureStore on iOS/Android
 * (including Expo Go) and localStorage on Web.
 */
export class ExpoTokenStorage implements ITokenStoragePort {
  public constructor(private readonly storageKey: string = DEFAULT_TOKEN_KEY) {}

  public async loadToken(): Promise<string | null> {
    if (Platform.OS === 'web') {
      try {
        return getWebStorage()?.getItem(this.storageKey) ?? null;
      } catch {
        return null;
      }
    }

    try {
      return await SecureStore.getItemAsync(this.storageKey);
    } catch {
      return null;
    }
  }

  public async saveToken(token: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        getWebStorage()?.setItem(this.storageKey, token);
      } catch {
        // Ignore storage quota/privacy mode failures.
      }
      return;
    }

    try {
      await SecureStore.setItemAsync(this.storageKey, token);
    } catch {
      // Ignore native keychain failures to keep the in-memory session usable.
    }
  }

  public async clearToken(): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        getWebStorage()?.removeItem(this.storageKey);
      } catch {
        // Ignore storage errors on clear.
      }
      return;
    }

    try {
      await SecureStore.deleteItemAsync(this.storageKey);
    } catch {
      // Ignore native keychain errors on clear.
    }
  }
}
