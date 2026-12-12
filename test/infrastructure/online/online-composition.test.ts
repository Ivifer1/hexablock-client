import { CompositionRoot } from '../../../src/infrastructure/CompositionRoot';
import { MatchMother } from '../../support/online/MatchMother';

describe('Online match isolation at the composition root', () => {
  it('should_leave_solo_records_unchanged_when_a_match_ends', async () => {
    // Given
    const match = MatchMother.live();
    const writes: string[] = [];
    const store = new Map<string, string>();
    const posts: string[] = [];
    const root = new CompositionRoot([], undefined, undefined, {
      apiBaseUrl: 'https://example.invalid',
      keyValueStorage: {
        getItem: async key => store.get(key) ?? null,
        setItem: async (key, value) => { store.set(key, value); writes.push(key); },
        removeItem: async key => { store.delete(key); writes.push(key); },
      },
      fetchFn: async (url, init) => {
        const path = url.replace('https://example.invalid/api/v1', '');
        if (init?.method !== 'GET') posts.push(path);
        const responses: Record<string, unknown> = {
          '/auth/login': { user: { id: 'ana', username: 'Ana' }, accessToken: 'session' },
          '/auth/me': { id: 'ana' },
          '/matches': { matches: [match] },
          '/levels?gameId=hexa-sort': { items: [match.level] },
        };
        if (path.endsWith('/score')) {
          Object.assign(match.players[0], JSON.parse(String(init?.body)));
          match.revision++;
        }
        if (path.endsWith('/abandon')) {
          match.status = 'finished';
          match.winnerId = 'luis';
          match.revision++;
        }
        return { ok: true, status: 200, json: async () => responses[path] ?? match } as Response;
      },
    });
    await root.authGateway.login({ identifier: 'Ana', password: 'test' });
    const online = root.createOnlineSort!();

    // When
    await online.refresh();
    await online.open(match.id);
    await online.play({ q: 0, r: 0 });
    await online.play({ q: 1, r: 0 });
    await online.abandon();

    // Then
    expect(online.view()).toMatchObject({ score: 150, result: 'loss', canPlay: false });
    expect(root.sortPlayOutput.current).toBeUndefined();
    expect(writes.length).toBeGreaterThan(0);
    expect(writes.every(key => key.startsWith('online.sort.'))).toBe(true);
    expect(posts).toEqual(['/auth/login', '/matches/' + match.id + '/score',
      '/matches/' + match.id + '/score', '/matches/' + match.id + '/abandon']);
    root.sessionActions.signOut();
    expect(online.view()).toMatchObject({ problem: 'session', canPlay: false });
    expect(online.view().matchId).toBeUndefined();
  });
});
