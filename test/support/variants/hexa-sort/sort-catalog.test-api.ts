import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import {
  HexaSortPieceSource,
  HexaSortVariantFactory,
  type HexaSortColor,
  type HexaSortLevelConfig,
} from '../../../../src/domain/variants/hexa-sort';
import { SortMother } from './sort.mother';

export class SortCatalogTestAPI {
  private levels: HexaSortLevelConfig[] = [];
  private sequenceA: (readonly HexaSortColor[])[] = [];
  private sequenceB: (readonly HexaSortColor[])[] = [];

  public static create(): SortCatalogTestAPI {
    return new SortCatalogTestAPI();
  }
  public givenOfficialLevels(): this {
    this.levels = SortMother.officialLevels();
    return this;
  }
  public givenSameSeedForTwoSources(): this {
    this.levels = [SortMother.firstLevel()];
    return this;
  }
  public whenTenOffersAreDrawn(): this {
    const level = this.levels[0];
    const a = new HexaSortPieceSource(level, new SeededRandom(level.seed));
    const b = new HexaSortPieceSource(level, new SeededRandom(level.seed));
    for (let i = 0; i < 10; i += 1) {
      this.sequenceA.push(a.next().tiles);
      this.sequenceB.push(b.next().tiles);
    }
    return this;
  }
  public whenCatalogIsRead(): this {
    this.levels = SortMother.officialLevels();
    return this;
  }
  public thenOffersShouldMatchAndRespectThePaletteAndHeights(): this {
    expect(this.sequenceA).toHaveLength(10);
    expect(this.sequenceB).toEqual(this.sequenceA);
    const level = this.levels[0];
    for (const tiles of this.sequenceA) {
      expect(tiles.length).toBeGreaterThanOrEqual(level.minHeight);
      expect(tiles.length).toBeLessThanOrEqual(level.maxHeight);
      for (const tile of tiles) expect(level.colors).toContain(tile);
    }
    return this;
  }
  public thenDefinitionsAndInitialPilesShouldBeValid(): this {
    expect(this.levels.length).toBeGreaterThanOrEqual(10);
    for (const [index, level] of this.levels.entries()) {
      expect(level.levelNumber).toBe(index + 1);
      expect(level.clearedStacks).toBeGreaterThanOrEqual(1);
      expect(level.colors.length).toBeGreaterThanOrEqual(4);
      expect(new Set(level.colors).size).toBe(level.colors.length);
      expect(level.minHeight).toBeGreaterThanOrEqual(1);
      expect(level.maxHeight).toBeGreaterThanOrEqual(level.minHeight);
      expect(level.maxHeight).toBeLessThan(level.clearThreshold ?? 10);
      expect(level.maxSegmentsPerStack).toBeGreaterThanOrEqual(3);
      const shape = new HexaSortVariantFactory({ level }).createBoardShape();
      for (const preset of level.initialStacks ?? [])
        expect(shape.contains(new HexCoord(preset.q, preset.r))).toBe(true);
    }
    return this;
  }
  public thenLaterBoardsShouldHaveMoreHolesAndRetainStartingPiles(): this {
    const first = this.levels[0];
    const second = this.levels[1];
    const last = this.levels[this.levels.length - 1];
    const size = (level: HexaSortLevelConfig) =>
      new HexaSortVariantFactory({ level }).createBoardShape().cellCount;
    expect(size(first)).toBe(19);
    expect(size(second)).toBeLessThan(19);
    expect(size(last)).toBeLessThan(size(second));
    expect(first.initialStacks?.length ?? 0).toBeGreaterThan(0);
    expect(last.initialStacks?.length ?? 0).toBeGreaterThan(0);
    return this;
  }
}
