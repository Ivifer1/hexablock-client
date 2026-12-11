import {
  HexLinesPieceCatalogFactory,
  LinesPieceBuilder,
} from '../../../../src/domain/variants/hexa-lines';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { LinesPiece } from '../../../../src/domain/variants/hexa-lines';
import { HexaLinesMother } from './hexa-lines.mother';

/** Technical catalog/Builder checks, separate from gameplay stories. */
export class LinesCatalogTestAPI {
  private catalog?: readonly LinesPiece<HexCoord>[];
  private builder?: LinesPieceBuilder<HexCoord>;
  private error?: Error;

  public static create(): LinesCatalogTestAPI {
    return new LinesCatalogTestAPI();
  }
  public givenPieceWithRepeatedCell(): this {
    this.builder = LinesPieceBuilder.create<HexCoord>()
      .withId('repeated')
      .withColor('cyan');
    for (const coord of HexaLinesMother.repeatedPieceCells())
      this.builder.withCell(coord);
    return this;
  }
  public whenCatalogIsCreated(): this {
    this.catalog = new HexLinesPieceCatalogFactory().createCatalog();
    return this;
  }
  public whenPieceIsBuilt(): this {
    if (!this.builder) throw new Error('Prepare the piece in Given');
    try {
      this.builder.build();
    } catch (error) {
      this.error = error as Error;
    }
    return this;
  }
  public thenCatalogShouldContainStandardPieces(): this {
    expect(this.catalog).toHaveLength(25);
    return this;
  }
  public thenRepeatedCellShouldBeRejected(): this {
    expect(this.error).toBeDefined();
    expect(this.error?.message).toEqual(
      expect.stringMatching(/duplicate cell/i),
    );
    return this;
  }
}
