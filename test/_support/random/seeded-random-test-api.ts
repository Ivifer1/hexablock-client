import { SeededRandom } from '../../../src/domain/random/seeded-random';
import { RandomMother } from './random-mother';

/**
 * SeededRandomTestAPI (Layer 2 Testing API)
 *
 * Encapsulates SeededRandom lifecycle, deterministic draws, snapshot/restore,
 * and bound error captures without exposing SeededRandom construction to clean tests.
 */
export class SeededRandomTestAPI {
  private primaryGenerator?: SeededRandom;
  private parallelGenerator?: SeededRandom;
  private primarySequence: number[] = [];
  private parallelSequence: number[] = [];
  private boundedIndices: number[] = [];
  private rangedIntegers: number[] = [];
  private capturedSnapshot?: number;
  private expectedFutureRolls: number[] = [];
  private restoredFutureRolls: number[] = [];
  private capturedError?: Error;

  private constructor() {}

  public static create(): SeededRandomTestAPI {
    return new SeededRandomTestAPI();
  }

  public givenGeneratorWithSeed(seed: number): this {
    this.capturedError = undefined;
    try {
      this.primaryGenerator = new SeededRandom(seed);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public givenTwoGeneratorsWithIdenticalSeed(): this {
    this.primaryGenerator = new SeededRandom(RandomMother.PRIMARY_SEED);
    this.parallelGenerator = new SeededRandom(RandomMother.PRIMARY_SEED);
    return this;
  }

  public givenTwoGeneratorsWithDistinctSeeds(): this {
    this.primaryGenerator = new SeededRandom(RandomMother.PRIMARY_SEED);
    this.parallelGenerator = new SeededRandom(RandomMother.ALTERNATE_SEED);
    return this;
  }

  public whenDrawingFloatSequence(count: number): this {
    const gen = this.requirePrimary();
    this.primarySequence = Array.from({ length: count }, () => gen.nextDouble());
    if (this.parallelGenerator) {
      const parallel = this.parallelGenerator;
      this.parallelSequence = Array.from({ length: count }, () => parallel.nextDouble());
    }
    return this;
  }

  public whenDrawingBoundedIndices(bound: number, draws: number): this {
    this.capturedError = undefined;
    try {
      const gen = this.requirePrimary();
      this.boundedIndices = Array.from({ length: draws }, () => gen.nextIndex(bound));
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenDrawingIntegersInRange(min: number, max: number, draws: number): this {
    this.capturedError = undefined;
    try {
      const gen = this.requirePrimary();
      this.rangedIntegers = Array.from({ length: draws }, () => gen.nextInt(min, max));
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenAdvancingRolls(count: number): this {
    const gen = this.requirePrimary();
    for (let i = 0; i < count; i++) {
      gen.nextDouble();
    }
    return this;
  }

  public whenCapturingSnapshotAndRecordingFutureRolls(futureCount: number): this {
    const gen = this.requirePrimary();
    this.capturedSnapshot = gen.snapshot();
    this.expectedFutureRolls = Array.from({ length: futureCount }, () => gen.nextDouble());
    return this;
  }

  public whenSimulatingFurtherRollsAndRestoringSnapshot(extraRolls: number, replayCount: number): this {
    const gen = this.requirePrimary();
    for (let i = 0; i < extraRolls; i++) {
      gen.nextDouble();
    }
    if (this.capturedSnapshot === undefined) {
      throw new Error('No snapshot captured');
    }
    gen.restore(this.capturedSnapshot);
    this.restoredFutureRolls = Array.from({ length: replayCount }, () => gen.nextDouble());
    return this;
  }

  public whenRestoringInvalidSnapshotState(invalidState: number): this {
    this.capturedError = undefined;
    try {
      this.requirePrimary().restore(invalidState);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public get drawnSequence(): readonly number[] {
    return this.primarySequence;
  }

  public get siblingSequence(): readonly number[] {
    return this.parallelSequence;
  }

  public get drawnIndices(): readonly number[] {
    return this.boundedIndices;
  }

  public get uniqueDrawnIndexCount(): number {
    return new Set(this.boundedIndices).size;
  }

  public get drawnIntegers(): readonly number[] {
    return this.rangedIntegers;
  }

  public get futureBeforeUndo(): readonly number[] {
    return this.expectedFutureRolls;
  }

  public get futureAfterRestore(): readonly number[] {
    return this.restoredFutureRolls;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  private requirePrimary(): SeededRandom {
    if (!this.primaryGenerator) {
      throw new Error('Primary random generator not configured');
    }
    return this.primaryGenerator;
  }
}
