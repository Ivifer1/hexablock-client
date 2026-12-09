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
});
