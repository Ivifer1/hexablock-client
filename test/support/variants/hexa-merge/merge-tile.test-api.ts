import { tryMerge } from '../../../../src/domain/rules/imergeable';
import { MergeTile } from '../../../../src/domain/variants/hexa-merge';
import { MergeTileMother } from './merge-tile.mother';

export class MergeTileTestAPI {
  private pair!: ReturnType<typeof MergeTileMother.pair>;
  private value = 2;
  private merged?: number;
  private compatible?: boolean;
  private error?: unknown;
  public static create(): MergeTileTestAPI { return new MergeTileTestAPI(); }
  public givenTiles(first: number, second: number): this {
    this.pair = MergeTileMother.pair(first, second);
    return this;
  }
  public givenValueToCreate(value: number): this {
    this.value = MergeTileMother.valueToCreate(value);
    return this;
  }
  public whenTryingToMerge(): this {
    this.merged = tryMerge(this.pair.first, this.pair.second)?.value;
    return this;
  }
  public whenMergingIncompatibleTiles(): this {
    this.compatible = this.pair.first.canMergeWith(this.pair.second);
    try { this.pair.first.mergeWith(this.pair.second); } catch (error) { this.error = error; }
    return this;
  }
  public whenCreatingTile(): this {
    try { new MergeTile(this.value); } catch (error) { this.error = error; }
    return this;
  }
  public thenMergedValueIs(value: number): this { expect(this.merged).toBe(value); return this; }
  public thenNoMergeIsProduced(): this { expect(this.merged).toBeUndefined(); return this; }
  public thenValueIsRejected(): this { expect(this.error).toBeInstanceOf(Error); return this; }
  public thenIncompatibleMergeIsRejected(): this {
    expect(this.compatible).toBe(false);
    expect(this.error).toBeInstanceOf(Error);
    return this;
  }
}
