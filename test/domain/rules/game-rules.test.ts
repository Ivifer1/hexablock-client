import { RulesLifecycleTestAPI } from '../../_support/rules/rules-lifecycle-test-api';

describe('UC-002 Turn Lifecycle Contracts (IGameRules & IScoringPolicy)', () => {
  const GameStatus = RulesLifecycleTestAPI.statuses();

  describe('Phase 1: Move Validation (BR-002-1)', () => {
    it('should_accept_move_on_empty_interior_cell_and_reject_occupied_or_outside_cells', () => {
      // Given (Arrange)
      const api = RulesLifecycleTestAPI.create().givenArenaWithCenterCellOccupied('occupied', 5);

      // When (Act) & Then (Assert)
      expect(api.whenCheckingMoveLegalityAt(1, 0).isMoveLegal).toBe(true);
      expect(api.whenCheckingMoveLegalityAt(0, 0).isMoveLegal).toBe(false);
      expect(api.whenCheckingMoveLegalityAt(99, 99).isMoveLegal).toBe(false);
    });
  });

  describe('Phase 2: Move Application (BR-002-2, Immutable Snapshots)', () => {
    it('should_produce_new_game_state_snapshot_without_mutating_previous_state', () => {
      // Given (Arrange)
      const api = RulesLifecycleTestAPI.create().givenFreshPlayingArena();

      // When (Act)
      api.whenApplyingMoveAt(1, -1, 'c1', 15);

      // Then (Assert)
      expect(api.isNewStateInstance).toBe(true);
      expect(api.initialSnapshotSummary).toEqual({ moveCount: 0, score: 0, occupiedCount: 0 });
      expect(api.currentSnapshotSummary).toEqual({ moveCount: 1, score: 15, occupiedCount: 1 });
      expect(api.cellValueAt(1, -1)).toBe(15);
    });

    it('should_throw_domain_error_when_applying_illegal_move_outside_arena', () => {
      // Given (Arrange)
      const api = RulesLifecycleTestAPI.create().givenFreshPlayingArena();

      // When (Act)
      api.whenApplyingMoveAt(99, 99, 'invalid', 5);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/illegal/i);
    });
  });

  describe('Phase 3: Turn Resolution & Domain Events', () => {
    it('should_emit_combo_domain_event_when_three_or_more_cells_are_occupied', () => {
      // Given (Arrange)
      const api = RulesLifecycleTestAPI.create().givenArenaWithThreeCellsPlacedForCombo();

      // When (Act)
      api.whenResolvingTurnEffects();

      // Then (Assert)
      expect(api.isResolutionNextStateSameSnapshot).toBe(true);
      expect(api.resolvedEvents).toHaveLength(1);
      expect(api.resolvedEvents[0].type).toBe('COMBO_TRIGGERED');
      expect(api.resolvedEvents[0].payload).toEqual({ count: 3 });
    });
  });

  describe('Phase 4: Terminal Status Evaluation (A2 Victory, A3 Defeat)', () => {
    it('should_transition_status_to_won_when_target_score_is_reached', () => {
      // Given (Arrange)
      const api = RulesLifecycleTestAPI.create().givenTargetScoreReached(50, 50);

      // When (Act)
      api.whenEvaluatingEndOfTurnStatus();

      // Then (Assert)
      expect(api.status).toBe(GameStatus.WON);
    });

    it('should_transition_status_to_lost_when_arena_has_no_remaining_valid_moves', () => {
      // Given (Arrange)
      const api = RulesLifecycleTestAPI.create().givenFullyBlockedArena();

      // When (Act)
      api.whenEvaluatingEndOfTurnStatus();

      // Then (Assert)
      expect(api.hasValidMoves).toBe(false);
      expect(api.status).toBe(GameStatus.LOST);
    });

    it('should_keep_status_playing_when_valid_moves_exist_and_goal_not_yet_met', () => {
      // Given (Arrange)
      const api = RulesLifecycleTestAPI.create().givenTargetScoreReached(10, 100);

      // When (Act)
      api.whenEvaluatingEndOfTurnStatus();

      // Then (Assert)
      expect(api.hasValidMoves).toBe(true);
      expect(api.status).toBe(GameStatus.PLAYING);
    });
  });

  describe('IScoringPolicy Strategy Contract', () => {
    it('should_award_points_combo_multiplier_and_victory_stars_from_turn_events', () => {
      // Given (Arrange)
      const api = RulesLifecycleTestAPI.create();

      // When (Act)
      api.whenScoringWinningComboTransition();

      // Then (Assert)
      expect(api.scoreResult?.pointsEarned).toBe(60);
      expect(api.scoreResult?.newTotalScore).toBe(70);
      expect(api.scoreResult?.multiplier).toBe(2);
      expect(api.scoreResult?.starsEarned).toBe(3);
      expect(api.scoreResult?.breakdown).toEqual({
        basePoints: 10,
        bonus: 20,
        multiplier: 2,
      });
    });
  });
});
