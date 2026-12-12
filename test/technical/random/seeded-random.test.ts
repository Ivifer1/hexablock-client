import { SeededRandomTestAPI } from '../../support/random/seeded-random.test-api';

describe('Seeded random generator technical contracts', () => {
  it('should_produce_the_same_sequence_for_the_same_seed', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenGeneratorsWithTheSameSeed();

    // When (Act)
    api.whenDrawingFloatSequences();

    // Then (Assert)
    api.thenTheSequencesMatch();
  });

  it('should_produce_different_sequences_for_different_seeds', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenGeneratorsWithDifferentSeeds();

    // When (Act)
    api.whenDrawingFloatSequences();

    // Then (Assert)
    api.thenTheSequencesDiffer();
  });

  it('should_generate_floats_in_the_normalized_range', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForFloatDistribution();

    // When (Act)
    api.whenDrawingFloatSequences();

    // Then (Assert)
    api.thenEveryFloatIsInTheNormalizedRange();
  });

  it('should_generate_integer_indices_inside_the_requested_bounds', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForBoundedIndices();

    // When (Act)
    api.whenDrawingIndicesWithinSixChoices();

    // Then (Assert)
    api.thenEveryIndexIsIntegralAndWithinTheRequestedBounds();
  });

  it('should_reject_a_zero_index_bound', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForValidation();

    // When (Act)
    api.whenDrawingIndicesWithZeroAsTheBound();

    // Then (Assert)
    api.thenTheBoundIsRejected();
  });

  it('should_reject_a_negative_index_bound', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForValidation();

    // When (Act)
    api.whenDrawingIndicesWithANegativeBound();

    // Then (Assert)
    api.thenTheBoundIsRejected();
  });

  it('should_reject_a_fractional_index_bound', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForValidation();

    // When (Act)
    api.whenDrawingIndicesWithAFractionalBound();

    // Then (Assert)
    api.thenTheBoundIsRejected();
  });

  it('should_generate_integers_within_the_inclusive_range', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForInclusiveRanges();

    // When (Act)
    api.whenDrawingIntegersWithinInclusiveRange();

    // Then (Assert)
    api.thenEveryIntegerIsInsideTheInclusiveRange();
  });

  it('should_reject_inverted_integer_bounds', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForValidation();

    // When (Act)
    api.whenDrawingIntegersWithInvertedBounds();

    // Then (Assert)
    api.thenTheRangeIsRejected();
  });

  it('should_reject_a_fractional_minimum', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForValidation();

    // When (Act)
    api.whenDrawingIntegersWithAFractionalMinimum();

    // Then (Assert)
    api.thenTheRangeIsRejected();
  });

  it('should_reject_a_fractional_maximum', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForValidation();

    // When (Act)
    api.whenDrawingIntegersWithAFractionalMaximum();

    // Then (Assert)
    api.thenTheRangeIsRejected();
  });

  it('should_replay_the_same_future_after_restoring_a_random_snapshot', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForSnapshotRestore();

    // When (Act)
    api.whenCapturingAndRestoringTheRandomSnapshot();

    // Then (Assert)
    api.thenRestoredRandomnessReplaysTheSameFutureSequence();
  });

  it('should_reject_a_non_finite_snapshot', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForValidation();

    // When (Act)
    api.whenRestoringANonFiniteSnapshot();

    // Then (Assert)
    api.thenTheSnapshotIsRejected();
  });

  it('should_reject_a_fractional_snapshot', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenASeededGeneratorForValidation();

    // When (Act)
    api.whenRestoringAFractionalSnapshot();

    // Then (Assert)
    api.thenTheSnapshotIsRejected();
  });

  it('should_reject_a_non_finite_seed', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenANonFiniteSeed();

    // When (Act)
    api.whenCreatingTheGenerator();

    // Then (Assert)
    api.thenTheSeedIsRejected();
  });

  it('should_reject_an_infinite_seed', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenAnInfiniteSeed();

    // When (Act)
    api.whenCreatingTheGenerator();

    // Then (Assert)
    api.thenTheSeedIsRejected();
  });

  it('should_reject_a_fractional_seed', () => {
    // Given (Arrange)
    const api = SeededRandomTestAPI.create().givenAFractionalSeed();

    // When (Act)
    api.whenCreatingTheGenerator();

    // Then (Assert)
    api.thenTheSeedIsRejected();
  });
});
