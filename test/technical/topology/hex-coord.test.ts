import { HexCoordTestAPI } from '../../_support/topology/hex-coord-test-api';

describe('HexCoord implementation contracts', () => {
  describe('coordinate creation and cubic balance', () => {
    it('should_store_axial_coordinates_and_derive_the_balancing_axis', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create();
      api.givenCoordinate(2, -3);

      // When (Act)
      api.whenInspectingPrimary();

      // Then (Assert)
      expect(api.outcome.q).toBe(2);
      expect(api.outcome.r).toBe(-3);
      expect(api.outcome.s).toBe(1);
      expect(api.outcome.cubicSum).toBe(0);
    });

    it('should_use_a_normalized_zero_key_for_the_origin', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create();
      api.givenOrigin();

      // When (Act)
      api.whenInspectingPrimary();

      // Then (Assert)
      expect(api.outcome.q).toBe(0);
      expect(api.outcome.r).toBe(0);
      expect(api.outcome.s).toBe(0);
      expect(api.outcome.key).toBe('0,0');
    });

    it('should_keep_mirrored_positions_distinct_in_serialization', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create();
      api.givenMirroredPair();

      // When (Act)
      api.whenInspectingPrimary();

      // Then (Assert)
      expect(api.primaryKey).toBe('1,-2');
      expect(api.secondaryKey).toBe('-1,2');
      expect(api.primaryKey).not.toBe(api.secondaryKey);
    });
  });

  describe('value equality', () => {
    it('should_compare_matching_coordinates_symmetrically', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create();
      api.givenTwoEqualAndOneDistinctCoordinate();

      // When (Act)
      api.whenComparingEquality();

      // Then (Assert)
      expect(api.arePrimaryAndSecondaryEqual).toBe(true);
      expect(api.isEqualitySymmetric).toBe(true);
      expect(api.isPrimaryDifferentFromTertiary).toBe(true);
    });
  });

  describe('axial vector arithmetic', () => {
    it('should_add_an_offset_and_keep_the_derived_axis_balanced', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create();
      api.givenArithmeticOperands(2, -1, -1, 3);

      // When (Act)
      api.whenAddingOffset();

      // Then (Assert)
      expect(api.outcome.q).toBe(1);
      expect(api.outcome.r).toBe(2);
      expect(api.outcome.s).toBe(-3);
    });

    it('should_subtract_an_offset_and_keep_the_derived_axis_balanced', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create();
      api.givenArithmeticOperands(4, -2, 1, 1);

      // When (Act)
      api.whenSubtractingOffset();

      // Then (Assert)
      expect(api.outcome.q).toBe(3);
      expect(api.outcome.r).toBe(-3);
      expect(api.outcome.s).toBe(0);
    });

    it('should_scale_all_three_coordinate_axes_by_the_same_factor', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create();
      api.givenCoordinate(1, -2);

      // When (Act)
      api.whenScalingByFactor(3);

      // Then (Assert)
      expect(api.outcome.q).toBe(3);
      expect(api.outcome.r).toBe(-6);
      expect(api.outcome.s).toBe(3);
    });
  });
});
