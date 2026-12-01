import { LevelTestAPI } from '../../_support/level/level-test-api';

describe('Level Aggregate Root, LevelBuilder & LevelBoardInitializationService', () => {
  describe('Level Value Object Invariants (LevelId & LevelGoal)', () => {
    it('should_confirm_structural_equality_for_identical_level_ids', () => {
      // Given (Arrange)
      const api = LevelTestAPI.create();

      // When (Act)
      api.whenComparingIdenticalLevelIds('mode-puzzle', 2);

      // Then (Assert)
      expect(api.areLevelIdsEqual).toBe(true);
    });

    it('should_reject_blank_goal_type_or_non_positive_target_count', () => {
      // Given (Arrange)
      const api = LevelTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenCreatingInvalidGoal('   ', 3).errorMessage).toMatch(/must not be empty/i);
      expect(api.whenCreatingInvalidGoal('CLEAR_STACKS', 0).errorMessage).toMatch(
        /positive integer/i,
      );
      expect(api.whenCreatingInvalidGoal('CLEAR_STACKS', -2).errorMessage).toMatch(
        /positive integer/i,
      );
    });
  });

  describe('Level Aggregate Invariants & LevelBuilder', () => {
    it('should_build_hex_level_and_initialize_board_through_domain_service', () => {
      // Given (Arrange)
      const api = LevelTestAPI.create();

      // When (Act)
      api.whenBuildingHexLevelAndInitializingBoard();

      // Then (Assert)
      expect(api.levelKey).toBe('mode-puzzle#3');
      expect(api.levelPieceCount).toBe(2);
      expect(api.levelGoalCount).toBe(1);
      expect(api.hexBoardCellCount).toBe(19);
      expect(api.hexBoardOccupiedCount).toBe(2);
      expect(api.hexBoardValueAt(0, 0)).toBe(10);
      expect(api.hexBoardValueAt(1, 0)).toBe(20);
    });

    it('should_build_and_initialize_a_non_hexagonal_triangular_level_without_changes', () => {
      // Given (Arrange)
      const api = LevelTestAPI.create();

      // When (Act)
      api.whenBuildingTriangleLevelAndInitializingBoard();

      // Then (Assert)
      expect(api.triangleBoardCellCount).toBe(6);
      expect(api.triangleBoardOccupiedCount).toBe(1);
      expect(api.triangleBoardValueAt(0, 0)).toBe(99);
    });

    it('should_reject_level_without_pieces_or_goals_or_with_invalid_initial_cells', () => {
      // Given (Arrange)
      const api = LevelTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenBuildingEmptyLevelWithoutPiecesOrGoals().errorMessage).toMatch(
        /at least one piece or at least one goal/i,
      );
      expect(api.whenBuildingLevelWithOutOfBoundsInitialCell().errorMessage).toMatch(
        /outside the board shape/i,
      );
      expect(api.whenBuildingLevelWithDuplicateInitialCell().errorMessage).toMatch(
        /duplicate initial cell/i,
      );
    });
  });
});
