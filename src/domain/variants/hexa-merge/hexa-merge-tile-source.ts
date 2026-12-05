import type { IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import { MergeTile } from './merge-tile';

export const DEFAULT_FOUR_TILE_PROBABILITY = 0.1;

/**
 * HexaMergeTileSource (GoF Strategy implementing IPieceSource<MergeTile>)
 *
 * Infinite seeded source that draws MergeTile(2) (90%) or MergeTile(4) (10%)
 * from an injected IRandom so every match is reproducible (FR-020, NFR-001).
 */
export class HexaMergeTileSource implements IPieceSource<MergeTile> {
  private readonly random: IRandom;
  private readonly fourProbability: number;

  public constructor(
    random: IRandom,
    fourProbability: number = DEFAULT_FOUR_TILE_PROBABILITY,
  ) {
    if (!Number.isFinite(fourProbability) || fourProbability < 0 || fourProbability > 1) {
      throw new Error(
        `HexaMergeTileSource fourProbability must be within [0, 1], received: ${fourProbability}`,
      );
    }
    this.random = random;
    this.fourProbability = fourProbability;
  }

  public hasNext(): boolean {
    return true;
  }

  public next(): MergeTile {
    return this.random.nextDouble() < this.fourProbability
      ? new MergeTile(4)
      : new MergeTile(2);
  }
}
