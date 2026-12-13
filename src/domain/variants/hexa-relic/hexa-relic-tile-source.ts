import type { IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import { generateRelicTile } from './hexa-relic-rules';
import type { RelicTile } from './hexa-relic-types';

/**
 * HexaRelicTileSource (GoF Strategy implementing IPieceSource<RelicTile>)
 *
 * Infinite seeded source that generates immutable RelicTile instances using
 * an injected IRandom so every roguelike run is reproducible.
 */
export class HexaRelicTileSource implements IPieceSource<RelicTile> {
  private readonly random: IRandom;
  private sequence: number;

  public constructor(random: IRandom, initialSequence = 0) {
    this.random = random;
    this.sequence = initialSequence;
  }

  public hasNext(): boolean {
    return true;
  }

  public next(): RelicTile {
    this.sequence += 1;
    return generateRelicTile(this.random, this.sequence);
  }
}
