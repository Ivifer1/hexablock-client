import { expect } from '@jest/globals';
import { SeededRandomTestAPI as LegacyAPI } from '../../_support/random/seeded-random-test-api';
import { RandomMother } from '../../_support/random/random-mother';

/** Technical assertions for the seeded pseudo-random number generator. */
export class SeededRandomTestAPI {
  private readonly api = LegacyAPI.create();
  private invalidValue = 0;
  private expectedRangeError = 'cannot be greater than max';

  private constructor() {}

  public static create(): SeededRandomTestAPI {
    return new SeededRandomTestAPI();
  }

  public givenGeneratorsWithTheSameSeed(): this {
    this.api.givenTwoGeneratorsWithIdenticalSeed();
    return this;
  }

  public givenGeneratorsWithDifferentSeeds(): this {
    this.api.givenTwoGeneratorsWithDistinctSeeds();
    return this;
  }

  public givenASeededGeneratorForFloatDistribution(): this {
    this.api.givenGeneratorWithSeed(RandomMother.DISTRIBUTION_SEED);
    return this;
  }

  public givenASeededGeneratorForBoundedIndices(): this {
    this.api.givenGeneratorWithSeed(RandomMother.BOUNDED_INDEX_SEED);
    return this;
  }

  public givenASeededGeneratorForInclusiveRanges(): this {
    this.api.givenGeneratorWithSeed(RandomMother.RANGE_SEED);
    return this;
  }

  public givenASeededGeneratorForSnapshotRestore(): this {
    this.api.givenGeneratorWithSeed(RandomMother.UNDO_SNAPSHOT_SEED);
    return this;
  }

  public givenASeededGeneratorForValidation(): this {
    this.api.givenGeneratorWithSeed(1);
    return this;
  }

  public givenANonFiniteSeed(): this {
    this.invalidValue = Number.NaN;
    return this;
  }

  public givenAnInfiniteSeed(): this {
    this.invalidValue = Number.POSITIVE_INFINITY;
    return this;
  }

  public givenAFractionalSeed(): this {
    this.invalidValue = 2.718;
    return this;
  }

  public whenDrawingFloatSequences(): this {
    this.api.whenDrawingFloatSequence(100);
    return this;
  }

  public whenDrawingIndicesWithinSixChoices(): this {
    this.api.whenDrawingBoundedIndices(6, 200);
    return this;
  }

  public whenDrawingIndicesWithZeroAsTheBound(): this {
    this.api.whenDrawingBoundedIndices(0, 1);
    return this;
  }

  public whenDrawingIndicesWithANegativeBound(): this {
    this.api.whenDrawingBoundedIndices(-5, 1);
    return this;
  }

  public whenDrawingIndicesWithAFractionalBound(): this {
    this.api.whenDrawingBoundedIndices(3.14, 1);
    return this;
  }

  public whenDrawingIntegersWithinInclusiveRange(): this {
    this.api.whenDrawingIntegersInRange(-3, 3, 100);
    return this;
  }

  public whenDrawingIntegersWithInvertedBounds(): this {
    this.api.whenDrawingIntegersInRange(10, 5, 1);
    this.expectedRangeError = 'cannot be greater than max';
    return this;
  }

  public whenDrawingIntegersWithAFractionalMinimum(): this {
    this.api.whenDrawingIntegersInRange(1.5, 5, 1);
    this.expectedRangeError = 'must be integers';
    return this;
  }

  public whenDrawingIntegersWithAFractionalMaximum(): this {
    this.api.whenDrawingIntegersInRange(1, 5.5, 1);
    this.expectedRangeError = 'must be integers';
    return this;
  }

  public whenCapturingAndRestoringTheRandomSnapshot(): this {
    this.api
      .whenAdvancingRolls(5)
      .whenCapturingSnapshotAndRecordingFutureRolls(10)
      .whenSimulatingFurtherRollsAndRestoringSnapshot(20, 10);
    return this;
  }

  public whenRestoringANonFiniteSnapshot(): this {
    this.api.whenRestoringInvalidSnapshotState(Number.NaN);
    return this;
  }

  public whenRestoringAFractionalSnapshot(): this {
    this.api.whenRestoringInvalidSnapshotState(1.23);
    return this;
  }

  public whenCreatingTheGenerator(): this {
    this.api.givenGeneratorWithSeed(this.invalidValue);
    return this;
  }

  public thenTheSequencesMatch(): this {
    expect(this.api.drawnSequence).toEqual(this.api.siblingSequence);
    return this;
  }

  public thenTheSequencesDiffer(): this {
    expect(this.api.drawnSequence).not.toEqual(this.api.siblingSequence);
    return this;
  }

  public thenEveryFloatIsInTheNormalizedRange(): this {
    for (const value of this.api.drawnSequence) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    return this;
  }

  public thenEveryIndexIsIntegralAndWithinTheRequestedBounds(): this {
    expect(this.api.uniqueDrawnIndexCount).toBe(6);
    for (const index of this.api.drawnIndices) {
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(6);
    }
    return this;
  }

  public thenTheBoundIsRejected(): this {
    expect(this.api.errorMessage).toContain('positive integer (> 0)');
    return this;
  }

  public thenEveryIntegerIsInsideTheInclusiveRange(): this {
    for (const value of this.api.drawnIntegers) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(-3);
      expect(value).toBeLessThanOrEqual(3);
    }
    return this;
  }

  public thenTheRangeIsRejected(): this {
    expect(this.api.errorMessage).toContain(this.expectedRangeError);
    return this;
  }

  public thenRestoredRandomnessReplaysTheSameFutureSequence(): this {
    expect(this.api.futureAfterRestore).toEqual(this.api.futureBeforeUndo);
    return this;
  }

  public thenTheSnapshotIsRejected(): this {
    expect(this.api.errorMessage).toContain('must be a finite integer');
    return this;
  }

  public thenTheSeedIsRejected(): this {
    expect(this.api.errorMessage).toContain('must be a finite integer');
    return this;
  }
}
