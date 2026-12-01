import type { ICoord } from '../../topology/icoord';
import type { HexaLinesColor, LinesPiece } from './hexa-lines-types';

/**
 * LinesPieceBuilder<TCoord> (GoF Builder)
 *
 * Geometry-agnostic fluent builder encapsulating step-by-step construction and
 * validation of immutable LinesPiece<TCoord> instances (no empty id, at least
 * one cell, no duplicate relative coordinates).
 */
export class LinesPieceBuilder<TCoord extends ICoord> {
  private id?: string;
  private color?: HexaLinesColor;
  private readonly coords: TCoord[] = [];

  private constructor() {}

  public static create<TCoord extends ICoord>(): LinesPieceBuilder<TCoord> {
    return new LinesPieceBuilder<TCoord>();
  }

  public withId(id: string): this {
    this.id = id.trim();
    return this;
  }

  public withColor(color: HexaLinesColor): this {
    this.color = color;
    return this;
  }

  public withCell(coord: TCoord): this {
    this.coords.push(coord);
    return this;
  }

  public withCells(coords: Iterable<TCoord>): this {
    for (const coord of coords) {
      this.coords.push(coord);
    }
    return this;
  }

  public build(): LinesPiece<TCoord> {
    if (!this.id) {
      throw new Error('LinesPieceBuilder requires a non-empty id before build().');
    }
    if (!this.color) {
      throw new Error(`LinesPieceBuilder (${this.id}) requires a color before build().`);
    }
    if (this.coords.length === 0) {
      throw new Error(`LinesPieceBuilder (${this.id}) requires at least one cell before build().`);
    }

    const seen = new Set<string>();
    for (const coord of this.coords) {
      if (seen.has(coord.key)) {
        throw new Error(
          `LinesPieceBuilder (${this.id}) contains duplicate cell ${coord.toString()}.`,
        );
      }
      seen.add(coord.key);
    }

    return Object.freeze({
      id: this.id,
      color: this.color,
      relativeCoords: Object.freeze([...this.coords]),
    });
  }
}
