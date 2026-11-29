import type { BoardBounds, Point2D } from '../../application/value-objects/board-view.dto';
import { HexCoord } from '../../domain/topology/hex-coord';
import type { IBoardGridLayout } from './IBoardGridLayout';

export type HexOrientation = 'pointy-top' | 'flat-top';

const SQRT3 = Math.sqrt(3);
const HEX_SIDES = 6;
const DEFAULT_INSET_RATIO = 0.94;

/**
 * HexGridLayout (GoF Bridge Concrete Implementor - Adapters Layer)
 *
 * Pure axial-coordinate 2D projection and hit-testing for regular and irregular
 * hexagonal boards in both pointy-top and flat-top orientations.
 */
export class HexGridLayout implements IBoardGridLayout<HexCoord> {
  public readonly orientation: HexOrientation;
  public readonly geometryId: string;

  public constructor(orientation: HexOrientation = 'pointy-top') {
    this.orientation = orientation;
    this.geometryId = orientation === 'pointy-top' ? 'hex-pointy' : 'hex-flat';
  }

  public coordToCenter(coord: HexCoord, cellSize: number): Point2D {
    this.assertValidCellSize(cellSize);

    if (this.orientation === 'pointy-top') {
      return Object.freeze({
        x: cellSize * (SQRT3 * coord.q + (SQRT3 / 2) * coord.r),
        y: cellSize * (1.5 * coord.r),
      });
    }

    return Object.freeze({
      x: cellSize * (1.5 * coord.q),
      y: cellSize * ((SQRT3 / 2) * coord.q + SQRT3 * coord.r),
    });
  }

  public getCellVertices(
    coord: HexCoord,
    cellSize: number,
    insetRatio: number = DEFAULT_INSET_RATIO,
  ): readonly Point2D[] {
    this.assertValidCellSize(cellSize);
    this.assertValidInsetRatio(insetRatio);

    const center = this.coordToCenter(coord, cellSize);
    const radius = cellSize * insetRatio;
    const angleOffsetDeg = this.orientation === 'pointy-top' ? -30 : 0;
    const vertices: Point2D[] = [];

    for (let i = 0; i < HEX_SIDES; i++) {
      const angleRad = ((60 * i + angleOffsetDeg) * Math.PI) / 180;
      vertices.push(
        Object.freeze({
          x: center.x + radius * Math.cos(angleRad),
          y: center.y + radius * Math.sin(angleRad),
        }),
      );
    }

    return Object.freeze(vertices);
  }

  public pointToCoord(
    point: Point2D,
    cellSize: number,
    validCoords: readonly HexCoord[],
  ): HexCoord | undefined {
    this.assertValidCellSize(cellSize);

    if (validCoords.length === 0) {
      return undefined;
    }

    const fractional = this.pixelToFractionalAxial(point, cellSize);
    const rounded = this.roundAxial(fractional.q, fractional.r);

    return validCoords.find((candidate) => candidate.equals(rounded));
  }

  public computeBounds(coords: readonly HexCoord[], cellSize: number): BoardBounds {
    this.assertValidCellSize(cellSize);

    if (coords.length === 0) {
      return Object.freeze({ minX: 0, minY: 0, width: 0, height: 0 });
    }

    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    for (const coord of coords) {
      const vertices = this.getCellVertices(coord, cellSize, 1);
      for (const vertex of vertices) {
        if (vertex.x < minX) minX = vertex.x;
        if (vertex.x > maxX) maxX = vertex.x;
        if (vertex.y < minY) minY = vertex.y;
        if (vertex.y > maxY) maxY = vertex.y;
      }
    }

    return Object.freeze({
      minX,
      minY,
      width: maxX - minX,
      height: maxY - minY,
    });
  }

  private pixelToFractionalAxial(point: Point2D, cellSize: number): { q: number; r: number } {
    if (this.orientation === 'pointy-top') {
      return {
        q: ((SQRT3 / 3) * point.x - (1 / 3) * point.y) / cellSize,
        r: ((2 / 3) * point.y) / cellSize,
      };
    }

    return {
      q: ((2 / 3) * point.x) / cellSize,
      r: ((-1 / 3) * point.x + (SQRT3 / 3) * point.y) / cellSize,
    };
  }

  private roundAxial(fq: number, fr: number): HexCoord {
    const fs = -fq - fr;
    let rq = Math.round(fq);
    let rr = Math.round(fr);
    const rs = Math.round(fs);

    const dq = Math.abs(rq - fq);
    const dr = Math.abs(rr - fr);
    const ds = Math.abs(rs - fs);

    if (dq > dr && dq > ds) {
      rq = -rr - rs;
    } else if (dr > ds) {
      rr = -rq - rs;
    }

    return new HexCoord(rq === 0 ? 0 : rq, rr === 0 ? 0 : rr);
  }

  private assertValidCellSize(cellSize: number): void {
    if (!Number.isFinite(cellSize) || cellSize <= 0) {
      throw new Error(`HexGridLayout requires a positive finite cellSize. Received: ${cellSize}`);
    }
  }

  private assertValidInsetRatio(insetRatio: number): void {
    if (!Number.isFinite(insetRatio) || insetRatio <= 0 || insetRatio > 1) {
      throw new Error(
        `HexGridLayout requires insetRatio in (0, 1]. Received: ${insetRatio}`,
      );
    }
  }
}
