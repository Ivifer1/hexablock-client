import { DomainServicesTestAPI } from '../../_support/services/domain-services-test-api';

describe('Generic Domain Services (Single Public Method: execute)', () => {
  const GameStatus = DomainServicesTestAPI.statuses();

  describe('TurnExecutionService', () => {
    it('should_coordinate_rules_scoring_and_status_evaluation_in_a_single_pure_execution', () => {
      // Given (Arrange)
      const api = DomainServicesTestAPI.create();

      // When (Act)
      api.whenExecutingComboWinningTurn();

      // Then (Assert)
      expect(api.turnPointsEarned).toBe(60);
      expect(api.turnFinalScore).toBe(70);
      expect(api.turnFinalStatus).toBe(GameStatus.WON);
      expect(api.turnEventTypes).toEqual(['COMBO_TRIGGERED']);
    });
  });

  describe('PiecePlacementValidationService', () => {
    it('should_accept_footprint_when_all_hex_cells_are_inside_board_and_empty', () => {
      // Given (Arrange)
      const api = DomainServicesTestAPI.create();

      // When (Act)
      api.whenValidatingHexPlacement(
        [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
        [[-1, 0]],
      );

      // Then (Assert)
      expect(api.isPlacementValid).toBe(true);
    });

    it('should_reject_footprint_when_empty_duplicated_out_of_bounds_or_overlapping_occupied_cell', () => {
      // Given (Arrange)
      const api = DomainServicesTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenValidatingHexPlacement([]).isPlacementValid).toBe(false);
      expect(
        api.whenValidatingHexPlacement([
          [0, 0],
          [0, 0],
        ]).isPlacementValid,
      ).toBe(false);
      expect(
        api.whenValidatingHexPlacement([
          [0, 0],
          [9, 9],
        ]).isPlacementValid,
      ).toBe(false);
      expect(
        api.whenValidatingHexPlacement(
          [
            [0, 0],
            [1, 0],
          ],
          [[1, 0]],
        ).isPlacementValid,
      ).toBe(false);
    });

    it('should_validate_placements_identically_on_a_non_hexagonal_triangular_board', () => {
      // Given (Arrange)
      const api = DomainServicesTestAPI.create();

      // When (Act) & Then (Assert)
      expect(
        api.whenValidatingTrianglePlacement(
          [
            [0, 0],
            [0, 1],
            [1, 1],
          ],
          [[2, 2]],
        ).isPlacementValid,
      ).toBe(true);
      expect(
        api.whenValidatingTrianglePlacement(
          [
            [0, 0],
            [2, 2],
          ],
          [[2, 2]],
        ).isPlacementValid,
      ).toBe(false);
    });
  });
});
