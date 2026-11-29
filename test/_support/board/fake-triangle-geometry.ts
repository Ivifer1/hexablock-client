import type { IBoardShape } from '../../../src/domain/topology/board-shape';
import type { ICoord } from '../../../src/domain/topology/icoord';
import type { IGridGeometryFactory } from '../../../src/domain/topology/igrid-geometry-factory';
import type { ITopology } from '../../../src/domain/topology/itopology';

export enum FakeTriangleDirection {
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
  BASE = 'BASE',
}

/**
 * FakeTriangleCoord (Layer 3 Test Double implementing ICoord)
 *
 * Proves that Board<TCell, TCoord, TDirection> and BoardBuilder work for
 * non-hexagonal geometries (e.g. triangles) with zero board code duplication.
 */
export class FakeTriangleCoord implements ICoord {
  public readonly col: number;
  public readonly row: number;

  public constructor(col: number, row: number) {
    this.col = col;
    this.row = row;
    Object.freeze(this);
  }

  public get key(): string {
    return `T:${this.col},${this.row}`;
  }

  public toString(): string {
    return `TriangleCoord(${this.col}, ${this.row})`;
  }
}

export class FakeTriangleShape implements IBoardShape<FakeTriangleCoord> {
  private readonly coordsByKey = new Map<string, FakeTriangleCoord>();

  public constructor(coords: readonly FakeTriangleCoord[]) {
    for (const c of coords) {
      this.coordsByKey.set(c.key, c);
    }
  }

  public get cellCount(): number {
    return this.coordsByKey.size;
  }

  public contains(coord: FakeTriangleCoord | null | undefined): boolean {
    if (!coord) return false;
    return this.coordsByKey.has(coord.key);
  }

  public allCoords(): FakeTriangleCoord[] {
    return Array.from(this.coordsByKey.values());
  }
}

export class FakeTriangleTopology
  implements ITopology<FakeTriangleCoord, FakeTriangleDirection>
{
  public getNeighbor(
    coord: FakeTriangleCoord,
    direction: FakeTriangleDirection,
  ): FakeTriangleCoord {
    if (direction === FakeTriangleDirection.RIGHT) {
      return new FakeTriangleCoord(coord.col + 1, coord.row);
    }
    if (direction === FakeTriangleDirection.LEFT) {
      return new FakeTriangleCoord(coord.col - 1, coord.row);
    }
    return new FakeTriangleCoord(coord.col, coord.row + 1);
  }

  public getNeighbors(coord: FakeTriangleCoord): readonly FakeTriangleCoord[] {
    return Object.freeze([
      this.getNeighbor(coord, FakeTriangleDirection.LEFT),
      this.getNeighbor(coord, FakeTriangleDirection.RIGHT),
      this.getNeighbor(coord, FakeTriangleDirection.BASE),
    ]);
  }

  public getDistance(a: FakeTriangleCoord, b: FakeTriangleCoord): number {
    return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
  }

  public areNeighbors(a: FakeTriangleCoord, b: FakeTriangleCoord): boolean {
    return this.getDistance(a, b) === 1;
  }

  public getLine(
    origin: FakeTriangleCoord,
    direction: FakeTriangleDirection,
    length: number,
  ): readonly FakeTriangleCoord[] {
    const line: FakeTriangleCoord[] = [];
    let current = origin;
    for (let i = 0; i < length; i++) {
      line.push(current);
      current = this.getNeighbor(current, direction);
    }
    return Object.freeze(line);
  }

  public rotate(coord: FakeTriangleCoord, _steps: number): FakeTriangleCoord {
    return coord;
  }
}

export class FakeTriangleGeometryFactory
  implements IGridGeometryFactory<FakeTriangleCoord, FakeTriangleDirection>
{
  public createTopology(): ITopology<FakeTriangleCoord, FakeTriangleDirection> {
    return new FakeTriangleTopology();
  }

  public createRegularShape(radius: number): IBoardShape<FakeTriangleCoord> {
    const coords: FakeTriangleCoord[] = [];
    for (let row = 0; row <= radius; row++) {
      for (let col = 0; col <= row; col++) {
        coords.push(new FakeTriangleCoord(col, row));
      }
    }
    return new FakeTriangleShape(coords);
  }

  public createCustomShape(
    coords: Iterable<FakeTriangleCoord>,
  ): IBoardShape<FakeTriangleCoord> {
    return new FakeTriangleShape(Array.from(coords));
  }
}
