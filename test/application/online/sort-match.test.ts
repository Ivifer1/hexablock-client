import { MatchTestAPI } from '../../support/online/MatchTestAPI';

describe('Online Sort match', () => {
  it('should_invite_an_accepted_friend', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenInvited();

    // Then (Assert)
    api.thenInvitationSent();
  });

  it('should_ignore_moves_when_counting_down', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI()
      .givenCountdown();

    // When (Act)
    await api.whenJoined();
    await api.whenFirstMove();

    // Then (Assert)
    api.thenLocked(3);
  });

  it('should_ignore_moves_when_at_the_deadline', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenExpired();

    // Then (Assert)
    api.thenLocked(0);
  });

  it('should_offer_identical_stacks_when_players_use_the_same_snapshot', async () => {
    // Given (Arrange)
    const ana = new MatchTestAPI();
    const luis = new MatchTestAPI()
      .givenOpponent();

    // When (Act)
    await ana.whenJoined();
    await luis.whenJoined();

    // Then (Assert)
    ana.thenSharedChallenge(luis);
    luis.thenScores();
  });

  it('should_continue_when_the_solo_goal_is_reached', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenCleared();

    // Then (Assert)
    api.thenCanContinue();
    api.thenScores(0, 150);
  });

  it('should_send_the_lower_total_when_the_last_move_is_undone', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenCleared();
    await api.whenUndoneTwice();

    // Then (Assert)
    api.thenScores(0, 150, 0);
  });

  it('should_end_the_match_in_a_loss_when_a_player_runs_out_of_moves', async () => {
    // Given (Arrange)
    const ana = new MatchTestAPI()
      .givenOneCell();
    const luis = ana.givenOpponentInTheSameMatch();

    // When (Act)
    await ana.whenJoined();
    await luis.whenJoined();
    await ana.whenFirstMove();
    await ana.whenUndoneTwice();
    await luis.whenResultArrives();
    await luis.whenFirstMove();

    // Then (Assert)
    ana.thenLosesWithoutMoves();
    luis.thenWinsWithoutAnotherMove();
  });

  it('should_restore_the_board_and_original_deadline_when_rejoining', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenReconnected();

    // Then (Assert)
    api.thenResumed();
  });

  it('should_not_restart_when_a_checkpoint_is_missing', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI()
      .givenMissingReplay();

    // When (Act)
    await api.whenJoined();
    await api.whenFirstMove();

    // Then (Assert)
    api.thenNoBoard('restore');
  });

  it('should_discard_pending_commands_when_the_session_changes', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenIdentityChangesDuringPersistence();

    // Then (Assert)
    api.thenNoBoard('session');
  });

  it('should_show_a_loss_when_the_leading_player_forfeits', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenCleared();
    await api.whenAbandoned();

    // Then (Assert)
    api.thenResult('loss');
  });

  it('should_show_a_draw_when_the_server_confirms_equal_totals', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI()
      .givenDraw();

    // When (Act)
    await api.whenJoined();

    // Then (Assert)
    api.thenResult('draw');
  });

  it('should_wait_for_both_players_when_only_one_is_ready', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI()
      .givenWaiting();

    // When (Act)
    await api.whenJoined();
    await api.whenReady();
    await api.whenFirstMove();

    // Then (Assert)
    api.thenReadyOnly();
  });

  it('should_keep_the_newer_score_when_an_older_poll_finishes_last', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenPollArrivesAfterMove();

    // Then (Assert)
    api.thenCanContinue();
    api.thenScores(0, 150);
  });

  it('should_not_restart_the_clock_when_a_delayed_response_arrives', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenFirstMove();
    await api.whenOldClockReturned();

    // Then (Assert)
    api.thenExpiredWithFirstMove();
  });

  it('should_not_submit_unrecoverable_moves_when_storage_discards_a_write', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI()
      .givenUnavailableStorage();

    // When (Act)
    await api.whenJoined();
    await api.whenFirstMove();

    // Then (Assert)
    api.thenNoBoard('restore');
  });

  it('should_include_board_snapshot_when_submitting_a_move', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenFirstMove();

    // Then (Assert)
    api.thenLastScoreIncludedBoardSnapshot();
  });

  it('should_expose_opponent_board_cells_when_server_returns_opponent_snapshot', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI().givenOpponentBoard([
      { key: '0,0', tokens: ['rose', 'rose'] },
    ]);

    // When (Act)
    await api.whenJoined();

    // Then (Assert)
    api.thenOpponentBoardHasCell('0,0', ['rose', 'rose']);
  });

  it('should_play_audio_cues_when_moving_and_when_match_finishes', async () => {
    // Given (Arrange)
    const api = new MatchTestAPI();

    // When (Act)
    await api.whenJoined();
    await api.whenFirstMove();

    // Then (Assert)
    api.thenPlayedSfx('game.piece.place');

    // Given (Victory)
    const victoryApi = new MatchTestAPI().givenWin();
    await victoryApi.whenJoined();
    victoryApi.thenPlayedSfx('game.victory');
  });
});
