import { IPieceSource, takeBatch } from '../../../src/domain/pieces/ipiece-source';
import { PredefinedPieceSource } from '../../../src/domain/pieces/predefined-piece-source';
import { RandomPieceSource } from '../../../src/domain/pieces/random-piece-source';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import { PieceSourceMother } from './piece-source-mother';

/**
 * PieceSourceTestAPI (Layer 2 Testing API)
 *
 * Encapsulates IPieceSource creation (Random & Predefined) and batch extraction
 * via takeBatch without exposing concrete construction details to clean tests.
 */
export class PieceSourceTestAPI<TPiece = string> {
  private source?: IPieceSource<TPiece>;
  private predefinedRef?: PredefinedPieceSource<TPiece>;
  private drawnItems: TPiece[] = [];
  private drawnHasNextFlags: boolean[] = [];
  private batchResult?: readonly TPiece[];
  private capturedError?: Error;

  private constructor() {}

  public static create<T = string>(): PieceSourceTestAPI<T> {
    return new PieceSourceTestAPI<T>();
  }

  public givenRandomPieceSource(candidates: readonly TPiece[], seed: number): this {
    this.capturedError = undefined;
    try {
      this.source = new RandomPieceSource(candidates, new SeededRandom(seed));
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public givenEmptyRandomPieceSource(seed = 1): this {
    return this.givenRandomPieceSource([], seed);
  }

  public givenPredefinedPieceSource(pieces: readonly TPiece[]): this {
    const predefined = new PredefinedPieceSource(pieces);
    this.source = predefined;
    this.predefinedRef = predefined;
    return this;
  }

  public static createStandardRandomLinePool(seed = 12345): PieceSourceTestAPI<string> {
    return PieceSourceTestAPI.create<string>().givenRandomPieceSource(
      PieceSourceMother.standardLinePieces(),
      seed,
    );
  }

  public whenDrawingPiecesSequentially(count: number): this {
    this.capturedError = undefined;
    this.drawnItems = [];
    this.drawnHasNextFlags = [];
    try {
      const src = this.requireSource();
      for (let i = 0; i < count; i++) {
        this.drawnHasNextFlags.push(src.hasNext());
        this.drawnItems.push(src.next());
      }
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenDrawingSingleNextPiece(): this {
    this.capturedError = undefined;
    try {
      const src = this.requireSource();
      this.drawnItems.push(src.next());
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenRefillingTrayWithBatchSize(count: number): this {
    this.capturedError = undefined;
    try {
      this.batchResult = takeBatch(this.requireSource(), count);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public get hasNextPiece(): boolean {
    return this.requireSource().hasNext();
  }

  public get remainingCount(): number | undefined {
    return this.predefinedRef?.remainingCount;
  }

  public get drawn(): readonly TPiece[] {
    return this.drawnItems;
  }

  public get hasNextHistory(): readonly boolean[] {
    return this.drawnHasNextFlags;
  }

  public get uniqueDrawnCount(): number {
    return new Set(this.drawnItems).size;
  }

  public get extractedBatch(): readonly TPiece[] | undefined {
    return this.batchResult;
  }

  public get isExtractedBatchFrozen(): boolean {
    return this.batchResult !== undefined && Object.isFrozen(this.batchResult);
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  private requireSource(): IPieceSource<TPiece> {
    if (!this.source) {
      throw new Error('Piece source not configured');
    }
    return this.source;
  }
}
