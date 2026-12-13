import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import { HexTopology } from '../../../../src/domain/topology/hex-topology';
import {
  HexaFitVariantFactory,
  type HexaFitLevelConfig,
} from '../../../../src/domain/variants/hexa-fit';
import { FitLevelMother } from './fit-level.mother';

/** Independent data checks retained separately from actual puzzle play. */
export class FitCatalogTestAPI {
  private factory?: HexaFitVariantFactory;
  private source?: ReturnType<HexaFitVariantFactory['createPieceSource']>;
  private readIds: string[] = [];
  private levels: readonly HexaFitLevelConfig[] = [];

  public static create(): FitCatalogTestAPI {
    return new FitCatalogTestAPI();
  }
  public givenFixedPuzzlePieces(): this {
    this.factory = new HexaFitVariantFactory({
      level: FitLevelMother.simpleSevenCellHoneycomb(),
      getElapsedSeconds: () => 0,
    });
    return this;
  }
  public whenFixedPiecesAreRead(): this {
    if (!this.factory) throw new Error('Prepare the fixed puzzle in Given');
    this.source = this.factory.createPieceSource();
    // Bound the read so a broken repeating source fails instead of hanging the runner.
    while (this.readIds.length < 4 && this.source.hasNext())
      this.readIds.push(this.source.next().id);
    return this;
  }
  public whenOfficialCatalogIsRead(): this {
    this.levels = FitLevelMother.allOfficialLevels();
    return this;
  }
  public thenFixedPiecesShouldBeOfferedOnceInOrder(): this {
    expect(this.readIds).toEqual(['p1', 'p2', 'p3']);
    expect(this.source?.hasNext()).toBe(false);
    return this;
  }
  public thenOfficialDefinitionsShouldBeValid(): this {
    expect(this.levels).toHaveLength(15);
    for (const [index, level] of this.levels.entries()) {
      expect(level.levelNumber).toBe(index + 1);
      expect(level.id).toBe(`fit-${String(index + 1).padStart(3, '0')}`);
      expect(FitCatalogTestAPI.isConnected(level.boardCells)).toBe(true);
      const area = level.pieces.reduce(
        (sum, piece) => sum + piece.cells.length,
        0,
      );
      expect(area).toBe(level.boardCells.length);
      const ids = new Set<string>();
      for (const piece of level.pieces) {
        expect(ids.has(piece.id)).toBe(false);
        ids.add(piece.id);
        expect(piece.cells.some((cell) => cell.q === 0 && cell.r === 0)).toBe(
          true,
        );
        expect(FitCatalogTestAPI.isConnected(piece.cells)).toBe(true);
      }
      expect(level.stars).toHaveLength(2);
      expect(level.stars[0].stars).toBe(3);
      expect(level.stars[1].stars).toBe(2);
      expect(level.stars[0].maxMoves).toBeLessThanOrEqual(
        level.stars[1].maxMoves,
      );
      expect(level.stars[0].maxSeconds).toBeLessThanOrEqual(
        level.stars[1].maxSeconds,
      );
      expect(level.solution).toBeDefined();
    }
    return this;
  }
  public thenLaterLevelsShouldHaveLargerFiguresAndMorePieces(): this {
    expect(this.levels).toHaveLength(15);
    expect(this.levels[14].boardCells.length).toBeGreaterThan(
      this.levels[0].boardCells.length * 3,
    );
    expect(this.levels[14].pieces.length).toBeGreaterThan(
      this.levels[0].pieces.length * 2,
    );
    return this;
  }
  private static isConnected(
    coords: readonly { readonly q: number; readonly r: number }[],
  ): boolean {
    if (coords.length === 0) return false;
    const topology = new HexTopology();
    const coordMap = new Map<string, HexCoord>();
    for (const c of coords) {
      const hex = new HexCoord(c.q, c.r);
      if (coordMap.has(hex.key)) return false;
      coordMap.set(hex.key, hex);
    }
    const visited = new Set<string>();
    const first = coordMap.values().next().value as HexCoord;
    const queue: HexCoord[] = [first];
    visited.add(first.key);
    while (queue.length > 0) {
      const current = queue.shift() as HexCoord;
      for (const neighbor of topology.getNeighbors(current)) {
        if (coordMap.has(neighbor.key) && !visited.has(neighbor.key)) {
          visited.add(neighbor.key);
          queue.push(neighbor);
        }
      }
    }
    return visited.size === coordMap.size;
  }
}
