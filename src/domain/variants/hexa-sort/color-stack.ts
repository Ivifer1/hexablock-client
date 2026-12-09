export type HexaSortColor = 'rose' | 'emerald' | 'blue' | 'amber' | 'violet' | 'cyan';

export interface PopTopRunResult {
  readonly popped: readonly HexaSortColor[];
  readonly remaining: ColorStack;
}

/**
 * ColorStack (Immutable Value Object — TCell for Hexa Sort)
 *
 * Represents a vertical stack of coloured tiles from bottom (index 0)
 * to top (index length - 1). Every mutation returns a new frozen instance.
 */
export class ColorStack {
  public readonly tiles: readonly HexaSortColor[];

  private constructor(tiles: readonly HexaSortColor[]) {
    this.tiles = Object.freeze([...tiles]);
    Object.freeze(this);
  }

  public static empty(): ColorStack {
    return new ColorStack([]);
  }

  public static of(tiles: readonly HexaSortColor[]): ColorStack {
    return new ColorStack(tiles);
  }

  public get height(): number {
    return this.tiles.length;
  }

  public isEmpty(): boolean {
    return this.tiles.length === 0;
  }

  public topColor(): HexaSortColor | undefined {
    if (this.tiles.length === 0) {
      return undefined;
    }
    return this.tiles[this.tiles.length - 1];
  }

  public topRunLength(): number {
    const color = this.topColor();
    if (!color) {
      return 0;
    }
    let count = 0;
    for (let i = this.tiles.length - 1; i >= 0; i -= 1) {
      if (this.tiles[i] !== color) {
        break;
      }
      count += 1;
    }
    return count;
  }

  public popTopRun(): PopTopRunResult {
    const runLength = this.topRunLength();
    if (runLength === 0) {
      return {
        popped: Object.freeze([]),
        remaining: this,
      };
    }
    const splitIndex = this.tiles.length - runLength;
    return {
      popped: Object.freeze(this.tiles.slice(splitIndex)),
      remaining: ColorStack.of(this.tiles.slice(0, splitIndex)),
    };
  }

  public pushTiles(incoming: readonly HexaSortColor[]): ColorStack {
    if (incoming.length === 0) {
      return this;
    }
    return ColorStack.of([...this.tiles, ...incoming]);
  }
}
