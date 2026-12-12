import { SessionIsolationTestAPI } from '../_support/session/session-isolation-test-api';

describe('Session progress isolation and cleanup (UC-004, UC-007, UC-008)', () => {
  it('should_clear_progress_and_match_history_when_signing_out_and_registering_a_new_account', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI()
      .givenAccountProgress('alice', 'hexa-lines', { bestScore: 1500, levels: {} })
      .givenAccountProgress('alice', 'hexa-merge', { bestScore: 2048, levels: {} })
      .givenAccountProgress('alice', 'hexa-relic', { bestScore: 800, levels: {} })
      .givenAccountProgress('alice', 'hexa-fit', {
        bestScore: null,
        levels: {
          'hexa-fit-level-01': { completed: true, stars: 3, bestScore: 500 },
          'hexa-fit-level-02': { completed: true, stars: 2, bestScore: 400 },
        },
      })
      .givenAccountProgress('alice', 'hexa-sort', {
        bestScore: null,
        levels: {
          'hexa-sort-level-01': { completed: true, stars: 0, bestScore: 300 },
        },
      });
    await api.givenLegacyUnscopedData('lines', 1500);
    await api.givenLegacyUnscopedData('fit', 500, { level: 1, stars: 3 });
    api.buildApp();

    await api.whenUserLogsIn('alice');
    await api.whenOpeningHome();
    await api.whenLoadingLevelsFor('fit');
    await api.whenStartingAllGames();
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'BEST', value: 1500 });
    expect(api.getControllerBestScores().lines).toBe(1500);

    // When (Act): Alice signs out and a brand-new account Bob registers
    await api.whenUserSignsOut();
    await api.whenUserRegisters('bob');
    await api.whenOpeningHome();
    const bobPoints = await api.whenLoadingPointsSummary();
    const bobFitLevels = await api.whenLoadingLevelsFor('fit');
    await api.whenStartingAllGames();

    // Then (Assert): Bob sees zero progress everywhere and never leaks Alice's scores to backend
    expect(api.getSessionSnapshot()).toEqual({ isAuthenticated: true, displayName: 'bob' });
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
    expect(api.getHomeModeProgress('merge')).toEqual({ kind: 'NONE' });
    expect(api.getHomeModeProgress('relic')).toEqual({ kind: 'NONE' });
    expect(api.getHomeModeProgress('fit')).toEqual({ kind: 'LEVELS', completed: 0, total: 15 });
    expect(api.getHomeModeProgress('sort')).toEqual({ kind: 'LEVELS', completed: 0, total: 10 });

    for (const entry of bobPoints) {
      expect(entry.bestScore).toBe(0);
      expect(entry.completedLevels).toBe(0);
      expect(entry.history).toEqual([]);
    }

    expect(bobFitLevels[0]).toMatchObject({ levelNumber: 1, status: 'AVAILABLE', stars: 0 });
    expect(bobFitLevels[1]).toMatchObject({ levelNumber: 2, status: 'LOCKED', stars: 0 });
    expect(api.getControllerBestScores()).toEqual({ lines: 0, merge: 0, sort: 0, relic: 0 });

    const bobSubmissions = api.getScoreSubmissions().filter((s) => s.username === 'bob');
    expect(bobSubmissions).toEqual([]);
    const bobWrites = api.getProgressWrites().filter((w) => w.username === 'bob');
    expect(bobWrites).toEqual([]);

    expect(await api.getRawStorageItem('hexablock:progress:lines')).toBeNull();
    expect(await api.getRawStorageItem('hexablock:progress:user:alice:lines')).toBeNull();
    expect(await api.getRawStorageItem('hexablock.match_history.v1')).toBeNull();
  });

  it('should_ignore_stale_persisted_guest_progress_and_isolate_new_account_when_registering', async () => {
    // Given (Arrange): Stale guest keys exist in persistent storage from an older session
    const api = new SessionIsolationTestAPI();
    await api.whenGuestRecordsLinesProgress(900);
    api.buildApp();
    await api.whenRestoringBootState();
    // Guest sessions start clean on boot and never hydrate persisted guest progress
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });

    // When (Act): Player creates a brand-new account carol
    await api.whenUserRegisters('carol');
    await api.whenOpeningHome();
    const carolPoints = await api.whenLoadingPointsSummary();

    // Then (Assert): Carol does not inherit guest progress or submit it to backend
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
    const carolLines = carolPoints.find((entry) => entry.gameId === 'lines');
    expect(carolLines?.bestScore).toBe(0);
    expect(carolLines?.history).toEqual([]);
    expect(api.getScoreSubmissions().filter((s) => s.username === 'carol')).toEqual([]);
  });

  it('should_isolate_two_accounts_and_restore_each_accounts_own_progress_when_switching_back', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI()
      .givenAccountProgress('alice', 'hexa-lines', { bestScore: 1500, levels: {} })
      .givenAccountProgress('bob', 'hexa-lines', { bestScore: 300, levels: {} })
      .buildApp();

    // When (Act): Alice signs in, then switches to Bob, then switches back to Alice
    await api.whenUserLogsIn('alice');
    await api.whenOpeningHome();
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'BEST', value: 1500 });

    await api.whenUserSignsOut();
    await api.whenUserLogsIn('bob');
    await api.whenOpeningHome();
    const bobProgressOnHome = api.getHomeModeProgress('lines');

    await api.whenUserSignsOut();
    await api.whenUserLogsIn('alice');
    await api.whenOpeningHome();
    const aliceProgressRestored = api.getHomeModeProgress('lines');

    // Then (Assert)
    expect(bobProgressOnHome).toEqual({ kind: 'BEST', value: 300 });
    expect(aliceProgressRestored).toEqual({ kind: 'BEST', value: 1500 });
  });

  it('should_discard_stale_remote_progress_fetch_when_user_signs_out_mid_request', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI()
      .givenAccountProgress('alice', 'hexa-lines', { bestScore: 9999, levels: {} })
      .buildApp();
    const slowAliceFetch = api.givenDeferredProgressFetch('alice', 'hexa-lines');

    await api.whenUserLogsIn('alice');
    // Trigger Home hydration while Alice's remote lines progress request is still in-flight
    const homePromise = api.whenOpeningHome();
    await Promise.resolve();

    // When (Act): Alice signs out and Bob signs in BEFORE Alice's slow fetch finishes
    await api.whenUserSignsOut();
    await api.whenUserRegisters('bob');
    await api.whenOpeningHome();

    // Now Alice's late HTTP response arrives
    slowAliceFetch.resolve();
    await homePromise;
    await api.flushAsync();

    // Then (Assert): Bob is completely unaffected by Alice's stale in-flight response
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
    const rawBobLines = await api.getRawStorageItem('hexablock:progress:user:bob:lines');
    expect(rawBobLines ?? '').not.toContain('9999');
  });

  it('should_skip_remote_progress_sync_when_session_is_unauthenticated_guest', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI();
    await api.whenGuestRecordsLinesProgress(450);
    api.buildApp();

    // When (Act)
    await api.whenRestoringBootState();
    await api.whenOpeningHome();

    // Then (Assert): Guest has no persisted progress and triggers no remote progress fetches
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
    expect(api.getProgressGets()).toEqual([]);
  });

  it('should_start_offline_guest_with_zero_progress_and_level_1_available_in_sort_and_fit', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI().buildOfflineApp();

    // When (Act)
    await api.whenRestoringBootState();
    await api.whenOpeningHome();
    const sortCatalog = await api.whenLoadingLevelCatalogFor('sort');
    const fitCatalog = await api.whenLoadingLevelCatalogFor('fit');

    // Then (Assert): Home progress and level selection agree (0 completed, level 1 available, 2+ locked, no offline banner)
    expect(api.getHomeModeProgress('sort')).toEqual({ kind: 'LEVELS', completed: 0, total: 10 });
    expect(api.getHomeModeProgress('fit')).toEqual({ kind: 'LEVELS', completed: 0, total: 15 });
    expect(sortCatalog.ok).toBe(true);
    expect(fitCatalog.ok).toBe(true);
    if (!sortCatalog.ok || !fitCatalog.ok) return;
    expect(sortCatalog.isOffline).toBe(false);
    expect(fitCatalog.isOffline).toBe(false);
    expect(sortCatalog.levels).toHaveLength(10);
    expect(sortCatalog.levels[0]).toMatchObject({ levelNumber: 1, status: 'AVAILABLE', stars: 0 });
    expect(sortCatalog.levels[1]).toMatchObject({ levelNumber: 2, status: 'LOCKED', stars: 0 });
    expect(sortCatalog.levels[2]).toMatchObject({ levelNumber: 3, status: 'LOCKED', stars: 0 });
    expect(fitCatalog.levels).toHaveLength(15);
    expect(fitCatalog.levels[0]).toMatchObject({ levelNumber: 1, status: 'AVAILABLE', stars: 0 });
    expect(fitCatalog.levels[1]).toMatchObject({ levelNumber: 2, status: 'LOCKED', stars: 0 });
  });

  it('should_clear_cached_progress_when_session_restore_receives_401_unauthorized', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI()
      .givenAccountProgress('alice', 'hexa-lines', { bestScore: 1200, levels: {} })
      .buildApp();
    await api.whenUserLogsIn('alice');
    await api.whenOpeningHome();
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'BEST', value: 1200 });

    // Simulate app restart where Alice's stored token is now expired (401)
    api.givenAuthMeReturns401().rebootApp();

    // When (Act)
    const restored = await api.whenRestoringSession();
    await api.whenOpeningHome();

    // Then (Assert)
    expect(restored).toBe(false);
    expect(api.getSessionSnapshot()).toEqual({ isAuthenticated: false, displayName: null });
    expect(api.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
  });
});
