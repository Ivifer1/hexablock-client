import { HEX_LINES_PIECE_CATALOG } from '../../../src/domain/variants/hexa-lines';
import { HexCoord } from '../../../src/domain/topology/hex-coord';

export class QuotaLinesPieceSourceMother {
  public static catalog() { return HEX_LINES_PIECE_CATALOG.map((piece) => ({ ...piece, relativeCoords: piece.relativeCoords.map((coord) => new HexCoord(coord.q, coord.r)) })); }
  public static readonly QUOTA_SEED = 42;
  public static readonly REPEATABILITY_SEED = 99;
  public static readonly FACTORY_SEED = 7;
}
