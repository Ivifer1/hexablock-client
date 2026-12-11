import { LineSlideResolverService, MergeTile, type LineSlideResult } from '../../../../src/domain/variants/hexa-merge';
import { MergeLineMother } from './merge-line.mother';

export class MergeLineTestAPI {
  private line!: ReturnType<typeof MergeLineMother.tiles>;
  private result!: LineSlideResult<MergeTile>;
  public static create(): MergeLineTestAPI { return new MergeLineTestAPI(); }
  public givenLine(values: readonly (number | undefined)[]): this {
    this.line = MergeLineMother.tiles(values);
    return this;
  }
  public whenSliding(): this {
    this.result = new LineSlideResolverService().resolveLine(this.line);
    return this;
  }
  public thenLineIs(cells: readonly (number | undefined)[], merged: readonly number[], moved: boolean): this {
    expect(this.result.cells.map((cell) => cell === undefined ? undefined : cell.value)).toEqual(cells);
    expect(this.result.mergedItems.map((cell) => cell.value)).toEqual(merged);
    expect(this.result.moved).toBe(moved);
    return this;
  }
  public thenSourceMovementsArePreserved(): this {
    expect(this.result.movements.map((movement) => ({
      fromIndex: movement.fromIndex, toIndex: movement.toIndex,
      value: movement.item.value, merged: movement.merged,
    }))).toEqual([
      { fromIndex: 1, toIndex: 0, value: 2, merged: true },
      { fromIndex: 3, toIndex: 0, value: 2, merged: true },
      { fromIndex: 4, toIndex: 1, value: 4, merged: false },
    ]);
    return this;
  }
}
