import { HexCoordTestAPI } from '../../_support/topology/hex-coord-test-api';

describe('HexCoord Value Object (Cubic & Axial Geometry)', () => {
  describe('coordinate creation and cubic balance invariant', () => {
    it('should_store_axial_coordinates_and_enforce_cubic_zero_sum_when_created', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create().givenCoordinate(2, -3);

      // When (Act)
      api.whenInspectingPrimary();

      // Then (Assert)
      expect(api.outcome.q).toBe(2);
      expect(api.outcome.r).toBe(-3);
      expect(api.outcome.s).toBe(1);
      expect(api.outcome.cubicSum).toBe(0);
    });

    it('should_provide_origin_coordinate_with_normalized_zero_key', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create().givenOrigin();

      // When (Act)
      api.whenInspectingPrimary();

      // Then (Assert)
      expect(api.outcome.q).toBe(0);
      expect(api.outcome.r).toBe(0);
      expect(api.outcome.s).toBe(0);
      expect(api.outcome.key).toBe('0,0');
    });

    it('should_produce_distinct_serialization_keys_when_mirrored_coordinates_are_compared', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create().givenMirroredPair();

      // When (Act)
      api.whenInspectingPrimary();

      // Then (Assert)
      expect(api.primaryKey).toBe('1,-2');
      expect(api.secondaryKey).toBe('-1,2');
      expect(api.primaryKey).not.toBe(api.secondaryKey);
    });
  });

  describe('value equality invariant', () => {
    it('should_satisfy_symmetric_value_equality_for_matching_axial_coordinates', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create().givenTwoEqualAndOneDistinctCoordinate();

      // When (Act)
      api.whenComparingEquality();

      // Then (Assert)
      expect(api.arePrimaryAndSecondaryEqual).toBe(true);
      expect(api.isEqualitySymmetric).toBe(true);
      expect(api.isPrimaryDifferentFromTertiary).toBe(true);
    });
  });

  describe('hexagonal vector arithmetic', () => {
    it('should_sum_axial_vectors_and_preserve_cubic_zero_balance_when_adding_offset', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create().givenArithmeticOperands(2, -1, -1, 3);

      // When (Act)
      api.whenAddingOffset();

      // Then (Assert)
      expect(api.outcome.q).toBe(1);
      expect(api.outcome.r).toBe(2);
      expect(api.outcome.s).toBe(-3);
    });

    it('should_compute_axial_difference_when_subtracting_offset', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create().givenArithmeticOperands(4, -2, 1, 1);

      // When (Act)
      api.whenSubtractingOffset();

      // Then (Assert)
      expect(api.outcome.q).toBe(3);
      expect(api.outcome.r).toBe(-3);
      expect(api.outcome.s).toBe(0);
    });

    it('should_multiply_all_three_cubic_axes_when_scaled_by_factor', () => {
      // Given (Arrange)
      const api = HexCoordTestAPI.create().givenCoordinate(1, -2);

      // When (Act)
      api.whenScalingByFactor(3);

      // Then (Assert)
      expect(api.outcome.q).toBe(3);
      expect(api.outcome.r).toBe(-6);
      expect(api.outcome.s).toBe(3);
    });
  });
});
