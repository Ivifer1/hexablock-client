import {
  HttpClient,
  HttpLeaderboardGateway,
  InMemoryLevelIdRegistry,
  type HttpFetch,
} from '../../../src/adapters/http';

function createMockResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

describe('HttpLeaderboardGateway', () => {
  it('should_fetch_game_ranking_when_variant_is_score_based', async () => {
    const fetchMock = jest.fn<ReturnType<HttpFetch>, Parameters<HttpFetch>>(async () =>
      createMockResponse(200, {
        gameId: 'hexa-lines',
        entries: [
          {
            rank: 1,
            username: 'alice',
            score: 4200,
            achievedAt: '2026-12-01T12:00:00.000Z',
          },
        ],
      }),
    );
    const httpClient = new HttpClient({
      baseUrl: 'https://api.example.com',
      getToken: () => 'jwt-token',
      fetchFn: fetchMock,
    });
    const gateway = new HttpLeaderboardGateway({
      httpClient,
      remoteGameIdMap: { lines: 'hexa-lines' },
    });

    const result = await gateway.fetchTop({ gameId: 'lines', limit: 15 });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/v1/leaderboard/hexa-lines?limit=15',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer jwt-token' }),
      }),
    );
    expect(result).toEqual({
      status: 'OK',
      entries: [
        {
          rank: 1,
          username: 'alice',
          score: 4200,
          achievedAtIso: '2026-12-01T12:00:00.000Z',
        },
      ],
    });
  });

  it('should_include_remote_level_id_when_variant_is_level_based', async () => {
    const fetchMock = jest.fn<ReturnType<HttpFetch>, Parameters<HttpFetch>>(async () =>
      createMockResponse(200, {
        gameId: 'hexa-sort',
        levelId: 'lvl-sort-02',
        entries: [],
      }),
    );
    const registry = new InMemoryLevelIdRegistry();
    registry.register('sort', 2, 'lvl-sort-02');
    const httpClient = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchFn: fetchMock,
    });
    const gateway = new HttpLeaderboardGateway({
      httpClient,
      remoteGameIdMap: { sort: 'hexa-sort' },
      levelBasedVariants: new Set(['sort']),
      levelIdRegistry: registry,
    });

    const result = await gateway.fetchTop({ gameId: 'sort', levelNumber: 2, limit: 10 });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/v1/leaderboard/hexa-sort?limit=10&levelId=lvl-sort-02',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(result).toEqual({ status: 'OK', entries: [] });
  });

  it('should_return_unavailable_when_level_based_variant_has_no_remote_level_id', async () => {
    const fetchMock = jest.fn<ReturnType<HttpFetch>, Parameters<HttpFetch>>();
    const httpClient = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchFn: fetchMock,
    });
    const gateway = new HttpLeaderboardGateway({
      httpClient,
      remoteGameIdMap: { fit: 'hexa-fit' },
      levelBasedVariants: new Set(['fit']),
      levelIdRegistry: new InMemoryLevelIdRegistry(),
    });

    const result = await gateway.fetchTop({ gameId: 'fit', levelNumber: 1 });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result).toEqual({ status: 'UNAVAILABLE', entries: [] });
  });

  it.each([
    [401, 'UNAUTHENTICATED'],
    [404, 'UNAVAILABLE'],
    [500, 'ERROR'],
  ] as const)('should_map_http_%s_to_%s', async (httpStatus, expectedStatus) => {
    const fetchMock = jest.fn<ReturnType<HttpFetch>, Parameters<HttpFetch>>(async () =>
      createMockResponse(httpStatus, null),
    );
    const httpClient = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchFn: fetchMock,
    });
    const gateway = new HttpLeaderboardGateway({ httpClient });

    const result = await gateway.fetchTop({ gameId: 'lines' });

    expect(result).toEqual({ status: expectedStatus, entries: [] });
  });

  it('should_submit_score_for_game_and_level_variants', async () => {
    const fetchMock = jest.fn<ReturnType<HttpFetch>, Parameters<HttpFetch>>(async () =>
      createMockResponse(201, {
        gameId: 'hexa-lines',
        score: 1500,
        personalBest: true,
      }),
    );
    const registry = new InMemoryLevelIdRegistry();
    registry.register('sort', 1, 'lvl-sort-01');
    const httpClient = new HttpClient({
      baseUrl: 'https://api.example.com',
      fetchFn: fetchMock,
    });
    const gateway = new HttpLeaderboardGateway({
      httpClient,
      remoteGameIdMap: { lines: 'hexa-lines', sort: 'hexa-sort' },
      levelBasedVariants: new Set(['sort']),
      levelIdRegistry: registry,
    });

    const gameRes = await gateway.submitScore({ gameId: 'lines', score: 1500 });
    await gateway.submitScore({ gameId: 'sort', score: 800, levelNumber: 1 });

    expect(gameRes).toEqual({ gameId: 'lines', score: 1500, personalBest: true });
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.example.com/api/v1/scores',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ gameId: 'hexa-lines', score: 1500 }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.example.com/api/v1/scores',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ gameId: 'hexa-sort', score: 800, levelId: 'lvl-sort-01' }),
      }),
    );
  });
});
