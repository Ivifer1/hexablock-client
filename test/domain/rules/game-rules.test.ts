import { GameRulesTestAPI } from '../../support/rules/game-rules.test-api';

describe('Turn lifecycle behavior', () => {
  it('should_allow_move_when_target_is_an_empty_interior_cell', () => {
    // Given (Arrange)
    const api = GameRulesTestAPI.create()
      .givenAnArenaWithAnOccupiedCenterCell();

    // When (Act)
    api
      .whenCheckingTheMoveAtTheCenter();

    // Then (Assert)
    api
      .thenTheMoveIsLegal();
  });

  it('should_reject_moves_when_target_cell_is_occupied_or_outside_arena', () => {
    // Given (Arrange)
    const occupiedCell = GameRulesTestAPI.create()
      .givenAnArenaWithAnOccupiedCenterCell();
    const outsideCell = GameRulesTestAPI.create()
      .givenAnArenaWithAnOccupiedCenterCell();

    // When (Act)
    occupiedCell.whenCheckingTheMoveAtAnOccupiedCell();
    outsideCell.whenCheckingTheMoveOutsideTheArena();

    // Then (Assert)
    occupiedCell.thenTheMoveIsRejected();
    outsideCell.thenTheMoveIsRejected();
  });

  it('should_create_new_snapshot_without_mutating_previous_when_applying_legal_move', () => {
    // Given (Arrange)
    const api = GameRulesTestAPI.create()
      .givenAFreshPlayingArena();

    // When (Act)
    api
      .whenApplyingALegalMove();

    // Then (Assert)
    api
      .thenThePreviousSnapshotIsUnchangedAndTheMoveCreatesANewSnapshot();
  });

  it('should_reject_move_when_target_is_outside_the_arena', () => {
    // Given (Arrange)
    const api = GameRulesTestAPI.create()
      .givenAFreshPlayingArena();

    // When (Act)
    api
      .whenApplyingAnIllegalMove();

    // Then (Assert)
    api
      .thenTheIllegalMoveIsReported();
  });

  it('should_emit_a_combo_event_when_three_cells_are_occupied', () => {
    // Given (Arrange)
    const api = GameRulesTestAPI.create()
      .givenAnArenaReadyForACombo();

    // When (Act)
    api
      .whenResolvingTheTurn();

    // Then (Assert)
    api
      .thenTheComboEventIsEmittedWithoutReplacingTheSnapshot();
  });

  it('should_transition_to_won_when_the_target_score_is_reached', () => {
    // Given (Arrange)
    const api = GameRulesTestAPI.create()
      .givenATargetScoreReached();

    // When (Act)
    api
      .whenEvaluatingTheTurnStatus();

    // Then (Assert)
    api
      .thenTheGameIsWon();
  });

  it('should_transition_to_lost_when_no_valid_moves_remain', () => {
    // Given (Arrange)
    const api = GameRulesTestAPI.create()
      .givenAnArenaWithNoValidMoves();

    // When (Act)
    api
      .whenEvaluatingTheTurnStatus();

    // Then (Assert)
    api
      .thenTheGameIsLostBecauseNoMovesRemain();
  });

  it('should_remain_playing_when_moves_remain_and_the_target_is_not_reached', () => {
    // Given (Arrange)
    const api = GameRulesTestAPI.create()
      .givenATargetScoreNotYetReached();

    // When (Act)
    api
      .whenEvaluatingTheTurnStatus();

    // Then (Assert)
    api
      .thenTheGameRemainsInProgress();
  });

  it('should_award_combo_points_multiplier_and_stars_when_scoring_winning_combo', () => {
    // Given (Arrange)
    const api = GameRulesTestAPI.create()
      .givenAWinningComboTransition();

    // When (Act)
    api
      .whenScoringAWinningCombo();

    // Then (Assert)
    api
      .thenTheComboScoreAndVictoryStarsAreCalculated();
  });
});
