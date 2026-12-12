import { OnlineResultTestAPI } from '../../support/online/OnlineResultTestAPI';

describe('UC-009 — Online Sort results', () => {
  it('should_rank_the_retained_score_without_campaign_progress_when_a_player_abandons', async () => {
    // Given (Arrange)
    const api = new OnlineResultTestAPI();
    await api.givenAClearedStack();

    // When (Act)
    await api.whenThePlayerAbandons();

    // Then (Assert)
    api
      .thenThePlayerLosesWith(150)
      .thenTheSortLeaderboardReceivesOnly(150)
      .thenTheCampaignIsUnchanged();
  });

  it('should_rank_the_retained_score_once_when_a_player_reopens_a_loss_by_board_exhaustion', async () => {
    // Given (Arrange)
    const api = new OnlineResultTestAPI();
    await api.givenNoMovesLeftWithScore(240);

    // When (Act)
    await api.whenThePlayerReopensTheResult();

    // Then (Assert)
    api
      .thenTheExhaustedPlayerLosesWith(240)
      .thenTheSortLeaderboardReceivesOnly(240)
      .thenTheCampaignIsUnchanged();
  });

  it('should_rank_the_winner_once_when_time_runs_out', async () => {
    // Given (Arrange)
    const api = new OnlineResultTestAPI();
    await api.givenLuisLeadsAna({ luis: 221, ana: 77 });

    // When (Act)
    await api.whenTimeRunsOutAndThePlayerReopensTheResult();

    // Then (Assert)
    api
      .thenTheFinalResultIs('win', 221)
      .thenTheSortLeaderboardReceivesOnly(221)
      .thenTheCampaignIsUnchanged();
  });

  it('should_rank_the_tied_score_once_when_time_runs_out', async () => {
    // Given (Arrange)
    const api = new OnlineResultTestAPI();
    await api.givenBothPlayersAreTiedAt(120);

    // When (Act)
    await api.whenTimeRunsOutAndThePlayerReopensTheResult();

    // Then (Assert)
    api
      .thenTheFinalResultIs('draw', 120)
      .thenTheSortLeaderboardReceivesOnly(120)
      .thenTheCampaignIsUnchanged();
  });

  it('should_hide_the_match_when_the_player_signs_out', async () => {
    // Given (Arrange)
    const api = new OnlineResultTestAPI();
    await api.givenAClearedStack();

    // When (Act)
    api.whenThePlayerSignsOut();

    // Then (Assert)
    api.thenTheMatchIsHidden();
  });
});
