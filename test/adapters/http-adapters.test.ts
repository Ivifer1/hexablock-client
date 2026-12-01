import {
  HttpAuthGateway,
  HttpClient,
  HttpLevelCatalogProvider,
  HttpProgressRepository,
  InMemoryTokenStore,
  type HttpFetch,
} from '../../src/adapters/http';
import { GameProgress } from '../../src/domain/progress';
import {
  DefaultLevelCatalogProvider,
  InMemoryHomeSessionReader,
} from '../../src/adapters/presentation';
import type { GameModeDescriptor } from '../../src/application/modes';

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

const SAMPLE_LEVEL_MODE: GameModeDescriptor = {
  id: 'fit',
  remoteGameId: 'hexa-fit',
  nameKey: 'game.fit.name',
  descriptionKey: 'game.fit.desc',
  entryKind: 'LEVELS',
  progressDescriptor: 'levels',
  totalLevels: 3,
  previewKey: 'fit',
  iconKey: 'fit',
  accentColor: '#D97706',
  hudComponents: ['score'],
  controls: ['pause'],
};

describe('HttpAuthGateway', () => {
  it('should_store_token_and_update_session_when_login_succeeds', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest.fn().mockResolvedValue(
      mockJsonResponse(200, {
        user: { id: 'u1', username: 'sebas', role: 'player' },
        accessToken: 'jwt-token-123',
        expiresIn: 604800,
      }),
    );
    const tokenStore = new InMemoryTokenStore();
    const sessionReader = new InMemoryHomeSessionReader();
    const gateway = new HttpAuthGateway({
      httpClient: new HttpClient({
        baseUrl: 'http://localhost:3000/',
        getToken: () => tokenStore.getToken(),
        fetchFn,
      }),
      tokenStore,
      sessionReader,
    });

    const result = await gateway.login({ identifier: ' sebas ', password: 'secret123' });

    expect(result).toEqual({ ok: true, displayName: 'sebas' });
    expect(tokenStore.getToken()).toBe('jwt-token-123');
    expect(sessionReader.getSnapshot()).toEqual({ isAuthenticated: true, displayName: 'sebas' });
    expect(fetchFn).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ username: 'sebas', password: 'secret123' }),
      }),
    );
  });

  it('should_map_409_to_ACCOUNT_EXISTS_when_registering_duplicate_user', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest
      .fn()
      .mockResolvedValue(mockJsonResponse(409, { statusCode: 409, message: 'Username already taken' }));
    const tokenStore = new InMemoryTokenStore();
    const gateway = new HttpAuthGateway({
      httpClient: new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn }),
      tokenStore,
    });

    const result = await gateway.register({ identifier: 'sebas', password: 'secret123' });

    expect(result).toEqual({ ok: false, error: 'ACCOUNT_EXISTS' });
    expect(tokenStore.getToken()).toBeNull();
  });

  it('should_map_401_to_INVALID_CREDENTIALS_and_network_error_to_NETWORK', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(401, { statusCode: 401 }))
      .mockRejectedValueOnce(new Error('Network down'));
    const gateway = new HttpAuthGateway({
      httpClient: new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn }),
      tokenStore: new InMemoryTokenStore(),
    });

    expect(await gateway.login({ identifier: 'sebas', password: 'wrong' })).toEqual({
      ok: false,
      error: 'INVALID_CREDENTIALS',
    });
    expect(await gateway.login({ identifier: 'sebas', password: 'wrong' })).toEqual({
      ok: false,
      error: 'NETWORK',
    });
  });

  it('should_restore_session_with_bearer_token_and_clear_on_401', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(200, { id: 'u1', username: 'sebas', role: 'player' }))
      .mockResolvedValueOnce(mockJsonResponse(401, { statusCode: 401 }));
    const tokenStore = new InMemoryTokenStore();
    tokenStore.setToken('active-jwt');
    const sessionReader = new InMemoryHomeSessionReader();
    const gateway = new HttpAuthGateway({
      httpClient: new HttpClient({
        baseUrl: 'http://localhost:3000',
        getToken: () => tokenStore.getToken(),
        fetchFn,
      }),
      tokenStore,
      sessionReader,
    });

    expect(await gateway.restoreSession()).toBe(true);
    expect(sessionReader.getSnapshot()).toEqual({ isAuthenticated: true, displayName: 'sebas' });
    expect(fetchFn).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/auth/me',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer active-jwt' }),
      }),
    );

    expect(await gateway.restoreSession()).toBe(false);
    expect(tokenStore.getToken()).toBeNull();
    expect(sessionReader.getSnapshot()).toEqual({ isAuthenticated: false, displayName: null });
  });
});

describe('HttpLevelCatalogProvider', () => {
  it('should_fetch_levels_using_remoteGameId_and_map_sorted_items', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest.fn().mockResolvedValue(
      mockJsonResponse(200, {
        items: [
          { id: 'lvl-2', gameId: 'hexa-fit', order: 2 },
          { id: 'lvl-1', gameId: 'hexa-fit', order: 1 },
        ],
      }),
    );
    const provider = new HttpLevelCatalogProvider({
      httpClient: new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn }),
    });

    const result = await provider.loadLevels(SAMPLE_LEVEL_MODE);

    expect(fetchFn).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/levels?gameId=hexa-fit',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(result).toEqual({
      ok: true,
      isOffline: false,
      levels: [
        { levelNumber: 1, status: 'AVAILABLE', stars: 0, bestScore: null },
        { levelNumber: 2, status: 'LOCKED', stars: 0, bestScore: null },
      ],
    });
  });

  it('should_fall_back_to_offline_catalog_when_backend_is_unreachable', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest
      .fn()
      .mockRejectedValue(new Error('Connection refused'));
    const provider = new HttpLevelCatalogProvider({
      httpClient: new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn }),
      fallback: new DefaultLevelCatalogProvider(),
    });

    const result = await provider.loadLevels(SAMPLE_LEVEL_MODE);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.isOffline).toBe(true);
      expect(result.levels).toHaveLength(3);
    }
  });
});

describe('HttpProgressRepository', () => {
  it('should_load_and_sync_progress_using_remote_game_id_mapping', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          gameId: 'hexa-lines',
          bestScore: 720,
          levels: {},
          updatedAt: '2026-12-01T12:00:00.000Z',
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          gameId: 'hexa-lines',
          bestScore: 950,
          levels: {},
          updatedAt: '2026-12-01T12:05:00.000Z',
        }),
      );
    const repo = new HttpProgressRepository({
      httpClient: new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn }),
      remoteGameIdMap: { lines: 'hexa-lines' },
    });

    const loaded = await repo.findByVariant('lines');
    expect(loaded?.bestScore).toBe(720);
    expect(fetchFn).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/progress/hexa-lines',
      expect.objectContaining({ method: 'GET' }),
    );

    const updated = GameProgress.initial('lines').withHighScore(950);
    await repo.save(updated);
    expect(fetchFn).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/progress/hexa-lines',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ bestScore: 950, levels: {} }),
      }),
    );
  });
});
