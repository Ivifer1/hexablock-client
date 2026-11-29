import { RandomMother } from '../../_support/random/random-mother';
import { SeededRandomTestAPI } from '../../_support/random/seeded-random-test-api';

describe('NFR-001 & UC-003 SeededRandom Domain Service (Deterministic PRNG)', () => {
  describe('seed determinism (NFR-001)', () => {
    it('should_generate_identical_sequence_given_the_same_seed', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create().givenTwoGeneratorsWithIdenticalSeed();

      // When (Act)
      api.whenDrawingFloatSequence(10);

      // Then (Assert)
      expect(api.drawnSequence).toEqual(api.siblingSequence);
    });

    it('should_generate_different_sequences_for_different_seeds', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create().givenTwoGeneratorsWithDistinctSeeds();

      // When (Act)
      api.whenDrawingFloatSequence(10);

      // Then (Assert)
      expect(api.drawnSequence).not.toEqual(api.siblingSequence);
    });
  });

  describe('normalized float distribution (nextDouble)', () => {
    it('should_generate_floats_strictly_within_zero_inclusive_to_one_exclusive', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create().givenGeneratorWithSeed(
        RandomMother.DISTRIBUTION_SEED,
      );

      // When (Act)
      api.whenDrawingFloatSequence(100);

      // Then (Assert)
      for (const value of api.drawnSequence) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
      }
    });
  });

  describe('bounded candidate indexing (nextIndex)', () => {
    it('should_generate_integers_covering_valid_range_zero_to_bound_minus_one', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create().givenGeneratorWithSeed(
        RandomMother.BOUNDED_INDEX_SEED,
      );
      const bound = 6;

      // When (Act)
      api.whenDrawingBoundedIndices(bound, 200);

      // Then (Assert)
      expect(api.uniqueDrawnIndexCount).toBe(bound);
      for (const idx of api.drawnIndices) {
        expect(Number.isInteger(idx)).toBe(true);
        expect(idx).toBeGreaterThanOrEqual(0);
        expect(idx).toBeLessThan(bound);
      }
    });

    it('should_reject_zero_negative_or_fractional_bounds', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create().givenGeneratorWithSeed(1);

      // When (Act) & Then (Assert)
      expect(api.whenDrawingBoundedIndices(0, 1).errorMessage).toContain('positive integer (> 0)');
      expect(api.whenDrawingBoundedIndices(-5, 1).errorMessage).toContain('positive integer (> 0)');
      expect(api.whenDrawingBoundedIndices(3.14, 1).errorMessage).toContain('positive integer (> 0)');
    });
  });

  describe('inclusive integer ranges (nextInt)', () => {
    it('should_generate_integers_within_inclusive_min_to_max_bounds', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create().givenGeneratorWithSeed(RandomMother.RANGE_SEED);
      const min = -3;
      const max = 3;

      // When (Act)
      api.whenDrawingIntegersInRange(min, max, 100);

      // Then (Assert)
      for (const val of api.drawnIntegers) {
        expect(Number.isInteger(val)).toBe(true);
        expect(val).toBeGreaterThanOrEqual(min);
        expect(val).toBeLessThanOrEqual(max);
      }
    });

    it('should_reject_inverted_bounds_or_fractional_range_parameters', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create().givenGeneratorWithSeed(1);

      // When (Act) & Then (Assert)
      expect(api.whenDrawingIntegersInRange(10, 5, 1).errorMessage).toContain(
        'cannot be greater than max',
      );
      expect(api.whenDrawingIntegersInRange(1.5, 5, 1).errorMessage).toContain('must be integers');
      expect(api.whenDrawingIntegersInRange(1, 5.5, 1).errorMessage).toContain('must be integers');
    });
  });

  describe('UC-003 Anti-Cheat Snapshot & Restore Memento', () => {
    it('should_reproduce_exact_same_future_sequence_after_restoring_undo_snapshot', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create()
        .givenGeneratorWithSeed(RandomMother.UNDO_SNAPSHOT_SEED)
        .whenAdvancingRolls(5);

      // When (Act)
      api
        .whenCapturingSnapshotAndRecordingFutureRolls(10)
        .whenSimulatingFurtherRollsAndRestoringSnapshot(20, 10);

      // Then (Assert)
      expect(api.futureAfterRestore).toEqual(api.futureBeforeUndo);
    });

    it('should_reject_non_integer_or_non_finite_snapshot_state_when_restoring', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create().givenGeneratorWithSeed(1);

      // When (Act) & Then (Assert)
      expect(api.whenRestoringInvalidSnapshotState(NaN).errorMessage).toContain(
        'must be a finite integer',
      );
      expect(api.whenRestoringInvalidSnapshotState(1.23).errorMessage).toContain(
        'must be a finite integer',
      );
    });
  });

  describe('constructor seed validation', () => {
    it('should_reject_non_finite_or_fractional_seeds_at_initialization', () => {
      // Given (Arrange)
      const api = SeededRandomTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.givenGeneratorWithSeed(NaN).errorMessage).toContain('must be a finite integer');
      expect(api.givenGeneratorWithSeed(Infinity).errorMessage).toContain(
        'must be a finite integer',
      );
      expect(api.givenGeneratorWithSeed(2.718).errorMessage).toContain('must be a finite integer');
    });
  });
});
