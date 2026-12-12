import {
  ColorStack,
  type HexaSortColor,
} from '../../../../src/domain/variants/hexa-sort';
import { SortMother } from './sort.mother';

export class ColorStackTestAPI {
  private original!: ColorStack;
  private updated?: ColorStack;
  private popped?: readonly HexaSortColor[];
  private top?: HexaSortColor;
  private run?: number;
  private height?: number;
  private empty?: boolean;

  public static create(): ColorStackTestAPI {
    return new ColorStackTestAPI();
  }
  public givenMixedColors(): this {
    this.original = SortMother.mixedStack();
    return this;
  }
  public givenTwoEmeraldTilesAboveAmber(): this {
    this.original = SortMother.transferStack();
    return this;
  }
  public givenTwoCyanTiles(): this {
    this.original = SortMother.stack('cyan', 2);
    return this;
  }
  public whenTopIsRead(): this {
    this.height = this.original.height;
    this.top = this.original.topColor();
    this.run = this.original.topRunLength();
    this.empty = this.original.isEmpty();
    return this;
  }
  public whenTopRunIsRemovedForTransfer(): this {
    const result = this.original.popTopRun();
    this.popped = result.popped;
    this.updated = result.remaining;
    return this;
  }
  public whenThreeCyanTilesAreAdded(): this {
    this.updated = this.original.pushTiles(SortMother.stack('cyan', 3).tiles);
    return this;
  }
  public thenTopShouldBeThreeRoseTilesInSix(): this {
    expect(this.height).toBe(6);
    expect(this.top).toBe('rose');
    expect(this.run).toBe(3);
    expect(this.empty).toBe(false);
    return this;
  }
  public thenOnlyTheEmeraldRunShouldMoveWithoutChangingOriginal(): this {
    expect(this.popped).toEqual(['emerald', 'emerald']);
    expect(this.updated?.tiles).toEqual(['amber']);
    expect(this.original.tiles).toEqual(['amber', 'emerald', 'emerald']);
    return this;
  }
  public thenNewStackShouldHaveFiveCyanTilesWithoutChangingOriginal(): this {
    expect(this.original.tiles).toEqual(['cyan', 'cyan']);
    expect(this.updated?.tiles).toEqual([
      'cyan',
      'cyan',
      'cyan',
      'cyan',
      'cyan',
    ]);
    expect(this.updated?.height).toBe(5);
    expect(this.updated?.topRunLength()).toBe(5);
    return this;
  }
}
