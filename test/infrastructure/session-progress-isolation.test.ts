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

  it('should_keep_guest_progress_local_when_playing_without_an_account', async () => {
    // Given (Arrange)
    const api = new SessionIsolationTestAPI();
    await api.givenGuestHasProgress();
    api.buildApp();

    // When (Act)
    await api.whenGuestReturnsToTheApp();
    await api.whenOpeningHomeScreen();

    // Then (Assert)
    api.thenGuestProgressRemainsLocal();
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
