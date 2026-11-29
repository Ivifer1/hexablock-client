import type { IProgressRepository } from '../../../src/application/ports/IProgressRepository';
import type { GameProgress } from '../../../src/application/value-objects/game-progress';
import type { VariantId } from '../../../src/application/value-objects/variant-id';

/**
 * InMemoryProgressRepository (Layer 3 In-Memory Fake)
 *
 * Implements IProgressRepository using a Map with optional simulated write
 * failures for testing UC-004 E1 without real storage I/O.
 */
export class InMemoryProgressRepository implements IProgressRepository {
  private readonly store = new Map<string, GameProgress>();
  private shouldFailOnSave = false;
  private writes = 0;

  public seed(progress: GameProgress): void {
    this.store.set(progress.variantId.value, progress);
  }

  public armSaveFailure(): void {
    this.shouldFailOnSave = true;
  }

  public async findByVariant(variantId: VariantId): Promise<GameProgress | undefined> {
    return this.store.get(variantId.value);
  }

  public async save(progress: GameProgress): Promise<void> {
    if (this.shouldFailOnSave) {
      throw new Error('Progress repository unavailable');
    }
    this.writes += 1;
    this.store.set(progress.variantId.value, progress);
  }

  public getStored(variantId: VariantId): GameProgress | undefined {
    return this.store.get(variantId.value);
  }

  public get saveCount(): number {
    return this.writes;
  }
}
