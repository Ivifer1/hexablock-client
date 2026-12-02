import { HexCoord } from '../../topology/hex-coord';
import type { HexaLinesColor, LinesPiece } from './hexa-lines-types';
import type { IPieceCatalogFactory } from './ipiece-catalog-factory';
import { LinesPieceBuilder } from './lines-piece-builder';

interface PieceSpec {
  readonly id: string;
  readonly color: HexaLinesColor;
  readonly offsets: readonly (readonly [number, number])[];
}

const HEX_LINES_PIECE_SPECS: readonly PieceSpec[] = Object.freeze([
  // Rare small pieces (1-2 cells)
  { id: 'dot-1', color: 'cyan', offsets: [[0, 0]] },
  { id: 'bar-2', color: 'blue', offsets: [[0, 0], [1, 0]] },

  // Medium pieces (3 cells)
  { id: 'bar-3', color: 'emerald', offsets: [[0, 0], [1, 0], [2, 0]] },
  { id: 'tri-3', color: 'amber', offsets: [[0, 0], [1, 0], [0, 1]] },
  { id: 'bend-3', color: 'amber', offsets: [[0, 0], [1, 0], [1, -1]] },

  // Challenging 4-cell pieces
  { id: 'bar-4-a', color: 'violet', offsets: [[0, 0], [1, 0], [2, 0], [3, 0]] },
  { id: 'bar-4-b', color: 'violet', offsets: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { id: 'diamond-4', color: 'violet', offsets: [[0, 0], [1, 0], [0, 1], [1, -1]] },
  { id: 'zigzag-4', color: 'blue', offsets: [[0, 0], [1, 0], [1, -1], [2, -1]] },
  { id: 'hook-4', color: 'emerald', offsets: [[0, 0], [1, 0], [2, 0], [2, -1]] },
  { id: 'arc-4', color: 'cyan', offsets: [[0, 0], [1, 0], [1, -1], [0, -1]] },

  // High-difficulty 5-cell pieces
  { id: 'bar-5', color: 'rose', offsets: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]] },
  { id: 'cluster-5', color: 'rose', offsets: [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0]] },
  { id: 'u-shape-5', color: 'rose', offsets: [[0, 0], [1, 0], [2, 0], [0, 1], [2, -1]] },
  { id: 'snake-5', color: 'amber', offsets: [[0, 0], [1, 0], [1, -1], [2, -1], [2, -2]] },
]);

/**
 * HexLinesPieceCatalogFactory (GoF Factory + Builder composition)
 *
 * Builds the validated 15-piece hexagonal catalog (1 to 5 cells, FR-003)
 * by delegating each piece assembly to LinesPieceBuilder<HexCoord>.
 */
export class HexLinesPieceCatalogFactory implements IPieceCatalogFactory<HexCoord> {
  public createCatalog(): readonly LinesPiece<HexCoord>[] {
    return Object.freeze(
      HEX_LINES_PIECE_SPECS.map((spec) =>
        LinesPieceBuilder.create<HexCoord>()
          .withId(spec.id)
          .withColor(spec.color)
          .withCells(spec.offsets.map(([q, r]) => new HexCoord(q, r)))
          .build(),
      ),
    );
  }
}

export const HEX_LINES_PIECE_CATALOG: readonly LinesPiece<HexCoord>[] =
  new HexLinesPieceCatalogFactory().createCatalog();
