import type { IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import { ColorStack, type HexaSortColor } from './color-stack';
import type { HexaSortLevelConfig } from './hexa-sort-types';

/**
 * HexaSortPieceSource (GoF Strategy / Iterator implementing IPieceSource<ColorStack>)
 *
 * Generates one immutable multi-segment ColorStack at a time using an injected
 * seeded IRandom so every level session is deterministic and undo-safe (NFR-001).
 */
export class HexaSortPieceSource implements IPieceSource<ColorStack> {
  private readonly level: HexaSortLevelConfig;
  private readonly random: IRandom;

  public constructor(level: HexaSortLevelConfig, random: IRandom) {
    if (level.colors.length < 2) {
      throw new Error('HexaSortPieceSource requires at least 2 colors in level config.');
    }
    this.level = level;
    this.random = random;
  }

  public hasNext(): boolean {
    return true;
  }

  public next(): ColorStack {
    const height = this.random.nextInt(this.level.minHeight, this.level.maxHeight);
    const maxSegments = Math.min(height, Math.max(1, this.level.maxSegmentsPerStack));
    const segmentCount = this.random.nextInt(1, maxSegments);

    const tiles: HexaSortColor[] = [];
    let remaining = height;
    let previousColor: HexaSortColor | undefined;

    for (let seg = 0; seg < segmentCount; seg += 1) {
      const segmentsLeft = segmentCount - seg - 1;
      const maxForSegment = remaining - segmentsLeft;
      const segmentSize =
        segmentsLeft === 0 ? remaining : this.random.nextInt(1, maxForSegment);

      const color = this.pickDifferentColor(previousColor);
      previousColor = color;
      for (let i = 0; i < segmentSize; i += 1) {
        tiles.push(color);
      }
      remaining -= segmentSize;
    }

    return ColorStack.of(tiles);
  }

  private pickDifferentColor(previous: HexaSortColor | undefined): HexaSortColor {
    const candidates = previous
      ? this.level.colors.filter((c) => c !== previous)
      : this.level.colors;
    const index = this.random.nextIndex(candidates.length);
    return candidates[index];
  }
}
