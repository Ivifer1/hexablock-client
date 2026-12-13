import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import type { IMergeable } from '../../../../src/domain/rules/imergeable';
import { HexDirection, HexDirections } from '../../../../src/domain/topology/hex-direction';
import {
  HexaMergeTileSource, HexMergeSlideGeometryStrategy, LineSlideResolverService,
  type LineSlideResult,
} from '../../../../src/domain/variants/hexa-merge';
import { MergeMother } from './merge.mother';

class FakeMergeableToken implements IMergeable<FakeMergeableToken> {
  public constructor(public readonly label: string) {}
  public canMergeWith(other: FakeMergeableToken): boolean { return this.label === other.label; }
  public mergeWith(other: FakeMergeableToken): FakeMergeableToken {
    return new FakeMergeableToken(`${this.label}+${other.label}`);
  }
}
export class MergeTechnicalMother {
  public static directions() { return HexDirections.ALL; }
  public static east() { return HexDirection.EAST; }
  public static west() { return HexDirection.WEST; }
  public static tokens() { return [undefined, new FakeMergeableToken('A'), new FakeMergeableToken('A'), new FakeMergeableToken('B')]; }
  public static source(seed: number) { return new HexaMergeTileSource(new SeededRandom(seed)); }
}
export class MergeTechnicalTestAPI {
  private direction = HexDirection.EAST;
  private lines: readonly (readonly string[])[] = [];
  private seed = 12345;
  private samples: number[][] = [];
  private fakeLine = MergeTechnicalMother.tokens();
  private fakeResult?: LineSlideResult<FakeMergeableToken>;
  public static create(): MergeTechnicalTestAPI { return new MergeTechnicalTestAPI(); }
  public givenRadiusTwoBoard(direction: HexDirection): this { this.direction = direction; return this; }
  public givenSeed(seed: number): this { this.seed = seed; return this; }
  public givenMatchingFakeTokens(): this { this.fakeLine = MergeTechnicalMother.tokens(); return this; }
  public whenPartitioningBoard(): this {
    this.lines = new HexMergeSlideGeometryStrategy().getSlideLines(MergeMother.emptyBoard(), this.direction)
      .map((line) => line.map((cell) => cell.coord.key));
    return this;
  }
  public whenDrawingFiftyTilesTwice(): this {
    this.samples = [MergeTechnicalMother.source(this.seed), MergeTechnicalMother.source(this.seed)]
      .map((source) => Array.from({ length: 50 }, () => source.next().value));
    return this;
  }
  public whenSlidingFakeTokens(): this {
    this.fakeResult = new LineSlideResolverService().resolveLine(this.fakeLine);
    return this;
  }
  public thenAllNineteenCellsArePartitionedOnce(): this {
    expect(MergeTechnicalMother.directions()).toHaveLength(6);
    expect(this.lines).toHaveLength(5);
    expect(this.lines.flat()).toHaveLength(19);
    expect(new Set(this.lines.flat()).size).toBe(19);
    expect(this.lines.map((line) => line.length).sort((a, b) => a - b)).toEqual([3, 3, 4, 4, 5]);
    return this;
  }
  public thenCenterLineIs(expected: readonly string[]): this {
    expect(this.lines.find((line) => line.includes('0,0'))).toEqual(expected);
    return this;
  }
  public thenDrawsAreReproducibleTwosAndFours(): this {
    const [first, second] = this.samples;
    expect(first).toEqual(second);
    expect(first.every((value) => value === 2 || value === 4)).toBe(true);
    expect(first).toContain(2);
    expect(first).toContain(4);
    return this;
  }
  public thenFakeTokensMergeWithoutNumericTiles(): this {
    expect(this.fakeResult?.cells.map((cell) => cell?.label))
      .toEqual(['A+A', 'B', undefined, undefined]);
    expect(this.fakeResult?.mergedItems.map((cell) => cell.label)).toEqual(['A+A']);
    expect(this.fakeResult?.moved).toBe(true);
    return this;
  }
}
