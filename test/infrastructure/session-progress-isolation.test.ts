import { SessionIsolationTestAPI } from '../_support/session/session-isolation-test-api';

describe('Session progress isolation and cleanup (UC-004, UC-007, UC-008)', () => {
  it('should_start_a_new_account_without_previous_progress_when_switching_accounts', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI();
    await api.givenAliceHasPreviousProgress();
    api.buildApp();

    // When (Act)
    await api.whenPlayerSignsIn('alice');
    await api.whenOpeningHomeScreen();
    await api.whenOpeningFitLevelSelection();
    await api.whenOpeningAllGames();
    api.thenPlayerSeesLinesProgressOnHome(1500);
    api.thenPlayerSeesLinesProgressDuringGameplay(1500);
    await api.whenPlayerSignsOut();
    await api.whenNewPlayerRegisters('bob');
    await api.whenOpeningHomeScreen();
    await api.whenOpeningPointsScreen();
    await api.whenOpeningFitLevelSelection();
    await api.whenOpeningAllGames();

    // Then (Assert)
    await api.thenNewPlayerStartsWithoutPreviousProgress('bob');
  });

  it('should_keep_guest_progress_separate_when_a_new_player_registers', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI();
    await api.givenGuestHasProgress();
    api.buildApp();

    // When (Act)
    await api.whenGuestReturnsToTheApp();
    await api.whenOpeningHomeScreen();
    await api.whenNewPlayerRegisters('carol');
    await api.whenOpeningHomeScreen();
    await api.whenOpeningPointsScreen();

    // Then (Assert)
    api.thenGuestProgressIsNotSharedWith('carol');
  });

  it('should_restore_each_players_own_progress_when_switching_between_accounts', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI();
    api.givenAliceAndBobHaveDifferentProgress();
    api.buildApp();

    // When (Act)
    await api.whenPlayerSignsIn('alice');
    await api.whenOpeningHomeScreen();
    await api.whenPlayerSignsOut();
    await api.whenPlayerSignsIn('bob');
    await api.whenOpeningHomeScreen();
    await api.whenPlayerSignsOut();
    await api.whenPlayerSignsIn('alice');
    await api.whenOpeningHomeScreen();

    // Then (Assert)
    api.thenEachPlayerSeesTheirOwnProgress();
  });

  it('should_discard_a_previous_players_late_progress_when_another_player_signs_in', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI();
    api.givenAliceHasSlowProgressLoading();
    api.buildApp();

    // When (Act)
    await api.whenPlayerSignsIn('alice');
    await api.whenHomeLoadingBegins();
    await api.whenPlayerSignsOut();
    await api.whenNewPlayerRegisters('bob');
    await api.whenOpeningHomeScreen();
    await api.whenDelayedProgressArrives();

    // Then (Assert)
    await api.thenLateProgressDoesNotReachTheNewPlayer();
  });

  it('should_restore_persisted_guest_progress_under_guest_scope_without_remote_writes_when_reopening', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI();
    await api.givenGuestHasProgress();
    api.buildApp();

    // When (Act)
    await api.whenGuestReturnsToTheApp();
    await api.whenOpeningHomeScreen();

    // Then (Assert)
    api.thenGuestRestoresLocalProgressWithoutRemoteWrites(900);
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

  it('should_start_as_a_guest_when_the_saved_session_has_expired', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI();
    api.givenAccountProgress('alice', 'hexa-lines', { bestScore: 1200, levels: {} });
    api.buildApp();
    await api.whenPlayerSignsIn('alice');
    await api.whenOpeningHomeScreen();
    api.thenPlayerSeesLinesProgressOnHome(1200);
    api.givenAliceReturnsWithAnExpiredSession();

    // When (Act)
    await api.whenRestoringTheSession();
    await api.whenOpeningHomeScreen();

    // Then (Assert)
    api.thenExpiredSessionStartsAsGuest();
  });
});
