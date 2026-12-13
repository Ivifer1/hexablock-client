import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { HttpFetch } from '../../src/adapters/http';
import type { ITokenStoragePort } from '../../src/application/ports';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../src/infrastructure/homeModeRegistrations';
import { ExpoTokenStorage } from '../../src/infrastructure/storage';

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

class FakeTokenStorage implements ITokenStoragePort {
  public token: string | null = null;

  public async loadToken(): Promise<string | null> {
    return this.token;
  }

  public async saveToken(token: string): Promise<void> {
    this.token = token;
  }

  public async clearToken(): Promise<void> {
    this.token = null;
  }
}

describe('Session persistence across app restarts', () => {
  it('should_persist_session_across_restarts_and_clear_when_signing_out', async () => {
    // Arrange
    const storage = new FakeTokenStorage();
    const firstFetch: jest.MockedFunction<HttpFetch> = jest.fn().mockResolvedValue(
      mockJsonResponse(200, {
        user: { id: 'u1', username: 'leo', role: 'player' },
        accessToken: 'jwt-persisted-123',
        expiresIn: 604800,
      }),
    );

    const firstRoot = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      apiBaseUrl: 'https://api.example.test',
      fetchFn: firstFetch,
      tokenStorage: storage,
    });
    // Act
    const loginResult = await firstRoot.authGateway.login({
      identifier: 'leo',
      password: 'secret123',
    });

    expect(loginResult).toEqual({ ok: true, displayName: 'leo' });
    expect(storage.token).toBe('jwt-persisted-123');

    // Simulate closing and reopening the app with a fresh CompositionRoot sharing the same storage.
    const secondFetch: jest.MockedFunction<HttpFetch> = jest.fn(async (url) => {
      if (url.endsWith('/api/v1/auth/me')) {
        return mockJsonResponse(200, { id: 'u1', username: 'leo', role: 'player' });
      }
      return mockJsonResponse(200, { items: [] });
    });
    const secondRoot = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      apiBaseUrl: 'https://api.example.test',
      fetchFn: secondFetch,
      tokenStorage: storage,
    });
    secondRoot.initializeHome();
    expect(secondRoot.homeOutput.current?.hasSession).toBe(false);
    expect(secondRoot.sessionReader.getSnapshot()).toEqual({
      isAuthenticated: false,
      displayName: null,
    });

    const restored = await secondRoot.restoreSession();

    expect(restored).toBe(true);
    expect(secondRoot.homeOutput.current?.hasSession).toBe(true);
    expect(secondRoot.sessionReader.getSnapshot()).toEqual({
      isAuthenticated: true,
      displayName: 'leo',
    });

    // Sign out clears persisted token so a third restart stays logged out.
    secondRoot.sessionActions.signOut();
    expect(storage.token).toBeNull();

    const thirdFetch: jest.MockedFunction<HttpFetch> = jest.fn();
    const thirdRoot = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      apiBaseUrl: 'https://api.example.test',
      fetchFn: thirdFetch,
      tokenStorage: storage,
    });
    // Assert
    expect(await thirdRoot.restoreSession()).toBe(false);
    expect(thirdFetch).not.toHaveBeenCalled();
  });
});

describe('ExpoTokenStorage', () => {
  const originalOs = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
    jest.clearAllMocks();
  });

  it('should_delegate_to_expo_secure_store_when_running_on_native_platforms', async () => {
    // Arrange
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('native-jwt');
    const storage = new ExpoTokenStorage('test_token_key');

    // Act
    await storage.saveToken('native-jwt');
    const loaded = await storage.loadToken();
    await storage.clearToken();

    // Assert
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('test_token_key', 'native-jwt');
    expect(loaded).toBe('native-jwt');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('test_token_key');
  });

  it('should_delegate_to_localStorage_when_running_on_web', async () => {
    // Arrange
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const map = new Map<string, string>();
    const fakeLocalStorage = {
      getItem: jest.fn((key: string) => map.get(key) ?? null),
      setItem: jest.fn((key: string, value: string) => {
        map.set(key, value);
      }),
      removeItem: jest.fn((key: string) => {
        map.delete(key);
      }),
    };
    const previousLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      value: fakeLocalStorage,
      configurable: true,
      writable: true,
    });

    try {
      // Act
      const storage = new ExpoTokenStorage('web_token_key');
      await storage.saveToken('web-jwt');
      const loaded = await storage.loadToken();
      await storage.clearToken();
      const afterClear = await storage.loadToken();

      // Assert
      expect(loaded).toBe('web-jwt');
      expect(afterClear).toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        value: previousLocalStorage,
        configurable: true,
        writable: true,
      });
    }
  });
});
