import {
  InMemoryKeyValueStorage,
  PersistentMatchHistoryStore,
  type MatchHistoryEntry,
} from '../../src/adapters/persistence';

function makeEntry(overrides: Partial<MatchHistoryEntry> = {}): MatchHistoryEntry {
  return {
    gameId: 'lines',
    score: 100,
    moves: 10,
    linesCleared: 2,
    maxStreak: 1,
    finishedAtIso: '2026-12-09T12:00:00.000Z',
    ...overrides,
  };
}

describe('PersistentMatchHistoryStore', () => {
  it('should_accumulate_matches_newest_first_without_overwriting_previous_entries', () => {
    const storage = new InMemoryKeyValueStorage();
    const store = new PersistentMatchHistoryStore(storage);

    store.record(makeEntry({ score: 150, finishedAtIso: '2026-12-09T12:00:00.000Z' }));
    store.record(makeEntry({ score: 320, finishedAtIso: '2026-12-09T12:05:00.000Z' }));
    store.record(makeEntry({ score: 90, finishedAtIso: '2026-12-09T12:10:00.000Z' }));

    expect(store.getByGame('lines').map((e) => e.score)).toEqual([90, 320, 150]);
  });

  it('should_persist_and_restore_match_history_across_restarts', async () => {
    const storage = new InMemoryKeyValueStorage();
    const firstSession = new PersistentMatchHistoryStore(storage);
    firstSession.record(makeEntry({ gameId: 'lines', score: 200, finishedAtIso: '2026-12-09T12:00:00.000Z' }));
    firstSession.record(makeEntry({ gameId: 'lines', score: 450, finishedAtIso: '2026-12-09T12:05:00.000Z' }));
    firstSession.record(makeEntry({ gameId: 'merge', score: 1024, finishedAtIso: '2026-12-09T12:06:00.000Z' }));
    await firstSession.hydrate();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const restartedSession = new PersistentMatchHistoryStore(storage);
    await restartedSession.hydrate();

    expect(restartedSession.getByGame('lines').map((e) => e.score)).toEqual([450, 200]);
    expect(restartedSession.getByGame('merge').map((e) => e.score)).toEqual([1024]);
  });

  it('should_preserve_matches_recorded_before_hydration_completes', async () => {
    const storage = new InMemoryKeyValueStorage();
    const initial = new PersistentMatchHistoryStore(storage);
    initial.record(makeEntry({ score: 111, finishedAtIso: '2026-12-09T11:00:00.000Z' }));
    await initial.hydrate();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const nextSession = new PersistentMatchHistoryStore(storage);
    nextSession.record(makeEntry({ score: 222, finishedAtIso: '2026-12-09T12:00:00.000Z' }));
    await nextSession.hydrate();

    expect(nextSession.getByGame('lines').map((e) => e.score)).toEqual([222, 111]);
  });

  it('should_isolate_match_history_by_session_scope_and_clear_signed_out_scope', async () => {
    // Given (Arrange)
    const storage = new InMemoryKeyValueStorage();
    let currentScope = 'user:alice';
    await storage.setItem(
      'hexablock.match_history.v1',
      JSON.stringify({ lines: [makeEntry({ score: 999 })] }),
    );
    const store = new PersistentMatchHistoryStore(storage, 20, () => currentScope);
    await store.hydrate();
    store.record(makeEntry({ score: 500, finishedAtIso: '2026-12-10T10:00:00.000Z' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(store.getByGame('lines').map((e) => e.score)).toEqual([500]);

    // When (Act): Sign out Alice, clear her scope and legacy key, then sign in Bob
    currentScope = 'user:bob';
    store.resetForActiveScope();
    await store.clearScope('user:alice');
    await store.clearLegacyUnscoped();
    await store.hydrate();

    // Then (Assert): Bob sees empty history and Alice's/legacy storage keys are removed
    expect(store.getByGame('lines')).toEqual([]);
    expect(await storage.getItem('hexablock.match_history.v1')).toBeNull();
    expect(await storage.getItem('hexablock.match_history.v1:user:alice')).toBeNull();
  });

  it('should_discard_previous_account_history_when_hydration_finishes_after_a_switch', async () => {
    let scope = 'user:alice';
    let release: (raw: string) => void = () => undefined;
    const delayedHistory = new Promise<string>((resolve) => {
      release = resolve;
    });
    const writes: Record<string, string> = {};
    const store = new PersistentMatchHistoryStore({
      getItem: async (key) => key.endsWith(':alice') ? delayedHistory : null,
      setItem: async (key, value) => {
        writes[key] = value;
      },
      removeItem: async () => undefined,
    }, 20, () => scope);

    const aliceHydration = store.hydrate();
    scope = 'user:bob';
    store.resetForActiveScope();
    await store.hydrate();
    release(JSON.stringify({
      lines: [makeEntry({ score: 777, finishedAtIso: '2026-12-11T10:00:00.000Z' })],
    }));
    await aliceHydration;

    expect(store.getByGame('lines')).toEqual([]);
    expect(writes['hexablock.match_history.v1:user:bob']).toBeUndefined();
  });
});
